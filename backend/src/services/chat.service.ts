import mongoose from "mongoose";
import { User } from "../models/User";
import { Message } from "../models/Message";
import { ChatReadState } from "../models/ChatReadState";
import {
  MessageReaction,
  REACTION_TYPES,
} from "../models/MessageReaction";
import {
  CHAT_ROOM,
  STAFF_PRESENCE_ROOM,
  getIO,
  getUserRoom,
} from "../sockets/io";
import { serializeMessage, type MessageMetaExtra } from "../utils/serializers";

// প্রতি ইউজারের সক্রিয় সকেট কানেকশন কাউন্টার (মাল্টি-ট্যাব / মাল্টি-ডিভাইস সাপোর্ট)
const onlineUserSockets = new Map<string, Set<string>>();

export interface SeenBroadcastPayload {
  userId: string;
  name: string;
  avatar: string;
  lastMessageId: string;
  prevLastReadAt?: string | null;
}

// একজনের দ্রুত পরপর আসা seen ইভেন্ট ৫০০ms-এ একত্র (throttle) করার ম্যাপ
const pendingSeenMap = new Map<
  string,
  { timer: NodeJS.Timeout; payload: SeenBroadcastPayload }
>();

export { CHAT_ROOM, STAFF_PRESENCE_ROOM, getUserRoom };

export function isUserOnline(userId: string): boolean {
  const set = onlineUserSockets.get(userId);
  return Boolean(set && set.size > 0);
}

export function addOnlineSocket(userId: string, socketId: string): boolean {
  let set = onlineUserSockets.get(userId);
  const becameOnline = !set || set.size === 0;
  if (!set) {
    set = new Set<string>();
    onlineUserSockets.set(userId, set);
  }
  set.add(socketId);

  if (becameOnline) {
    getIO()?.to(CHAT_ROOM).emit("chat:presence", {
      userId,
      online: true,
      lastActiveAt: null,
    });
  }
  return becameOnline;
}

export async function removeOnlineSocket(
  userId: string,
  socketId: string
): Promise<boolean> {
  const set = onlineUserSockets.get(userId);
  if (!set) return false;
  set.delete(socketId);
  if (set.size > 0) return false;

  onlineUserSockets.delete(userId);
  const lastActiveAt = new Date();
  await User.findByIdAndUpdate(userId, { lastActiveAt }).catch(() => undefined);

  getIO()?.to(CHAT_ROOM).emit("chat:presence", {
    userId,
    online: false,
    lastActiveAt,
  });
  return true;
}

export function disconnectRemovedUser(userId: string) {
  const io = getIO();
  if (!io) return;

  const set = onlineUserSockets.get(userId);
  if (set) {
    for (const socketId of set) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock) {
        sock.emit("chat:removed", {
          userId,
          code: "CHAT_REMOVED",
        });
        sock.leave(CHAT_ROOM);
        sock.leave(STAFF_PRESENCE_ROOM);
        sock.leave(getUserRoom(userId));
        sock.disconnect(true);
      }
    }
    onlineUserSockets.delete(userId);
  }

  const lastActiveAt = new Date();
  void User.findByIdAndUpdate(userId, { lastActiveAt }).catch(() => undefined);
  getIO()?.to(CHAT_ROOM).emit("chat:presence", {
    userId,
    online: false,
    lastActiveAt,
  });
}

/**
 * অ্যাডমিন সদস্য যোগ/সরালে একটি সিস্টেম মেসেজ তৈরি করে চ্যাট রুমে broadcast করে।
 * Messenger-এর মতো "{actor} added {target} to the group" স্টাইল দেখানোর জন্য।
 */
