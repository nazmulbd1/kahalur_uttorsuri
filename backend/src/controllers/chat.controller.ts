import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { ChatReadState } from "../models/ChatReadState";
import {
  MessageReaction,
  REACTION_TYPES,
} from "../models/MessageReaction";
import { deleteImage, uploadMultipleImages } from "../services/upload.service";
import {
  broadcastUnreadUpdates,
  buildMessageReactionSummary,
  disconnectRemovedUser,
  emitThrottledSeen,
  enrichAndSerializeMessages,
  getUnreadSummaryForUser,
  getUserRoom,
  isUserOnline,
} from "../services/chat.service";
import { CHAT_ROOM, getIO } from "../sockets/io";
import { sendChatStatusEmail } from "../services/email";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { buildPaginationMeta, parsePagination } from "../utils/pagination";
import {
  extractFirstName,
  serializeMessage,
  serializeUser,
} from "../utils/serializers";

export const requestChatAccess = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = req.user!;
    if (user.chatAccess === "approved") {
      return sendSuccess(res, { access: "approved" }, m.chat.alreadyApproved);
    }
    if (user.chatAccess === "pending") {
      return sendSuccess(res, { access: "pending" }, m.chat.alreadyPending);
    }
    if (user.chatAccess === "removed") {
      throw new AppError(m.chat.removedForbidden, 403, "CHAT_REMOVED");
    }

    user.chatAccess = "pending";
    user.chatRequestedAt = new Date();
    await user.save();

    return sendSuccess(res, { access: "pending" }, m.chat.requestSent);
  }
);

export const getChatStatus = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  return sendSuccess(res, { access: req.user!.chatAccess }, m.common.success);
});

export const getChatMessages = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
    const before = req.query.before ? String(req.query.before) : undefined;

    const filter: Record<string, unknown> = {
      isRemovedByAdmin: { $ne: true },
    };

    if (before) {
      if (mongoose.Types.ObjectId.isValid(before)) {
        const refMsg = await Message.findById(before).select("createdAt").lean();
        if (refMsg) {
          filter.$or = [
            { createdAt: { $lt: refMsg.createdAt } },
            { createdAt: refMsg.createdAt, _id: { $lt: refMsg._id } },
          ];
        } else {
          filter._id = { $lt: new mongoose.Types.ObjectId(before) };
        }
      } else {
        const dt = new Date(before);
        if (!isNaN(dt.getTime())) {
          filter.createdAt = { $lt: dt };
        }
      }
    }

    const docs = await Message.find(filter)
      .populate("sender", "name avatar role status")
      .populate({
        path: "replyTo",
        select: "text images sender isUnsent",
        populate: { path: "sender", select: "name" },
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean();

    const chronological = await enrichAndSerializeMessages(
      docs.reverse(),
      String(req.user!._id)
    );
    return sendSuccess(res, chronological, m.common.success);
  }
);

export const getUnreadCount = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const summary = await getUnreadSummaryForUser(req.user!);
    return sendSuccess(res, summary, m.common.success);
  }
);

export const markChatRead = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const { lastMessageId } = req.body;
  const userId = String(req.user!._id);

  const msg = await Message.findById(lastMessageId)
    .select("_id createdAt isRemovedByAdmin")
    .lean();
  if (!msg || msg.isRemovedByAdmin) {
    throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
  }

  const existing = await ChatReadState.findOne({ user: req.user!._id });
  const isNewer =
    !existing ||
    msg.createdAt > existing.lastReadAt ||
    (msg.createdAt.getTime() === existing.lastReadAt.getTime() &&
      String(msg._id) > String(existing.lastReadMessage || ""));

    const prevLastReadAt = existing?.lastReadAt
      ? existing.lastReadAt.toISOString()
      : null;

    if (isNewer) {
      await ChatReadState.findOneAndUpdate(
        { user: req.user!._id },
        {
          $set: {
            lastReadMessage: msg._id,
            lastReadAt: msg.createdAt,
          },
        },
        { upsert: true, new: true }
      );
    }

    const unread = await getUnreadSummaryForUser(req.user!);
    getIO()
      ?.to(getUserRoom(userId))
      .emit("chat:unread-update", { count: unread.count });

    if (isNewer) {
      emitThrottledSeen({
        userId,
        name: req.user!.name,
        avatar: req.user!.avatar?.url || "",
        lastMessageId: String(msg._id),
        prevLastReadAt,
      });
    }

  return sendSuccess(
    res,
    { lastMessageId: String(msg._id), unreadCount: unread.count },
    m.chat.readMarked
  );
});

