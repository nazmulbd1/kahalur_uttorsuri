import type { Namespace, Server, Socket } from "socket.io";
import { User } from "../models/User";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "../services/token.service";
import { getMessages, parseAcceptLanguage } from "../locales";
import { NOTIFICATION_NAMESPACE, STAFF_NOTIFICATION_ROOM } from "./io";

/**
 * স্টাফ-শুধু নোটিফিকেশন namespace।
 * চ্যাট অ্যাক্সেস না থাকলেও admin/moderator প্রোফাইল-পরিবর্তনের
 * লাইভ ইভেন্ট পেতে পারে — তাই চ্যাট সকেটের সাথে এটি আলাদা রাখা হয়েছে।
 */
let staffNamespace: Namespace | null = null;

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

export function initNotificationSocket(io: Server): Namespace {
  const ns = io.of(NOTIFICATION_NAMESPACE);
  staffNamespace = ns;

  ns.use(async (socket: Socket, next) => {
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
      const user = await User.findById(decoded.userId).select("role status").lean();

      if (
        !user ||
        user.status !== "approved" ||
        (user.role !== "admin" && user.role !== "moderator")
      ) {
        return next(new Error(m.chat.accessDenied));
      }

      (socket.data as any).user = user;
      (socket.data as any).locale = locale;
      next();
    } catch {
      next(new Error(m.auth.sessionInvalid));
    }
  });

  ns.on("connection", (socket: Socket) => {
    socket.join(STAFF_NOTIFICATION_ROOM);
  });

  return ns;
}

/** স্টাফ রুমে লাইভ ইভেন্ট পাঠায় (namespace না থাকলে নীরবে এড়িয়ে যায়)। */
export function emitStaffNotification(event: string, payload: unknown): void {
  if (!staffNamespace) return;
  staffNamespace.to(STAFF_NOTIFICATION_ROOM).emit(event, payload);
}