export async function createChatSystemMessage(
  action: "member_added" | "member_removed",
  actorId: string,
  targetId: string
) {
  const msg = await Message.create({
    sender: actorId,
    messageType: "system",
    systemAction: action,
    systemTarget: targetId,
    text: "",
  });

  await msg.populate([
    { path: "sender", select: "name avatar role" },
    { path: "systemTarget", select: "name avatar" },
  ]);

  const serialized = serializeMessage(msg);
  getIO()?.to(CHAT_ROOM).emit("chat:message", serialized);
  return serialized;
}

export function emitThrottledSeen(payload: SeenBroadcastPayload) {
  const existing = pendingSeenMap.get(payload.userId);
  if (existing) {
    existing.payload = {
      ...payload,
      // প্রথমবার যেখান থেকে পড়া শুরু হয়েছিল সেটা ধরে রাখি যেন মাঝের মেসেজগুলো বাদ না পড়ে
      prevLastReadAt:
        existing.payload.prevLastReadAt !== undefined
          ? existing.payload.prevLastReadAt
          : payload.prevLastReadAt,
    };
    return;
  }

  const timer = setTimeout(() => {
    const entry = pendingSeenMap.get(payload.userId);
    pendingSeenMap.delete(payload.userId);
    if (!entry) return;
    getIO()?.to(CHAT_ROOM).emit("chat:seen", entry.payload);
  }, 500);

  pendingSeenMap.set(payload.userId, { timer, payload });
}

export async function getUnreadSummaryForUser(user: {
  _id: any;
  chatApprovedAt?: Date | null;
  updatedAt?: Date | null;
  createdAt?: Date | null;
}): Promise<{ count: number; firstUnreadMessageId: string | null }> {
  const userId = String(user._id);
  const readState = await ChatReadState.findOne({ user: user._id })
    .select("lastReadAt")
    .lean();

  const sinceDate =
    readState?.lastReadAt ||
    user.chatApprovedAt ||
    user.updatedAt ||
    user.createdAt ||
    new Date(0);

  const query = {
    createdAt: { $gt: sinceDate },
    sender: { $ne: new mongoose.Types.ObjectId(userId) },
    isUnsent: { $ne: true },
    isRemovedByAdmin: { $ne: true },
  };

  const [count, firstUnread] = await Promise.all([
    Message.countDocuments(query),
    Message.findOne(query)
      .sort({ createdAt: 1, _id: 1 })
      .select("_id")
      .lean(),
  ]);

  return {
    count,
    firstUnreadMessageId: firstUnread ? String(firstUnread._id) : null,
  };
}

export async function broadcastUnreadUpdates(excludeUserId?: string) {
  const io = getIO();
  if (!io) return;

  const users = await User.find({
    status: "approved",
    chatAccess: "approved",
    isPlaceholder: { $ne: true },
  })
    .select("_id chatApprovedAt updatedAt createdAt")
    .lean();

  if (users.length === 0) return;

  const userIds = users.map((u) => u._id);
  const readStates = await ChatReadState.find({ user: { $in: userIds } })
    .select("user lastReadAt")
    .lean();

  const readAtMap = new Map<string, Date>();
  for (const rs of readStates) {
    readAtMap.set(String(rs.user), rs.lastReadAt);
  }

  let minSince: Date | null = null;
  const baselineByUser = new Map<string, number>();

  for (const u of users) {
    const uid = String(u._id);
    if (excludeUserId && uid === excludeUserId) continue;
    const since =
      readAtMap.get(uid) ||
      u.chatApprovedAt ||
      u.updatedAt ||
      u.createdAt ||
      new Date(0);
    baselineByUser.set(uid, since.getTime());
    if (!minSince || since < minSince) {
      minSince = since;
    }
  }

  if (!minSince || baselineByUser.size === 0) return;

  const recentMsgs = await Message.find({
    createdAt: { $gt: minSince },
    isUnsent: { $ne: true },
    isRemovedByAdmin: { $ne: true },
  })
    .select("sender createdAt")
    .lean();

  for (const [uid, sinceMs] of baselineByUser.entries()) {
    let count = 0;
    for (const msg of recentMsgs) {
      if (
        msg.createdAt.getTime() > sinceMs &&
        String(msg.sender) !== uid
      ) {
        count++;
      }
    }
    io.to(getUserRoom(uid)).emit("chat:unread-update", { count });
  }
}

