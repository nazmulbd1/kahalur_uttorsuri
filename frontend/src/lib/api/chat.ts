import apiClient, { USE_MOCK, successResponse } from "./axios";
import type {
  ApiResponse,
  ChatMessage,
  ChatRequest,
  ChatMember,
  ChatUnreadSummary,
  ChatPresenceItem,
  MessageSeenDetail,
  MessageReactionDetail,
  ReactionType,
} from "@/types";
import {
  mockChatMessages,
  mockChatRequests,
  mockChatMembers,
  getMockCurrentUser,
} from "@/lib/mock";

// Mock সেশনের জন্য রিড ওয়াটারমার্ক ও রিঅ্যাকশন স্টেট
let mockLastReadId: string | null = "m6";
const mockReactionsByMsg = new Map<string, { userId: string; type: ReactionType }[]>();

function initMockReactions() {
  if (mockReactionsByMsg.size > 0) return;
  for (const m of mockChatMessages) {
    const entries: { userId: string; type: ReactionType }[] = [];
    if (m.myReaction) {
      entries.push({ userId: getMockCurrentUser()._id, type: m.myReaction });
    }
    mockReactionsByMsg.set(m._id, entries);
  }
}

/** চ্যাট স্ট্যাটাস */
export async function getChatStatus(): Promise<
  ApiResponse<{
    access: "none" | "pending" | "approved" | "removed";
  }>
> {
  if (USE_MOCK) {
    const user = getMockCurrentUser();
    return successResponse({ access: user.chatAccess || "none" });
  }
  const res = await apiClient.get("/chat/status");
  return res.data;
}

/** চ্যাটে যুক্ত হওয়ার অনুরোধ */
export async function requestChatAccess(): Promise<ApiResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const user = getMockCurrentUser();
    user.chatAccess = "pending";
    if (!mockChatRequests.some((r) => typeof r.user === "object" && r.user._id === user._id)) {
      mockChatRequests.unshift({
        _id: `cr_${Date.now()}`,
        user,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
    }
    return successResponse(null, "অনুরোধ পাঠানো হয়েছে");
  }
  const res = await apiClient.post("/chat/request");
  return res.data;
}

/** চ্যাট মেসেজ লিস্ট (cursor pagination সহ) */
export async function getChatMessages(
  before?: string,
  limit = 30
): Promise<ApiResponse<ChatMessage[]>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    if (!before) {
      const start = Math.max(0, mockChatMessages.length - limit);
      return successResponse(mockChatMessages.slice(start));
    }
    const idx = mockChatMessages.findIndex((m) => m._id === before);
    if (idx <= 0) return successResponse([]);
    const start = Math.max(0, idx - limit);
    return successResponse(mockChatMessages.slice(start, idx));
  }
  const params = new URLSearchParams({ limit: String(limit) });
  if (before) params.set("before", before);
  const res = await apiClient.get(`/chat/messages?${params.toString()}`);
  return res.data;
}

/** Unread মেসেজ সংখ্যা ও প্রথম অপঠিত মেসেজ ID */
export async function getUnreadCount(): Promise<ApiResponse<ChatUnreadSummary>> {
  if (USE_MOCK) {
    const current = getMockCurrentUser();
    if (current.chatAccess !== "approved") {
      return successResponse({ count: 0, firstUnreadMessageId: null });
    }
    const readIdx = mockLastReadId
      ? mockChatMessages.findIndex((m) => m._id === mockLastReadId)
      : -1;
    const unread = mockChatMessages
      .slice(readIdx + 1)
      .filter((m) => {
        const sid = typeof m.sender === "object" ? m.sender._id : m.sender;
        return !m.isUnsent && sid !== current._id;
      });
    return successResponse({
      count: unread.length,
      firstUnreadMessageId: unread[0]?._id ?? null,
    });
  }
  const res = await apiClient.get("/chat/unread-count");
  return res.data;
}

/** মেসেজ পড়া হয়েছে হিসেবে চিহ্নিত */
export async function markChatRead(
  lastMessageId: string
): Promise<ApiResponse<{ lastMessageId: string; unreadCount: number }>> {
  if (USE_MOCK) {
    const newIdx = mockChatMessages.findIndex((m) => m._id === lastMessageId);
    const oldIdx = mockLastReadId
      ? mockChatMessages.findIndex((m) => m._id === mockLastReadId)
      : -1;
    if (newIdx > oldIdx) {
      mockLastReadId = lastMessageId;
    }
    const unread = await getUnreadCount();
    return successResponse({
      lastMessageId,
      unreadCount: unread.data.count,
    });
  }
  const res = await apiClient.post("/chat/read", { lastMessageId });
  return res.data;
}

