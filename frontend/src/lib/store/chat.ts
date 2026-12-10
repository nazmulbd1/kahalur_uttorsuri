import { create } from "zustand";
import type {
  ChatMessage,
  ChatPresenceItem,
  ReactionType,
} from "@/types";

export type SocketConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "offline";

const MUTE_COOKIE = "CHAT_SOUND_MUTED";

function readMuteCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((row) => row === `${MUTE_COOKIE}=1`);
}

function writeMuteCookie(muted: boolean) {
  if (typeof document === "undefined") return;
  if (muted) {
    document.cookie = `${MUTE_COOKIE}=1; path=/; max-age=${
      60 * 60 * 24 * 365
    }; SameSite=Lax`;
  } else {
    document.cookie = `${MUTE_COOKIE}=0; path=/; max-age=${
      60 * 60 * 24 * 365
    }; SameSite=Lax`;
  }
}

interface ChatStoreState {
  unreadCount: number;
  unreadPulseKey: number;
  firstUnreadMessageId: string | null;
  messages: ChatMessage[];
  hasMoreOld: boolean;
  presence: ChatPresenceItem[];
  connectionStatus: SocketConnectionStatus;
  typingUser: string | null;
  soundMuted: boolean;
  removedFromChat: boolean;

  setUnreadCount: (count: number, pulse?: boolean) => void;
  setFirstUnreadMessageId: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  prependMessages: (older: ChatMessage[]) => void;
  appendMessage: (msg: ChatMessage) => void;
  setHasMoreOld: (hasMore: boolean) => void;
  markMessageUnsent: (
    messageId: string,
    senderId?: string,
    senderFirstName?: string
  ) => void;
  applyMessageEdit: (messageId: string, text: string, editedAt: string) => void;
  removeMessage: (messageId: string) => void;

  setPresence: (list: ChatPresenceItem[]) => void;
  upsertPresence: (payload: {
    userId: string;
    online: boolean;
    lastActiveAt: string | null;
  }) => void;

  applyReactionUpdate: (payload: {
    messageId: string;
    summary: Partial<Record<ReactionType, number>>;
    totalReactions: number;
    actorId: string;
    actorType: ReactionType | null;
    currentUserId?: string;
  }) => void;

  setOptimisticReaction: (
    messageId: string,
    nextType: ReactionType | null
  ) => {
    prevSummary: Partial<Record<ReactionType, number>>;
    prevTotal: number;
    prevMyReaction: ReactionType | null;
  } | null;

  rollbackReaction: (
    messageId: string,
    snapshot: {
      prevSummary: Partial<Record<ReactionType, number>>;
      prevTotal: number;
      prevMyReaction: ReactionType | null;
    }
  ) => void;

  applySeenUpdate: (payload: {
    userId: string;
    name: string;
    avatar?: string;
    lastMessageId: string;
    prevLastReadAt?: string | null;
  }) => void;

  setConnectionStatus: (status: SocketConnectionStatus) => void;
  setTypingUser: (name: string | null) => void;
  setRemovedFromChat: (removed: boolean) => void;
  initSoundMuted: () => void;
  toggleSoundMuted: () => void;
  resetChatStore: () => void;
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  unreadCount: 0,
  unreadPulseKey: 0,
  firstUnreadMessageId: null,
  messages: [],
  hasMoreOld: true,
  presence: [],
  connectionStatus: "idle",
  typingUser: null,
  soundMuted: false,
  removedFromChat: false,

  setUnreadCount: (count, pulse = false) =>
    set((s) => ({
      unreadCount: Math.max(0, count),
      unreadPulseKey:
        pulse || count > s.unreadCount
          ? s.unreadPulseKey + 1
          : s.unreadPulseKey,
    })),

  setFirstUnreadMessageId: (id) => set({ firstUnreadMessageId: id }),

  setMessages: (messages) => set({ messages }),

  prependMessages: (older) =>
    set((s) => {
      if (older.length === 0) return s;
      const seen = new Set(s.messages.map((m) => m._id));
      const uniqueOlder = older.filter((m) => !seen.has(m._id));
      return { messages: [...uniqueOlder, ...s.messages] };
    }),

  appendMessage: (msg) =>
    set((s) => {
      if (s.messages.some((m) => m._id === msg._id)) return s;
      return { messages: [...s.messages, msg] };
    }),

  setHasMoreOld: (hasMoreOld) => set({ hasMoreOld }),