export const getMessageSeen = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const msgId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(msgId)) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const msg = await Message.findById(msgId)
      .select("_id sender createdAt isRemovedByAdmin")
      .lean();
    if (!msg || msg.isRemovedByAdmin) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const senderId = String(msg.sender);
    const viewerId = String(req.user!._id);
    const canSeeNotSeen =
      viewerId === senderId ||
      req.user!.role === "admin" ||
      req.user!.role === "moderator";

    const approvedMembers = await User.find({
      status: "approved",
      chatAccess: "approved",
      isPlaceholder: { $ne: true },
    })
      .select("name avatar")
      .lean();

    const nonSenderIds = approvedMembers
      .filter((u) => String(u._id) !== senderId)
      .map((u) => u._id);

    const readStates = await ChatReadState.find({
      user: { $in: nonSenderIds },
    })
      .select("user lastReadAt updatedAt")
      .lean();

    const readStateMap = new Map(
      readStates.map((rs) => [String(rs.user), rs])
    );

    const seenBy: { user: { _id: string; name: string; avatar: string }; seenAt: Date }[] = [];
    const notSeen: { user: { _id: string; name: string; avatar: string } }[] = [];

    for (const member of approvedMembers) {
      const mid = String(member._id);
      if (mid === senderId) continue;

      const userSummary = {
        _id: mid,
        name: member.name,
        avatar: member.avatar?.url || "",
      };
      const rs = readStateMap.get(mid);
      if (rs && rs.lastReadAt.getTime() >= msg.createdAt.getTime()) {
        seenBy.push({
          user: userSummary,
          seenAt: rs.updatedAt || rs.lastReadAt,
        });
      } else if (canSeeNotSeen) {
        notSeen.push({ user: userSummary });
      }
    }

    seenBy.sort((a, b) => b.seenAt.getTime() - a.seenAt.getTime());

    return sendSuccess(
      res,
      canSeeNotSeen ? { seenBy, notSeen } : { seenBy },
      m.common.success
    );
  }
);

export const getChatPresence = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);

    const members = await User.find({
      status: "approved",
      chatAccess: "approved",
      isPlaceholder: { $ne: true },
    })
      .select("name avatar role lastActiveAt")
      .lean();

    const list = members
      .map((u) => {
        const uid = String(u._id);
        const online = isUserOnline(uid);
        return {
          user: {
            _id: uid,
            name: u.name,
            avatar: u.avatar?.url || "",
            role: u.role,
          },
          online,
          lastActiveAt: online ? null : u.lastActiveAt || null,
        };
      })
      .sort((a, b) => {
        if (a.online !== b.online) return a.online ? -1 : 1;
        const aTime = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
        const bTime = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
        return bTime - aTime;
      });

    return sendSuccess(res, list, m.common.success);
  }
);

async function verifyApprovedChatMemberFromDB(
  userId: unknown,
  localeMessages: ReturnType<typeof getMessages>
) {
  const fresh = await User.findById(userId).select("status chatAccess").lean();
  if (!fresh || fresh.status !== "approved" || fresh.chatAccess !== "approved") {
    throw new AppError(localeMessages.chat.accessDenied, 403, "CHAT_ACCESS_DENIED");
  }
}

export const addOrUpdateReaction = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    await verifyApprovedChatMemberFromDB(req.user!._id, m);

    const msgId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(msgId)) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const msg = await Message.findById(msgId)
      .select("_id isUnsent isRemovedByAdmin")
      .lean();
    if (!msg) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }
    if (msg.isUnsent || msg.isRemovedByAdmin) {
      throw new AppError(
        m.chat.cannotReactRemovedOrUnsent,
        400,
        "CANNOT_REACT_MESSAGE"
      );
    }

    const { type } = req.body;
    await MessageReaction.findOneAndUpdate(
      { message: msg._id, user: req.user!._id },
      { $set: { type } },
      { upsert: true, new: true }
    );

    const { summary, totalReactions } = await buildMessageReactionSummary(msg._id);
    const actorId = String(req.user!._id);

    getIO()?.to(CHAT_ROOM).emit("chat:reaction-updated", {
      messageId: String(msg._id),
      summary,
      totalReactions,
      actorId,
      actorType: type,
    });

    return sendSuccess(
      res,
      {
        messageId: String(msg._id),
        summary,
        totalReactions,
        myReaction: type,
      },
      m.chat.reactionSaved
    );
  }
);