/** একটি মেসেজের Seen ও Not-seen বিস্তারিত */
export async function getMessageSeen(
  messageId: string
): Promise<ApiResponse<MessageSeenDetail>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 150));
    const current = getMockCurrentUser();
    const msg = mockChatMessages.find((m) => m._id === messageId);
    const senderId =
      msg && typeof msg.sender === "object" ? msg.sender._id : msg?.sender;
    const isStaffOrSender =
      current.role === "admin" ||
      current.role === "moderator" ||
      current._id === senderId;
    const seenList = (msg?.seenBy || []).map((u, i) => ({
      user: u,
      seenAt: new Date(Date.now() - (i + 1) * 180000).toISOString(),
    }));
    const seenIds = new Set(seenList.map((s) => s.user._id));
    const notSeen = isStaffOrSender
      ? mockChatMembers
          .filter(
            (cm) =>
              cm.user.chatAccess === "approved" &&
              cm.user._id !== senderId &&
              !seenIds.has(cm.user._id)
          )
          .map((cm) => ({
            user: {
              _id: cm.user._id,
              name: cm.user.name,
              avatar: cm.user.avatar,
            },
          }))
      : undefined;
    return successResponse({
      seenBy: seenList,
      ...(isStaffOrSender ? { notSeen } : {}),
    });
  }
  const res = await apiClient.get(`/chat/messages/${messageId}/seen`);
  return res.data;
}

/** স্টাফ: চ্যাট সদস্যদের অনলাইন/অফলাইন উপস্থিতি */
export async function getChatPresence(): Promise<ApiResponse<ChatPresenceItem[]>> {
  if (USE_MOCK) {
    const current = getMockCurrentUser();
    const now = Date.now();
    const approved = mockChatMembers.filter(
      (cm) => cm.user.chatAccess === "approved"
    );
    const list: ChatPresenceItem[] = approved.map((cm, idx) => {
      const online = cm.user._id === current._id || idx % 2 === 0;
      return {
        user: {
          _id: cm.user._id,
          name: cm.user.name,
          avatar: cm.user.avatar,
          role: cm.user.role,
        },
        online,
        lastActiveAt: online
          ? null
          : new Date(now - (idx + 1) * 12 * 60 * 1000).toISOString(),
      };
    });
    list.sort((a, b) => (a.online === b.online ? 0 : a.online ? -1 : 1));
    return successResponse(list);
  }
  const res = await apiClient.get("/chat/presence");
  return res.data;
}

/** রিঅ্যাকশন যোগ বা পরিবর্তন */
export async function addOrUpdateReaction(
  messageId: string,
  type: ReactionType
): Promise<
  ApiResponse<{
    messageId: string;
    summary: Partial<Record<ReactionType, number>>;
    totalReactions: number;
    myReaction: ReactionType;
  }>
> {
  if (USE_MOCK) {
    initMockReactions();
    const msg = mockChatMessages.find((m) => m._id === messageId);
    if (msg) {
      const summary = { ...(msg.reactionSummary || {}) };
      if (msg.myReaction && summary[msg.myReaction]) {
        summary[msg.myReaction] = Math.max(0, (summary[msg.myReaction] || 1) - 1);
        if (summary[msg.myReaction] === 0) delete summary[msg.myReaction];
      }
      summary[type] = (summary[type] || 0) + 1;
      msg.reactionSummary = summary;
      msg.myReaction = type;
      msg.totalReactions = Object.values(summary).reduce(
        (s, n) => s + (n || 0),
        0
      );
      return successResponse({
        messageId,
        summary,
        totalReactions: msg.totalReactions,
        myReaction: type,
      });
    }
    return successResponse({
      messageId,
      summary: { [type]: 1 },
      totalReactions: 1,
      myReaction: type,
    });
  }
  const res = await apiClient.post(`/chat/messages/${messageId}/reactions`, {
    type,
  });
  return res.data;
}

/** নিজের রিঅ্যাকশন সরানো */
export async function removeReaction(
  messageId: string
): Promise<
  ApiResponse<{
    messageId: string;
    summary: Partial<Record<ReactionType, number>>;
    totalReactions: number;
    myReaction: null;
  }>