  markMessageUnsent: (messageId, senderId, senderFirstName) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m._id === messageId
          ? {
              ...m,
              isUnsent: true,
              text: "",
              images: [],
              reactionSummary: {},
              totalReactions: 0,
              myReaction: null,
              seenCount: 0,
              seenBy: [],
              unsentFirstName: senderFirstName ?? m.unsentFirstName,
              sender:
                typeof m.sender === "object"
                  ? { ...m.sender, _id: senderId || m.sender._id }
                  : senderId || m.sender,
            }
          : m
      ),
    })),

  removeMessage: (messageId) =>
    set((s) => ({
      messages: s.messages.filter((m) => m._id !== messageId),
    })),

  applyMessageEdit: (messageId, text, editedAt) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m._id === messageId
          ? { ...m, text, editedAt, isEdited: true }
          : m
      ),
    })),

  setPresence: (presence) => set({ presence }),

  upsertPresence: ({ userId, online, lastActiveAt }) =>
    set((s) => {
      const updated = s.presence.map((item) =>
        item.user._id === userId ? { ...item, online, lastActiveAt } : item
      );
      updated.sort((a, b) => {
        if (a.online !== b.online) return a.online ? -1 : 1;
        const aTs = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
        const bTs = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
        return bTs - aTs;
      });
      return { presence: updated };
    }),

  applyReactionUpdate: ({
    messageId,
    summary,
    totalReactions,
    actorId,
    actorType,
    currentUserId,
  }) =>
    set((s) => ({
      messages: s.messages.map((m) => {
        if (m._id !== messageId) return m;
        return {
          ...m,
          reactionSummary: summary,
          totalReactions,
          myReaction:
            currentUserId && actorId === currentUserId
              ? actorType
              : m.myReaction ?? null,
        };
      }),
    })),

  setOptimisticReaction: (messageId, nextType) => {
    const target = get().messages.find((m) => m._id === messageId);
    if (!target) return null;

    const prevSummary = { ...(target.reactionSummary || {}) };
    const prevTotal = target.totalReactions ?? 0;
    const prevMyReaction = target.myReaction ?? null;

    const nextSummary = { ...prevSummary };
    if (prevMyReaction && nextSummary[prevMyReaction]) {
      nextSummary[prevMyReaction] = Math.max(
        0,
        (nextSummary[prevMyReaction] || 1) - 1
      );
      if (nextSummary[prevMyReaction] === 0) {
        delete nextSummary[prevMyReaction];
      }
    }
    if (nextType) {
      nextSummary[nextType] = (nextSummary[nextType] || 0) + 1;
    }
    const nextTotal = Object.values(nextSummary).reduce(
      (sum, val) => sum + (val || 0),
      0
    );

    set((s) => ({
      messages: s.messages.map((m) =>
        m._id === messageId
          ? {
              ...m,
              reactionSummary: nextSummary,
              totalReactions: nextTotal,
              myReaction: nextType,
            }
          : m
      ),
    }));

    return { prevSummary, prevTotal, prevMyReaction };
  },

  rollbackReaction: (messageId, snapshot) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m._id === messageId
          ? {
              ...m,
              reactionSummary: snapshot.prevSummary,
              totalReactions: snapshot.prevTotal,
              myReaction: snapshot.prevMyReaction,
            }
          : m
      ),
    })),

  applySeenUpdate: ({ userId, name, avatar, lastMessageId, prevLastReadAt }) =>
    set((s) => {
      const targetIdx = s.messages.findIndex((m) => m._id === lastMessageId);
      if (targetIdx === -1) return s;

      const prevReadMs = prevLastReadAt ? new Date(prevLastReadAt).getTime() : null;

      const updated = s.messages.map((m, idx) => {
        if (idx > targetIdx || m.isUnsent) return m;
        const senderId =
          typeof m.sender === "object" ? m.sender._id : String(m.sender);
        if (senderId === userId) return m;

        if (prevReadMs !== null && !isNaN(prevReadMs)) {
          const msgMs = new Date(m.createdAt).getTime();
          if (msgMs <= prevReadMs) return m;
        }

        const existingSeenBy = m.seenBy || [];
        if (existingSeenBy.some((u) => u._id === userId)) return m;

        const nextCount = (m.seenCount ?? existingSeenBy.length) + 1;
        const nextSeenBy = [
          { _id: userId, name, avatar },
          ...existingSeenBy,
        ].slice(0, 3);

        return {
          ...m,
          seenCount: nextCount,
          seenBy: nextSeenBy,
        };
      });

      return { messages: updated };
    }),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setTypingUser: (typingUser) => set({ typingUser }),
  setRemovedFromChat: (removedFromChat) => set({ removedFromChat }),

  initSoundMuted: () => set({ soundMuted: readMuteCookie() }),

  toggleSoundMuted: () =>
    set((s) => {
      const next = !s.soundMuted;
      writeMuteCookie(next);
      return { soundMuted: next };
    }),

  resetChatStore: () =>
    set({
      unreadCount: 0,
      firstUnreadMessageId: null,
      messages: [],
      hasMoreOld: true,
      presence: [],
      connectionStatus: "idle",
      typingUser: null,
      removedFromChat: false,
    }),
}));
