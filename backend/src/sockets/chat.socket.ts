import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import { env } from "../config/env";
import { User } from "../models/User";
import { Message } from "../models/Message";
import {
  ACCESS_COOKIE_NAME,
  verifyAccessToken,
} from "../services/token.service";
import {
  CHAT_ROOM,
  STAFF_PRESENCE_ROOM,
  addOnlineSocket,
  broadcastUnreadUpdates,
  enrichAndSerializeMessages,
  getUserRoom,
  removeOnlineSocket,
} from "../services/chat.service";
import { setIO } from "./io";
import { serializeMessage } from "../utils/serializers";
import { extractPublicIdFromUrl } from "../services/upload.service";
import { createSocketChatMessageSchema } from "../validators/chat.validator";
import { getMessages, parseAcceptLanguage } from "../locales";

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function initChatSocket(httpServer: HttpServer): Server {
  const allowedOrigins = env.CLIENT_URL.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      credentials: true,
    },
  });

  setIO(io);

  io.use(async (socket, next) => {
    const locale = parseAcceptLanguage(
      (socket.handshake.headers["accept-language"] as string) ||
        (socket.handshake.auth?.lang as string)
    );
    const m = getMessages(locale);

    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token =
        cookies[ACCESS_COOKIE_NAME] ||
        (socket.handshake.auth?.token as string | undefined);

      if (!token) {
        return next(new Error(m.auth.loginRequired));
      }

      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId).lean();

      if (!user || user.status !== "approved" || user.chatAccess !== "approved") {
        return next(new Error(m.chat.accessDenied));
      }

      (socket.data as any).user = user;
      (socket.data as any).locale = locale;
      next();
    } catch {
      next(new Error(m.auth.sessionInvalid));
    }
  });

  io.on("connection", (socket: Socket) => {
    const initialUser = (socket.data as any).user;
    const locale =
      ((socket.data as any).locale as "en" | "bn") ||
      (initialUser?.preferredLang === "bn" ? "bn" : "en");
    const m = getMessages(locale);
    const userId = String(initialUser._id);
    const isStaff =
      initialUser.role === "admin" || initialUser.role === "moderator";

    socket.join(CHAT_ROOM);
    socket.join(getUserRoom(userId));
    if (isStaff) {
      socket.join(STAFF_PRESENCE_ROOM);
    }

    addOnlineSocket(userId, socket.id);

    const messageTimestamps: number[] = [];

    socket.on("chat:join", () => {
      socket.join(CHAT_ROOM);
      socket.join(getUserRoom(userId));
      if (isStaff) {
        socket.join(STAFF_PRESENCE_ROOM);
      }
    });

    socket.on(
      "chat:load-messages",
      async (
        payload: { before?: string; limit?: number } = {},
        ack?: (res: { success: boolean; data: any[] }) => void
      ) => {
        try {
          const limit = Math.min(50, Math.max(1, Number(payload?.limit) || 30));
          const filter: Record<string, unknown> = {
            isRemovedByAdmin: { $ne: true },
          };
          if (payload?.before) {
            const refMsg = await Message.findById(payload.before)
              .select("createdAt")
              .lean();
            if (refMsg) {
              filter.$or = [
                { createdAt: { $lt: refMsg.createdAt } },
                { createdAt: refMsg.createdAt, _id: { $lt: refMsg._id } },
              ];
            }
          }
          const docs = await Message.find(filter)
            .populate("sender", "name avatar role status")
            .populate("systemTarget", "name avatar")
            .populate({
              path: "replyTo",
              select: "text images sender isUnsent",
              populate: { path: "sender", select: "name" },
            })
            .sort({ createdAt: -1, _id: -1 })
            .limit(limit)
            .lean();
          const data = await enrichAndSerializeMessages(docs.reverse(), userId);
          if (typeof ack === "function") ack({ success: true, data });
          else socket.emit("chat:messages-history", data);
        } catch {
          if (typeof ack === "function") ack({ success: false, data: [] });
        }
      }
    );

    socket.on("chat:typing", () => {
      // ভাষা-নিরপেক্ষ payload (শুধু userId ও name)
      socket.to(CHAT_ROOM).emit("chat:typing", {
        userId,
        name: initialUser.name,
      });
    });

    socket.on("chat:message", async (payload: unknown) => {
      try {
        const now = Date.now();
        while (messageTimestamps.length > 0 && now - messageTimestamps[0] > 1000) {
          messageTimestamps.shift();
        }
        if (messageTimestamps.length >= 5) {
          socket.emit("chat:error", {
            code: "RATE_LIMIT_EXCEEDED",
            message: m.rateLimit.api,
          });
          return;
        }
        messageTimestamps.push(now);

        const freshUser = await User.findById(userId).select(
          "name avatar role status chatAccess"
        );
        if (
          !freshUser ||
          freshUser.status !== "approved" ||
          freshUser.chatAccess !== "approved"
        ) {
          socket.emit("chat:removed", {
            userId,
            code: "CHAT_REMOVED",
          });
          socket.leave(CHAT_ROOM);
          socket.leave(STAFF_PRESENCE_ROOM);
          socket.leave(getUserRoom(userId));
          socket.disconnect(true);
          return;
        }

        const parsed = createSocketChatMessageSchema(locale).safeParse(payload);
        if (!parsed.success) {
          socket.emit("chat:error", {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message || m.common.validationError,
          });
          return;
        }

        const imageAssets = (parsed.data.images || []).map((url) => ({
          url,
          publicId: extractPublicIdFromUrl(url),
        }));

        // রিপ্লাই টার্গেট বৈধ কিনা যাচাই (ডিলিট/রিমুভড হলে বাদ)
        let replyToId: string | null = null;
        if (parsed.data.replyTo) {
          const target = await Message.findById(parsed.data.replyTo)
            .select("_id isRemovedByAdmin")
            .lean();
          if (target && !target.isRemovedByAdmin) {
            replyToId = String(target._id);
          }
        }

        const saved = await Message.create({
          sender: freshUser._id,
          text: parsed.data.text || "",
          images: imageAssets,
          replyTo: replyToId,
        });

        await saved.populate([
          { path: "sender", select: "name avatar role status" },
          {
            path: "replyTo",
            select: "text images sender isUnsent",
            populate: { path: "sender", select: "name" },
          },
        ]);
        io.to(CHAT_ROOM).emit("chat:message", serializeMessage(saved));
        void broadcastUnreadUpdates(userId).catch(() => undefined);
      } catch {
        socket.emit("chat:error", {
          code: "CHAT_SEND_FAILED",
          message: m.common.serverError,
        });
      }
    });

    socket.on("disconnect", () => {
      void removeOnlineSocket(userId, socket.id);
    });
  });

  return io;
}