> {
  if (USE_MOCK) {
    const msg = mockChatMessages.find((m) => m._id === messageId);
    if (msg && msg.myReaction) {
      const summary = { ...(msg.reactionSummary || {}) };
      if (summary[msg.myReaction]) {
        summary[msg.myReaction] = Math.max(0, (summary[msg.myReaction] || 1) - 1);
        if (summary[msg.myReaction] === 0) delete summary[msg.myReaction];
      }
      msg.reactionSummary = summary;
      msg.myReaction = null;
      msg.totalReactions = Object.values(summary).reduce(
        (s, n) => s + (n || 0),
        0
      );
      return successResponse({
        messageId,
        summary,
        totalReactions: msg.totalReactions,
        myReaction: null,
      });
    }
    return successResponse({
      messageId,
      summary: {},
      totalReactions: 0,
      myReaction: null,
    });
  }
  const res = await apiClient.delete(`/chat/messages/${messageId}/reactions`);
  return res.data;
}

/** একটি মেসেজের সব রিঅ্যাকশনের তালিকা */
export async function getMessageReactions(
  messageId: string
): Promise<ApiResponse<MessageReactionDetail>> {
  if (USE_MOCK) {
    const current = getMockCurrentUser();
    const msg = mockChatMessages.find((m) => m._id === messageId);
    const counts: Record<ReactionType, number> = {
      like: 0,
      care: 0,
      love: 0,
      haha: 0,
      sad: 0,
      angry: 0,
    };
    const reactions: { user: { _id: string; name: string; avatar?: string }; type: ReactionType }[] = [];
    const summary = msg?.reactionSummary || {};
    let idx = 0;
    if (msg?.myReaction) {
      counts[msg.myReaction] = 1;
      reactions.push({
        user: { _id: current._id, name: current.name, avatar: current.avatar },
        type: msg.myReaction,
      });
    }
    for (const [k, rawCount] of Object.entries(summary)) {
      const t = k as ReactionType;
      const remaining = (rawCount || 0) - (msg?.myReaction === t ? 1 : 0);
      for (let i = 0; i < remaining; i++) {
        const cm = mockChatMembers[(idx++) % mockChatMembers.length]?.user;
        if (cm) {
          counts[t] = (counts[t] || 0) + 1;
          reactions.push({
            user: { _id: cm._id, name: cm.name, avatar: cm.avatar },
            type: t,
          });
        }
      }
    }
    return successResponse({
      reactions,
      counts,
      totalReactions: reactions.length,
    });
  }
  const res = await apiClient.get(`/chat/messages/${messageId}/reactions`);
  return res.data;
}

/** চ্যাটে ছবি আপলোড (progress callback সহ) */
export async function uploadChatImage(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ApiResponse<{ url: string }>> {
  if (USE_MOCK) {
    for (const p of [25, 55, 85, 100]) {
      await new Promise((r) => setTimeout(r, 120));
      onProgress?.(p);
    }
    return successResponse({ url: URL.createObjectURL(file) });
  }
  const form = new FormData();
  form.append("image", file);
  const res = await apiClient.post("/chat/upload", form, {
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return res.data;
}

/** নিজের মেসেজ Unsend (চ্যাট বক্স থেকে শুধু মালিক) */
export async function unsendChatMessage(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const msg = mockChatMessages.find((m) => m._id === id);
    if (msg) {
      msg.isUnsent = true;
      msg.text = "";
      msg.images = [];
      msg.reactionSummary = {};
      msg.totalReactions = 0;
      msg.myReaction = null;
      msg.seenCount = 0;
      msg.seenBy = [];
    }
    return successResponse(
      { messageId: id, isUnsent: true },
      "মেসেজটি সফলভাবে unsend করা হয়েছে"
    );
  }
  const res = await apiClient.delete(`/chat/messages/${id}/unsend`);
  return res.data;
}

/** নিজের মেসেজ এডিট (শুধু টেক্সট, শুধু মালিক) */
export async function editChatMessage(
  id: string,
  text: string
): Promise<ApiResponse<ChatMessage>> {
  if (USE_MOCK) {
    const msg = mockChatMessages.find((m) => m._id === id);
    if (msg) {
      msg.text = text;
      msg.editedAt = new Date().toISOString();
      msg.isEdited = true;
      return successResponse(
        { ...msg },
        "মেসেজ সফলভাবে আপডেট হয়েছে"
      );
    }
    return successResponse(null as unknown as ChatMessage, "মেসেজ পাওয়া যায়নি");
  }
  const res = await apiClient.patch(`/chat/messages/${id}`, { text });
  return res.data;
}

/** অ্যাডমিন: চ্যাট থেকে মেসেজ ডিলিট (শুধু admin) */
export async function adminDeleteChatMessage(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockChatMessages.findIndex((m) => m._id === id);
    if (idx !== -1) mockChatMessages.splice(idx, 1);
    return successResponse(
      { messageId: id, isRemovedByAdmin: true },
      "মেসেজটি সফলভাবে ডিলিট করা হয়েছে"
    );
  }
  const res = await apiClient.delete(`/admin/chat/messages/${id}`);
  return res.data;
}

/** অ্যাডমিন: চ্যাট অনুরোধ তালিকা */
export async function getChatRequests(): Promise<ApiResponse<ChatRequest[]>> {
  if (USE_MOCK) return successResponse([...mockChatRequests]);
  const res = await apiClient.get("/admin/chat/requests");
  return res.data;
}

/** অ্যাডমিন: চ্যাট অনুরোধ অনুমোদন */
export async function approveChatRequest(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockChatRequests.findIndex((r) => r._id === id);
    if (idx !== -1) {
      const req = mockChatRequests[idx];
      if (typeof req.user === "object") {
        req.user.chatAccess = "approved";
        if (!mockChatMembers.some((cm) => cm.user._id === (req.user as any)._id)) {
          mockChatMembers.push({
            _id: `cm_${Date.now()}`,
            user: req.user,
            joinedAt: new Date().toISOString(),
          });
        }
      }
      mockChatRequests.splice(idx, 1);
    }
    return successResponse(null, "অনুমোদিত");
  }
  const res = await apiClient.patch(`/admin/chat/requests/${id}/approve`);
  return res.data;
}

