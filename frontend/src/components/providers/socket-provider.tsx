"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "@/lib/store/auth";
import { useChatStore } from "@/lib/store/chat";
import { getChatMessages, getChatPresence, getUnreadCount } from "@/lib/api/chat";
import { getSocketToken } from "@/lib/api/auth";
import { USE_MOCK } from "@/lib/api/axios";
import { formatNumber } from "@/lib/utils/format";
import type { ChatMessage, ReactionType, User } from "@/types";
import type { Locale } from "@/i18n/config";

interface ChatSocketContextValue {
  sendMessage: (payload: {
    text?: string;
    images?: string[];
    replyTo?: string;
  }) => void;
  emitTyping: () => void;
  refetchMessages: () => Promise<void>;
  refreshUnread: () => Promise<void>;
  refreshPresence: () => Promise<void>;
}

const ChatSocketContext = React.createContext<ChatSocketContextValue>({
  sendMessage: () => undefined,
  emitTyping: () => undefined,
  refetchMessages: async () => undefined,
  refreshUnread: async () => undefined,
  refreshPresence: async () => undefined,
});

export function useChatSocket() {
  return React.useContext(ChatSocketContext);
}

/** হালকা নোটিফিকেশন শব্দ (Web Audio API — বাহ্যিক অডিও ফাইল ছাড়া) */
function playSoftChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
    setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 350);
  } catch {
    // ব্রাউজার অটোপ্লে পলিসি ব্লক করলে নীরবে এড়িয়ে যাবে
  }
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const locale = useLocale() as Locale;
  const tCommon = useTranslations("common");

  const { user, isAuthenticated } = useAuthStore();
  const unreadCount = useChatStore((s) => s.unreadCount);
  const initSoundMuted = useChatStore((s) => s.initSoundMuted);
  const resetChatStore = useChatStore((s) => s.resetChatStore);

  const socketRef = React.useRef<Socket | null>(null);
  const typingClearRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitRef = React.useRef<number>(0);
  const pathnameRef = React.useRef<string>(pathname);
  pathnameRef.current = pathname;

  const isEligible =
    Boolean(isAuthenticated) &&
    user?.status === "approved" &&
    user?.chatAccess === "approved";
  const isStaff = user?.role === "admin" || user?.role === "moderator";
  const currentUserId = user?._id || "";

  React.useEffect(() => {
    initSoundMuted();
  }, [initSoundMuted]);

  const refreshUnread = React.useCallback(async () => {
    if (!isEligible) return;
    try {
      const res = await getUnreadCount();
      if (res.data) {
        const prev = useChatStore.getState().unreadCount;
        const next = res.data.count ?? 0;
        useChatStore.getState().setUnreadCount(next, next > prev);
        useChatStore.getState().setFirstUnreadMessageId(res.data.firstUnreadMessageId ?? null);
      }
    } catch {
      // ignore transient errors
    }
  }, [isEligible]);

  const refreshPresence = React.useCallback(async () => {
    if (!isEligible) return;
    try {
      const res = await getChatPresence();
      if (res.data) {
        useChatStore.getState().setPresence(res.data);
      }
    } catch {
      // ignore transient errors
    }
  }, [isEligible]);

  const refetchMessages = React.useCallback(async () => {
    if (!isEligible) return;
    try {
      const limit = USE_MOCK ? 15 : 30;
      const res = await getChatMessages(undefined, limit);
      const latest = res.data || [];
      if (latest.length === 0) {
        useChatStore.getState().setMessages([]);
        return;
      }
      const current = useChatStore.getState().messages;
      if (current.length === 0) {
        useChatStore.getState().setMessages(latest);
        useChatStore.getState().setHasMoreOld(latest.length >= limit);
        return;
      }
      const boundaryTime = new Date(latest[0].createdAt).getTime();
      const olderKept = current.filter(
        (m) => new Date(m.createdAt).getTime() < boundaryTime && !latest.some((l) => l._id === m._id)
      );
      const combined = [...olderKept, ...latest].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      useChatStore.getState().setMessages(combined);
    } catch {
      // ignore
    }
  }, [isEligible]);

  // ব্রাউজার ট্যাব টাইটেলে অপঠিত সংখ্যা: "(3) Kahalur Uttorsuri"
  React.useEffect(() => {
    if (typeof document === "undefined") return;

    const syncTitle = () => {
      const rawTitle = document.title || tCommon("orgName");
      const cleanTitle = rawTitle.replace(/^\([^)]+\)\s*/, "").trim() || tCommon("orgName");
      const target =
        isEligible && unreadCount > 0
          ? `(${formatNumber(unreadCount, locale)}) ${cleanTitle}`
          : cleanTitle;
      if (document.title !== target) {
        document.title = target;
      }
    };

    syncTitle();
    const titleEl = document.querySelector("title");
    if (!titleEl) return;
    const observer = new MutationObserver(() => syncTitle());
    observer.observe(titleEl, { childList: true });
    return () => observer.disconnect();
  }, [unreadCount, isEligible, pathname, locale, tCommon]);

  // মূল সকেট কানেকশন ও গ্লোবাল সিঙ্ক
  React.useEffect(() => {
    if (!isEligible) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      resetChatStore();
      return;
    }

    refreshUnread();
    refreshPresence();

    const onOnline = () => {
      if (USE_MOCK) {
        useChatStore.getState().setConnectionStatus("connected");
      } else {
        useChatStore.getState().setConnectionStatus("reconnecting");
        socketRef.current?.connect();
      }
      refreshUnread();
      refreshPresence();
      if (pathnameRef.current === "/chat") {
        refetchMessages();
      }
    };

    const onOffline = () => {
      useChatStore.getState().setConnectionStatus("offline");
    };

    const onVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      refreshUnread();
      refreshPresence();
      if (pathnameRef.current === "/chat") {
        refetchMessages();
      }
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("focus", onVisibilityOrFocus);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);

    if (USE_MOCK) {
      useChatStore
        .getState()
        .setConnectionStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "connected");
      return () => {
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("focus", onVisibilityOrFocus);
        document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      };
    }

    let hasConnectedOnce = false;
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "", {
      withCredentials: true,
      transports: ["polling", "websocket"],
      auth: (cb) => {
        getSocketToken()
          .then((res) => cb({ token: res.data?.token }))
          .catch(() => cb({}));
      },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      useChatStore.getState().setConnectionStatus("connected");
      socket.emit("chat:join");
      refreshPresence();
      if (hasConnectedOnce) {
        refreshUnread();
        if (pathnameRef.current === "/chat") {
          refetchMessages();
        }
      }
      hasConnectedOnce = true;
    });

    socket.on("disconnect", () => {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      useChatStore.getState().setConnectionStatus(offline ? "offline" : "reconnecting");
    });

    socket.on("connect_error", () => {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      useChatStore.getState().setConnectionStatus(offline ? "offline" : "reconnecting");
    });

    socket.io.on("reconnect_attempt", () => {
      const offline = typeof navigator !== "undefined" && !navigator.onLine;
      useChatStore.getState().setConnectionStatus(offline ? "offline" : "reconnecting");
    });

    socket.on("chat:message", (msg: ChatMessage) => {
      const store = useChatStore.getState();
      store.appendMessage(msg);

      const senderId =
        typeof msg.sender === "object" ? msg.sender?._id : msg.sender;
      const isOwn = Boolean(senderId && senderId === currentUserId);
      const isViewingChat =
        pathnameRef.current === "/chat" &&
        typeof document !== "undefined" &&
        document.visibilityState === "visible";

      if (!isOwn && !store.soundMuted && !isViewingChat) {
        playSoftChime();
      }
    });

    socket.on("chat:unread-update", (payload: { count?: number }) => {
      const next = typeof payload?.count === "number" ? payload.count : 0;
      const store = useChatStore.getState();
      const prev = store.unreadCount;
      store.setUnreadCount(next, next > prev);
      if (next === 0) {
        store.setFirstUnreadMessageId(null);
      }
    });

    socket.on(
      "chat:seen",
      (payload: {
        userId?: string;
        name?: string;
        avatar?: string;
        lastMessageId?: string;
        prevLastReadAt?: string | null;
      }) => {
        if (!payload?.userId || !payload?.lastMessageId) return;
        useChatStore.getState().applySeenUpdate({
          userId: payload.userId,
          name: payload.name || tCommon("someone"),
          avatar: payload.avatar,
          lastMessageId: payload.lastMessageId,
          prevLastReadAt: payload.prevLastReadAt ?? null,
        });
      }
    );

    socket.on(
      "chat:presence",
      (payload: { userId?: string; online?: boolean; lastActiveAt?: string | null }) => {
        if (!payload?.userId) return;
        const known = useChatStore
          .getState()
          .presence.some((p) => p.user._id === payload.userId);
        if (!known) {
          refreshPresence();
          return;
        }
        useChatStore.getState().upsertPresence({
          userId: payload.userId,
          online: Boolean(payload.online),
          lastActiveAt: payload.lastActiveAt ?? null,
        });
      }
    );

    socket.on(
      "chat:reaction-updated",
      (payload: {
        messageId?: string;
        summary?: Partial<Record<ReactionType, number>>;
        totalReactions?: number;
        actorId?: string;
        actorType?: ReactionType | null;
      }) => {
        if (!payload?.messageId) return;
        useChatStore.getState().applyReactionUpdate({
          messageId: payload.messageId,
          summary: payload.summary || {},
          totalReactions: payload.totalReactions ?? 0,
          actorId: payload.actorId ?? "",
          actorType: payload.actorType ?? null,
          currentUserId,
        });
      }
    );

    socket.on("chat:typing", (payload: { name?: string; userId?: string } | string) => {
      const name = typeof payload === "string" ? payload : payload?.name || tCommon("someone");
      const senderId = typeof payload === "object" ? payload?.userId : undefined;
      if (senderId && senderId === currentUserId) return;
      useChatStore.getState().setTypingUser(name);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
      typingClearRef.current = setTimeout(() => {
        useChatStore.getState().setTypingUser(null);
      }, 3000);
    });

    socket.on(
      "chat:message-unsent",
      (payload: { messageId?: string; senderId?: string; senderFirstName?: string }) => {
        if (!payload?.messageId) return;
        useChatStore
          .getState()
          .markMessageUnsent(payload.messageId, payload.senderId, payload.senderFirstName);
      }
    );

    socket.on("chat:message-removed", (payload: { messageId?: string } | string) => {
      const id = typeof payload === "string" ? payload : payload?.messageId;
      if (!id) return;
      useChatStore.getState().removeMessage(id);
    });

    socket.on("chat:message-edited", (payload: ChatMessage) => {
      if (!payload?._id) return;
      useChatStore
        .getState()
        .applyMessageEdit(
          payload._id,
          payload.text || "",
          payload.editedAt || new Date().toISOString()
        );
    });

    socket.on("chat:removed", () => {
      useChatStore.getState().setRemovedFromChat(true);
      useChatStore.getState().setUnreadCount(0, false);
    });

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("focus", onVisibilityOrFocus);
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    isEligible,
    isStaff,
    currentUserId,
    resetChatStore,
    refreshUnread,
    refreshPresence,
    refetchMessages,
    tCommon,
  ]);

  const sendMessage = React.useCallback(
    ({
      text,
      images,
      replyTo,
    }: {
      text?: string;
      images?: string[];
      replyTo?: string;
    }) => {
      if (USE_MOCK) {
        let replyPreview: ChatMessage["replyTo"] = null;
        if (replyTo) {
          const target = useChatStore
            .getState()
            .messages.find((m) => m._id === replyTo);
          if (target) {
            const s = typeof target.sender === "object" ? target.sender : null;
            replyPreview = {
              _id: target._id,
              text: target.text || "",
              hasImages: (target.images?.length ?? 0) > 0,
              isUnsent: Boolean(target.isUnsent),
              senderId: s?._id || String(target.sender),
              senderName: s?.name || "",
            };
          }
        }
        const msg: ChatMessage = {
          _id: `m_${Date.now()}`,
          sender: (user as User) || {
            _id: "me",
            name: "Member",
            email: "",
            phone: "",
            role: "member",
            status: "approved",
            createdAt: new Date().toISOString(),
          },
          text: text?.trim() || undefined,
          images: images && images.length > 0 ? images : undefined,
          replyTo: replyPreview,
          isUnsent: false,
          seenCount: 0,
          seenBy: [],
          totalReactions: 0,
          reactionSummary: {},
          myReaction: null,
          createdAt: new Date().toISOString(),
        };
        useChatStore.getState().appendMessage(msg);
        return;
      }
      socketRef.current?.emit("chat:message", {
        text: text?.trim() || "",
        images: images || [],
        replyTo: replyTo || "",
      });
    },
    [user]
  );

  const emitTyping = React.useCallback(() => {
    if (USE_MOCK || !user) return;
    const now = Date.now();
    if (now - lastTypingEmitRef.current > 1500) {
      lastTypingEmitRef.current = now;
      socketRef.current?.emit("chat:typing", {
        userId: user._id,
        name: user.name,
      });
    }
  }, [user]);

  const value = React.useMemo(
    () => ({
      sendMessage,
      emitTyping,
      refetchMessages,
      refreshUnread,
      refreshPresence,
    }),
    [sendMessage, emitTyping, refetchMessages, refreshUnread, refreshPresence]
  );

  return <ChatSocketContext.Provider value={value}>{children}</ChatSocketContext.Provider>;
}