export async function buildMessageReactionSummary(
  messageId: string | mongoose.Types.ObjectId
): Promise<{ summary: Record<string, number>; totalReactions: number }> {
  const rows = await MessageReaction.aggregate([
    { $match: { message: new mongoose.Types.ObjectId(String(messageId)) } },
    { $group: { _id: "$type", count: { $sum: 1 } } },
  ]);

  const summary: Record<string, number> = {};
  let totalReactions = 0;
  for (const row of rows) {
    if (row?._id && REACTION_TYPES.includes(row._id)) {
      summary[row._id] = row.count;
      totalReactions += row.count;
    }
  }
  return { summary, totalReactions };
}

/** একসাথে সব মেসেজের seen ও reaction মেটাডাটা যোগ করে (N+1 কোয়েরি এড়িয়ে) */
export async function enrichAndSerializeMessages(
  docs: any[],
  viewerUserId?: string
) {
  if (docs.length === 0) return [];

  const msgIds = docs.map((d) => d._id);
  const minCreatedAt = docs.reduce(
    (min, d) => (d.createdAt < min ? d.createdAt : min),
    docs[0].createdAt
  );

  const [reactions, readStates] = await Promise.all([
    MessageReaction.find({ message: { $in: msgIds } })
      .select("message user type")
      .lean(),
    ChatReadState.find({ lastReadAt: { $gte: minCreatedAt } })
      .populate("user", "name avatar status chatAccess")
      .lean(),
  ]);

  const reactionsByMsg = new Map<
    string,
    { summary: Record<string, number>; total: number; myReaction: string | null }
  >();

  for (const r of reactions) {
    const mid = String(r.message);
    let bucket = reactionsByMsg.get(mid);
    if (!bucket) {
      bucket = { summary: {}, total: 0, myReaction: null };
      reactionsByMsg.set(mid, bucket);
    }
    bucket.summary[r.type] = (bucket.summary[r.type] || 0) + 1;
    bucket.total += 1;
    if (viewerUserId && String(r.user) === viewerUserId) {
      bucket.myReaction = r.type;
    }
  }

  const validReaders = readStates
    .filter((rs: any) => {
      const u = rs.user;
      return (
        u &&
        typeof u === "object" &&
        u.status === "approved" &&
        u.chatAccess === "approved"
      );
    })
    .map((rs: any) => ({
      userId: String(rs.user._id),
      name: rs.user.name as string,
      avatar:
        typeof rs.user.avatar === "string"
          ? rs.user.avatar
          : rs.user.avatar?.url || "",
      lastReadAtMs: new Date(rs.lastReadAt).getTime(),
    }));

  return docs.map((doc) => {
    const mid = String(doc._id);
    const senderId =
      doc.sender && typeof doc.sender === "object" && doc.sender._id
        ? String(doc.sender._id)
        : String(doc.sender);
    const msgTimeMs = new Date(doc.createdAt).getTime();

    const seenReaders = doc.isUnsent
      ? []
      : validReaders.filter(
          (r) => r.userId !== senderId && r.lastReadAtMs >= msgTimeMs
        );

    const reactInfo = reactionsByMsg.get(mid);
    const meta: MessageMetaExtra = doc.isUnsent
      ? {}
      : {
          seenCount: seenReaders.length,
          seenBy: seenReaders.slice(0, 3).map((r) => ({
            _id: r.userId,
            name: r.name,
            avatar: r.avatar,
          })),
          reactionSummary: reactInfo?.summary ?? {},
          totalReactions: reactInfo?.total ?? 0,
          myReaction: reactInfo?.myReaction ?? null,
        };

    return serializeMessage(doc, meta);
  });
}