/** অ্যাডমিন: চ্যাট অনুরোধ প্রত্যাখ্যান */
export async function rejectChatRequest(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const idx = mockChatRequests.findIndex((r) => r._id === id);
    if (idx !== -1) {
      const req = mockChatRequests[idx];
      if (typeof req.user === "object") req.user.chatAccess = "none";
      mockChatRequests.splice(idx, 1);
    }
    return successResponse(null, "প্রত্যাখ্যাত");
  }
  const res = await apiClient.patch(`/admin/chat/requests/${id}/reject`);
  return res.data;
}

/** চ্যাট রুমের অনুমোদিত মেম্বার তালিকা (সকল approved chat সদস্যের জন্য) */
export async function getRoomChatMembers(): Promise<ApiResponse<ChatMember[]>> {
  if (USE_MOCK) return successResponse([...mockChatMembers]);
  const res = await apiClient.get("/chat/members");
  return res.data;
}

/** অ্যাডমিন: চ্যাট মেম্বার তালিকা */
export async function getChatMembers(): Promise<ApiResponse<ChatMember[]>> {
  if (USE_MOCK) return successResponse([...mockChatMembers]);
  const res = await apiClient.get("/admin/chat/members");
  return res.data;
}

/** অ্যাডমিন: চ্যাট মেম্বার রিমুভ */
export async function removeChatMember(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const member = mockChatMembers.find((m) => m._id === id || m.user._id === id);
    if (member) {
      member.user.chatAccess = "removed";
    }
    return successResponse(null, "সদস্য সরানো হয়েছে");
  }
  const res = await apiClient.patch(`/admin/chat/members/${id}/remove`);
  return res.data;
}

/** অ্যাডমিন: চ্যাট মেম্বার আবার যোগ */
export async function addChatMember(id: string): Promise<ApiResponse> {
  if (USE_MOCK) {
    const member = mockChatMembers.find((m) => m._id === id || m.user._id === id);
    if (member) {
      member.user.chatAccess = "approved";
    }
    return successResponse(null, "সদস্য যোগ করা হয়েছে");
  }
  const res = await apiClient.patch(`/admin/chat/members/${id}/add`);
  return res.data;
}

/** অ্যাডমিন: সব চ্যাট মেসেজ */
export async function getAdminChatMessages(
  limitOrParams:
    | number
    | { page?: number; limit?: number; search?: string; sender?: string } = 100
): Promise<ApiResponse<ChatMessage[]>> {
  const opts =
    typeof limitOrParams === "number"
      ? { limit: limitOrParams }
      : limitOrParams;

  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    let list = [...mockChatMessages];
    if (opts.sender) {
      list = list.filter((m) => {
        const sid = typeof m.sender === "object" ? m.sender._id : m.sender;
        return sid === opts.sender;
      });
    }
    if (opts.search) {
      const s = opts.search.toLowerCase();
      list = list.filter(
        (m) => !m.isUnsent && (m.text || "").toLowerCase().includes(s)
      );
    }
    return successResponse(list);
  }
  const params = new URLSearchParams({ limit: String(opts.limit || 100) });
  if (opts.page) params.set("page", String(opts.page));
  if (opts.search) params.set("search", opts.search);
  if (opts.sender) params.set("sender", opts.sender);
  const res = await apiClient.get(`/admin/chat/messages?${params.toString()}`);
  return res.data;
}