export const removeReaction = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    await verifyApprovedChatMemberFromDB(req.user!._id, m);

    const msgId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(msgId)) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const msg = await Message.findById(msgId)
      .select("_id isUnsent isRemovedByAdmin")
      .lean();
    if (!msg) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }
    if (msg.isUnsent || msg.isRemovedByAdmin) {
      throw new AppError(
        m.chat.cannotReactRemovedOrUnsent,
        400,
        "CANNOT_REACT_MESSAGE"
      );
    }

    await MessageReaction.deleteOne({ message: msg._id, user: req.user!._id });

    const { summary, totalReactions } = await buildMessageReactionSummary(msg._id);
    const actorId = String(req.user!._id);

    getIO()?.to(CHAT_ROOM).emit("chat:reaction-updated", {
      messageId: String(msg._id),
      summary,
      totalReactions,
      actorId,
      actorType: null,
    });

    return sendSuccess(
      res,
      {
        messageId: String(msg._id),
        summary,
        totalReactions,
        myReaction: null,
      },
      m.chat.reactionRemoved
    );
  }
);

export const getMessageReactions = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const msgId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(msgId)) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const msg = await Message.findById(msgId)
      .select("_id isUnsent isRemovedByAdmin")
      .lean();
    if (!msg) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }
    if (msg.isUnsent || msg.isRemovedByAdmin) {
      throw new AppError(
        m.chat.cannotReactRemovedOrUnsent,
        400,
        "CANNOT_REACT_MESSAGE"
      );
    }

    const docs = await MessageReaction.find({ message: msg._id })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 })
      .lean();

    const counts: Record<string, number> = {};
    for (const rt of REACTION_TYPES) counts[rt] = 0;

    const reactions = docs
      .filter((d: any) => d.user && typeof d.user === "object")
      .map((d: any) => {
        counts[d.type] = (counts[d.type] || 0) + 1;
        return {
          user: {
            _id: String(d.user._id),
            name: d.user.name,
            avatar:
              typeof d.user.avatar === "string"
                ? d.user.avatar
                : d.user.avatar?.url || "",
          },
          type: d.type,
        };
      });

    return sendSuccess(
      res,
      {
        reactions,
        counts,
        totalReactions: reactions.length,
      },
      m.common.success
    );
  }
);

export const uploadChatImages = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    let files: Express.Multer.File[] = [];
    if (Array.isArray(req.files)) {
      files = req.files;
    } else if (req.files && typeof req.files === "object") {
      const fileMap = req.files as Record<string, Express.Multer.File[]>;
      files = [...(fileMap.images || []), ...(fileMap.image || [])];
    } else if (req.file) {
      files = [req.file];
    }

    if (files.length === 0) {
      throw new AppError(m.chat.selectAtLeastOneImage, 400, "MISSING_FILE");
    }

    const uploaded = await uploadMultipleImages(files, "chat");
    const urls = uploaded.map((u) => u.url);

    return sendSuccess(
      res,
      {
        url: urls[0],
        urls,
        assets: uploaded,
      },
      m.chat.imagesUploaded,
      201
    );
  }
);

export const unsendChatMessage = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const msg = await Message.findById(req.params.id);
    if (!msg || msg.isRemovedByAdmin) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const isOwner = String(msg.sender) === String(req.user!._id);
    if (!isOwner) {
      throw new AppError(m.chat.unsendOwnOnly, 403, "CHAT_UNSEND_FORBIDDEN");
    }

    const messageId = String(msg._id);
    const senderId = String(req.user!._id);
    const senderFirstName = extractFirstName(req.user!.name);

    if (msg.isUnsent) {
      return sendSuccess(
        res,
        { messageId, isUnsent: true },
        m.chat.alreadyUnsent
      );
    }

    if (msg.images && msg.images.length > 0) {
      await Promise.all(
        msg.images.map((img) => deleteImage(img.publicId, img.url))
      );
    }

    msg.isUnsent = true;
    msg.unsentAt = new Date();
    msg.text = "";
    msg.images = [];
    await msg.save();

    await MessageReaction.deleteMany({ message: msg._id });

    getIO()?.to(CHAT_ROOM).emit("chat:message-unsent", {
      messageId,
      senderId,
      senderFirstName,
    });
    void broadcastUnreadUpdates().catch(() => undefined);

    return sendSuccess(res, { messageId, isUnsent: true }, m.chat.unsendSuccess);
  }
);

export const editChatMessage = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const msg = await Message.findById(req.params.id);
    if (!msg || msg.isRemovedByAdmin) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const isOwner = String(msg.sender) === String(req.user!._id);
    if (!isOwner) {
      throw new AppError(m.chat.editOwnOnly, 403, "CHAT_EDIT_FORBIDDEN");
    }
    if (msg.isUnsent) {
      throw new AppError(m.chat.cannotEditUnsent, 400, "CHAT_EDIT_UNSENT");
    }

    const text = String(req.body.text || "").trim();
    msg.text = text;
    msg.editedAt = new Date();
    await msg.save();

    await msg.populate([
      { path: "sender", select: "name avatar role status" },
      {
        path: "replyTo",
        select: "text images sender isUnsent",
        populate: { path: "sender", select: "name" },
      },
    ]);

    const serialized = serializeMessage(msg);
    getIO()?.to(CHAT_ROOM).emit("chat:message-edited", serialized);

    return sendSuccess(res, serialized, m.chat.editSuccess);
  }
);

export const getAdminChatRequests = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const users = await User.find({
      status: "approved",
      chatAccess: "pending",
    })
      .sort({ chatRequestedAt: -1, createdAt: -1 })
      .lean();

    const formatted = users.map((u) => ({
      _id: String(u._id),
      user: serializeUser(u),
      status: "pending",
      createdAt: u.chatRequestedAt || u.createdAt,
    }));

    return sendSuccess(res, formatted, m.common.success);
  }
);

export const approveChatRequest = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }
    if (user.status !== "approved") {
      throw new AppError(m.chat.onlyApprovedCanJoin, 400, "ACCOUNT_NOT_APPROVED");
    }

    user.chatAccess = "approved";
    user.chatApprovedAt = new Date();
    await user.save();

    void sendChatStatusEmail(
      user.email,
      user.name,
      "approved",
      user.preferredLang === "bn" ? "bn" : "en"
    );

    return sendSuccess(res, serializeUser(user), m.chat.requestApproved);
  }
);

export const rejectChatRequest = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }

    user.chatAccess = "none";
    await user.save();

    return sendSuccess(res, serializeUser(user), m.chat.requestRejected);
  }
);

export const getAdminChatMembers = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const users = await User.find({
      status: "approved",
      chatAccess: { $in: ["approved", "removed"] },
    })
      .sort({ updatedAt: -1 })
      .lean();

    const formatted = users.map((u) => ({
      _id: String(u._id),
      user: serializeUser(u),
      joinedAt: u.updatedAt || u.createdAt,
    }));

    return sendSuccess(res, formatted, m.common.success);
  }
);

export const removeChatMember = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }
    if (user.role === "admin") {
      throw new AppError(m.chat.cannotRemoveAdmin, 400, "ADMIN_PROTECTED");
    }

    user.chatAccess = "removed";
    await user.save();

    disconnectRemovedUser(String(user._id));
    void sendChatStatusEmail(
      user.email,
      user.name,
      "removed",
      user.preferredLang === "bn" ? "bn" : "en"
    );

    return sendSuccess(res, serializeUser(user), m.chat.memberRemoved);
  }
);

export const addChatMember = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
  }
  if (user.status !== "approved") {
    throw new AppError(m.chat.memberNotApproved, 400, "ACCOUNT_NOT_APPROVED");
  }

  user.chatAccess = "approved";
  user.chatApprovedAt = new Date();
  await user.save();

  void sendChatStatusEmail(
    user.email,
    user.name,
    "readded",
    user.preferredLang === "bn" ? "bn" : "en"
  );

  return sendSuccess(res, serializeUser(user), m.chat.memberReadded);
});

export const getAdminChatMessages = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 50, 100);
    const { search, sender } = req.query;

    const filter: Record<string, unknown> = {
      isRemovedByAdmin: { $ne: true },
    };

    if (sender && typeof sender === "string" && mongoose.Types.ObjectId.isValid(sender)) {
      filter.sender = new mongoose.Types.ObjectId(sender);
    }

    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.isUnsent = { $ne: true };
      filter.text = regex;
    }

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .populate("sender", "name avatar role")
        .populate({
          path: "replyTo",
          select: "text images sender isUnsent",
          populate: { path: "sender", select: "name" },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Message.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      messages.map((msg) => serializeMessage(msg)),
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const adminRemoveChatMessage = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const msg = await Message.findById(req.params.id);
    if (!msg) {
      throw new AppError(m.chat.messageNotFound, 404, "MESSAGE_NOT_FOUND");
    }

    const messageId = String(msg._id);

    if (msg.isRemovedByAdmin) {
      return sendSuccess(
        res,
        { messageId, isRemovedByAdmin: true },
        m.chat.alreadyDeleted
      );
    }

    if (msg.images && msg.images.length > 0) {
      await Promise.all(
        msg.images.map((img) => deleteImage(img.publicId, img.url))
      );
    }

    msg.isRemovedByAdmin = true;
    msg.removedBy = req.user!._id;
    msg.removedByAdminAt = new Date();
    msg.text = "";
    msg.images = [];
    await msg.save();

    await MessageReaction.deleteMany({ message: msg._id });

    getIO()?.to(CHAT_ROOM).emit("chat:message-removed", { messageId });
    void broadcastUnreadUpdates().catch(() => undefined);

    return sendSuccess(
      res,
      { messageId, isRemovedByAdmin: true },
      m.chat.deleteSuccess
    );
  }
);
