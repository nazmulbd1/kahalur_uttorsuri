"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import {
  Send,
  Image as ImageIcon,
  X,
  Trash2,
  Users,
  Clock,
  Loader2,
  SmilePlus,
  Volume2,
  VolumeX,
  WifiOff,
  ArrowDown,
  Reply,
  Pencil,
  Check,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/auth";
import { useChatStore } from "@/lib/store/chat";
import { useChatSocket } from "@/components/providers/socket-provider";
import { AuthGuard } from "@/components/auth/auth-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import {
  ReactionPickerPopover,
  ReactionChip,
  ReactionsDetailModal,
} from "@/components/chat/reactions";
import { SeenRow, SeenDetailModal } from "@/components/chat/seen-indicator";
import { PresencePanel } from "@/components/chat/presence-sidebar";
import {
  getChatStatus,
  getChatMessages,
  uploadChatImage,
  unsendChatMessage,
  editChatMessage,
  markChatRead,
  addOrUpdateReaction,
  removeReaction,
} from "@/lib/api/chat";
import { USE_MOCK } from "@/lib/api/axios";
import { formatNumber, formatTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { ChatMessage, ReactionType, User } from "@/types";
import type { Locale } from "@/i18n/config";

function getFirstName(fullName?: string, fallback = "Member"): string {
  if (!fullName) return fallback;
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || fallback;
}

/**
 * রিঅ্যাকশন পিকারকে document.body-তে portal করে বাবলের রেক্ট থেকে ডাইনামিক
 * পজিশন দেয়, যাতে মেসেজ এরিয়ার overflow/scroll ক্লিপিং না হয়। উপরে জায়গা
 * না থাকলে পপওভার বাবলের নিচে ফ্লিপ করে। যেকোনো ডিভাইসে (mouse/touch/pen)
 * বাইরে pointerdown করলে onOutside কল হয়।
 */
function ReactionPickerPortal({
  messageId,
  alignRight,
  onOutside,
  children,
}: {
  messageId: string;
  alignRight?: boolean;
  onOutside: () => void;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = React.useState<React.CSSProperties>({
    top: 0,
    left: 0,
    visibility: "hidden",
  });

  const findAnchor = React.useCallback(
    () => document.querySelector<HTMLElement>(`[data-msg-anchor="${messageId}"]`),
    [messageId]
  );

  const update = React.useCallback(() => {
    const anchor = findAnchor();
    const el = ref.current;
    if (!anchor || !el) return;
    const rect = anchor.getBoundingClientRect();
    // offsetWidth/Height ব্যবহার করা হয় যাতে inner motion.div-এর scale
    // transform মাপকে প্রভাবিত না করে।
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const margin = 8;
    let top = rect.top - height - margin;
    if (top < margin) top = rect.bottom + margin; // উপরে জায়গা না থাকলে নিচে ফ্লিপ
    top = Math.min(top, window.innerHeight - height - margin);
    top = Math.max(top, margin);
    let left = alignRight ? rect.right - width : rect.left;
    left = Math.min(left, window.innerWidth - width - margin);
    left = Math.max(left, margin);
    setStyle({ top, left, visibility: "visible" });
  }, [findAnchor, alignRight]);

  React.useLayoutEffect(() => {
    update();
  }, [update]);

  React.useEffect(() => {
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  React.useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;
      if (findAnchor()?.contains(target)) return;
      onOutside();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [findAnchor, onOutside]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div ref={ref} style={style} className="fixed z-[60]">
      {children}
    </div>,
    document.body
  );
}

export default function ChatPage() {
  return (
    <AuthGuard>
      <ChatContent />
    </AuthGuard>
  );
}

function ChatContent() {
  const t = useTranslations("chat.states");
  const { user } = useAuthStore();
  const [access, setAccess] = React.useState<
    "none" | "pending" | "approved" | "removed"
  >("none");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    getChatStatus()
      .then((res) => {
        setAccess(res.data?.access || "none");
      })
      .catch(() => {
        setAccess(user?.chatAccess || "none");
      })
      .finally(() => setLoading(false));
  }, [user?.chatAccess]);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (access === "removed") {
    return (
      <StatusView
        icon={<X className="h-12 w-12" />}
        color="#E11D1D"
        title={t("removedTitle")}
        desc={t("removedDesc")}
      />
    );
  }

  // access === "none" বা "pending" — অ্যাডমিন এখনো গ্রুপে যোগ করেনি, তাই অপেক্ষা
  if (access !== "approved") {
    return (
      <StatusView
        icon={<Clock className="h-12 w-12" />}
        color="#F59E0B"
        title={t("waitingTitle")}
        desc={t("waitingDesc")}
      />
    );
  }

  return <ChatRoom userId={user?._id || ""} />;
}

function StatusView({
  icon,
  color,
  title,
  desc,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  color: string;
  title: string;
  desc: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="container mx-auto flex max-w-md flex-col items-center justify-center px-4 py-24 text-center">
      <div
        className="mb-6 flex h-24 w-24 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {icon}
      </div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-muted-foreground">{desc}</p>
      {actionLabel && onAction && (
        <Button className="mt-6" size="lg" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function ChatRoom({ userId }: { userId: string }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat");
  const tCommon = useTranslations("common");

  const { user } = useAuthStore();
  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const messages = useChatStore((s) => s.messages);
  const hasMoreOld = useChatStore((s) => s.hasMoreOld);
  const unreadCount = useChatStore((s) => s.unreadCount);
  const firstUnreadMessageId = useChatStore((s) => s.firstUnreadMessageId);
  const presence = useChatStore((s) => s.presence);
  const connectionStatus = useChatStore((s) => s.connectionStatus);
  const typingUser = useChatStore((s) => s.typingUser);
  const soundMuted = useChatStore((s) => s.soundMuted);
  const removedFromChat = useChatStore((s) => s.removedFromChat);

  const setMessages = useChatStore((s) => s.setMessages);
  const prependMessages = useChatStore((s) => s.prependMessages);
  const setHasMoreOld = useChatStore((s) => s.setHasMoreOld);
  const markMessageUnsent = useChatStore((s) => s.markMessageUnsent);
  const applyMessageEdit = useChatStore((s) => s.applyMessageEdit);
  const setUnreadCount = useChatStore((s) => s.setUnreadCount);
  const setFirstUnreadMessageId = useChatStore((s) => s.setFirstUnreadMessageId);
  const setOptimisticReaction = useChatStore((s) => s.setOptimisticReaction);
  const rollbackReaction = useChatStore((s) => s.rollbackReaction);
  const toggleSoundMuted = useChatStore((s) => s.toggleSoundMuted);

  const { sendMessage, emitTyping, refreshPresence } = useChatSocket();

  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState<number | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [loadingInitial, setLoadingInitial] = React.useState(true);
  const [showMembers, setShowMembers] = React.useState(false);
  const [images, setImages] = React.useState<File[]>([]);
  const [imagePreview, setImagePreview] = React.useState<string[]>([]);
  const [lightbox, setLightbox] = React.useState<string | null>(null);
  const [confirmUnsendId, setConfirmUnsendId] = React.useState<string | null>(null);
  const [unsending, setUnsending] = React.useState(false);
  const [replyTarget, setReplyTarget] = React.useState<ChatMessage | null>(null);
  const [editTarget, setEditTarget] = React.useState<ChatMessage | null>(null);

  const [isNearBottom, setIsNearBottom] = React.useState(true);
  const [activePickerMsgId, setActivePickerMsgId] = React.useState<string | null>(null);
  const [seenModalTarget, setSeenModalTarget] = React.useState<{
    id: string;
    canViewNotSeen: boolean;
  } | null>(null);
  const [reactionsModalMsgId, setReactionsModalMsgId] = React.useState<string | null>(
    null
  );

  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const unreadDividerRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const longPressTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const readDebounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMarkedReadIdRef = React.useRef<string | null>(null);
  const didInitialScrollRef = React.useRef(false);
  const lastTapRef = React.useRef<{ id: string; at: number } | null>(null);

  const onlinePresenceSet = React.useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of presence) {
      map.set(item.user._id, item.online);
    }
    return map;
  }, [presence]);

  const onlineStaffCount = React.useMemo(
    () => presence.filter((p) => p.online).length,
    [presence]
  );

  const activePickerMsg = React.useMemo(
    () => messages.find((m) => m._id === activePickerMsgId) ?? null,
    [messages, activePickerMsgId]
  );
  const closePicker = React.useCallback(() => setActivePickerMsgId(null), []);
  const pickerSenderId = activePickerMsg
    ? typeof activePickerMsg.sender === "object"
      ? activePickerMsg.sender?._id
      : activePickerMsg.sender
    : null;
  const pickerIsOwn = Boolean(
    userId && pickerSenderId && String(pickerSenderId) === String(userId)
  );
  const pickerIsUnsent = Boolean(
    activePickerMsg?.isUnsent || activePickerMsg?.isDeleted
  );

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior });
      setIsNearBottom(true);
    }, 50);
  }, []);

  const pageLimit = USE_MOCK ? 15 : 30;

  React.useEffect(() => {
    let cancelled = false;
    setLoadingInitial(true);
    didInitialScrollRef.current = false;

    getChatMessages(undefined, pageLimit)
      .then((res) => {
        if (cancelled) return;
        const list = res.data || [];
        setMessages(list);
        setHasMoreOld(list.length >= pageLimit);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingInitial(false);
      });

    if (isStaff) {
      refreshPresence();
    }

    return () => {
      cancelled = true;
    };
  }, [pageLimit, setMessages, setHasMoreOld, isStaff, refreshPresence]);

  // প্রথমবার খোলার পর unread divider বা নিচে auto-scroll
  React.useEffect(() => {
    if (loadingInitial || didInitialScrollRef.current || messages.length === 0) return;
    didInitialScrollRef.current = true;
    setTimeout(() => {
      if (firstUnreadMessageId && unreadDividerRef.current) {
        unreadDividerRef.current.scrollIntoView({ behavior: "auto", block: "center" });
        const el = containerRef.current;
        if (el) {
          setIsNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 120);
        }
      } else {
        messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
        setIsNearBottom(true);
      }
    }, 60);
  }, [loadingInitial, messages.length, firstUnreadMessageId]);

  // নতুন মেসেজ এলে নিচে স্ক্রল থাকলে সাথে সাথে নিচে নামবে
  const prevLenRef = React.useRef(messages.length);
  React.useEffect(() => {
    if (messages.length > prevLenRef.current && didInitialScrollRef.current) {
      const last = messages[messages.length - 1];
      const lastSenderId =
        typeof last?.sender === "object" ? last.sender?._id : last?.sender;
      const isOwnLatest = Boolean(lastSenderId && lastSenderId === userId);
      if (isNearBottom || isOwnLatest) {
        scrollToBottom("smooth");
      }
    }
    prevLenRef.current = messages.length;
  }, [messages, isNearBottom, userId, scrollToBottom]);

  // ৫০০ms debounce সহ Auto-read যখন ট্যাব visible ও ইউজার নিচে আছে
  const scheduleMarkRead = React.useCallback(() => {
    if (removedFromChat || messages.length === 0) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    if (!isNearBottom) return;

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage?._id) return;
    if (lastMarkedReadIdRef.current === lastMessage._id && useChatStore.getState().unreadCount === 0) {
      return;
    }

    if (readDebounceRef.current) clearTimeout(readDebounceRef.current);
    readDebounceRef.current = setTimeout(async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      try {
        await markChatRead(lastMessage._id);
        lastMarkedReadIdRef.current = lastMessage._id;
        setUnreadCount(0, false);
        setFirstUnreadMessageId(null);
      } catch {
        // ignore transient errors
      }
    }, 300);
  }, [
    removedFromChat,
    messages,
    isNearBottom,
    setUnreadCount,
    setFirstUnreadMessageId,
  ]);

  React.useEffect(() => {
    scheduleMarkRead();
  }, [scheduleMarkRead]);

  React.useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") {
        scheduleMarkRead();
      }
    };
    window.addEventListener("focus", onVis);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("focus", onVis);
      document.removeEventListener("visibilitychange", onVis);
      if (readDebounceRef.current) clearTimeout(readDebounceRef.current);
    };
  }, [scheduleMarkRead]);

  // Escape & outside-click closes reaction picker / lightbox
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightbox(null);
        setActivePickerMsgId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const resetComposer = () => {
    setInput("");
    setImages([]);
    setImagePreview([]);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    const text = input.trim();
    if (!text) return;
    setSending(true);
    try {
      await editChatMessage(editTarget._id, text);
      applyMessageEdit(editTarget._id, text, new Date().toISOString());
      setEditTarget(null);
      setInput("");
      toast.success(t("edit.successToast"));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t("edit.errorToast");
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async () => {
    if (editTarget) {
      await handleSaveEdit();
      return;
    }
    if (!input.trim() && images.length === 0) return;
    setSending(true);

    try {
      const uploadedImages: string[] = [];
      for (let i = 0; i < images.length; i++) {
        setUploadProgress(0);
        const res = await uploadChatImage(images[i], (pct) => {
          const overall = Math.round(((i + pct / 100) / images.length) * 100);
          setUploadProgress(overall);
        });
        if (res.data?.url) uploadedImages.push(res.data.url);
      }
      setUploadProgress(null);

      sendMessage({
        text: input.trim(),
        images: uploadedImages,
        replyTo: replyTarget?._id,
      });

      resetComposer();
      setReplyTarget(null);
      scrollToBottom("smooth");
    } catch {
      toast.error(t("room.sendErrorToast"));
      setUploadProgress(null);
    } finally {
      setSending(false);
    }
  };

  const startReply = (msg: ChatMessage) => {
    setEditTarget(null);
    setReplyTarget(msg);
    setActivePickerMsgId(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const startEdit = (msg: ChatMessage) => {
    setReplyTarget(null);
    setEditTarget(msg);
    setInput(msg.text || "");
    setActivePickerMsgId(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const cancelEdit = () => {
    setEditTarget(null);
    setInput("");
  };

  const scrollToMessage = (id: string) => {
    const el = document.querySelector<HTMLElement>(`[data-msg-anchor="${id}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImages((prev) => [...prev, ...files]);
    setImagePreview((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
    e.target.value = "";
  };

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setImagePreview((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUnsend = async (id: string) => {
    setUnsending(true);
    try {
      await unsendChatMessage(id);
      markMessageUnsent(id, userId, getFirstName(user?.name));
      setConfirmUnsendId(null);
      setActivePickerMsgId(null);
      toast.success(t("unsend.successToast"));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t("unsend.errorToast");
      toast.error(msg);
    } finally {
      setUnsending(false);
    }
  };

  const handleToggleReaction = async (messageId: string, type: ReactionType) => {
    const msg = useChatStore.getState().messages.find((m) => m._id === messageId);
    if (!msg || msg.isUnsent || msg.isDeleted) return;

    const removing = (msg.myReaction ?? null) === type;
    const snapshot = setOptimisticReaction(messageId, removing ? null : type);
    setActivePickerMsgId(null);

    try {
      if (removing) {
        await removeReaction(messageId);
      } else {
        await addOrUpdateReaction(messageId, type);
      }
    } catch (err: unknown) {
      if (snapshot) rollbackReaction(messageId, snapshot);
      const errMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t("reactions.failedToast");
      toast.error(errMsg);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMoreOld || messages.length === 0) return;
    const container = containerRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    setLoadingMore(true);
    try {
      const oldestId = messages[0]._id;
      const res = await getChatMessages(oldestId, pageLimit);
      const older = res.data || [];
      if (older.length === 0) {
        setHasMoreOld(false);
      } else {
        prependMessages(older);
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevScrollHeight;
          }
        });
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const onScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setIsNearBottom(nearBottom);
    if (el.scrollTop <= 10) {
      loadMore();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startLongPress = (id: string) => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      setActivePickerMsgId(id);
    }, 450);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleBubbleTap = (id: string) => {
    const now = Date.now();
    if (lastTapRef.current && lastTapRef.current.id === id && now - lastTapRef.current.at < 300) {
      lastTapRef.current = null;
      handleToggleReaction(id, "like");
      return;
    }
    lastTapRef.current = { id, at: now };
  };

  if (removedFromChat) {
    return (
      <StatusView
        icon={<X className="h-12 w-12" />}
        color="#E11D1D"
        title={t("states.removedTitle")}
        desc={t("states.removedDesc")}
      />
    );
  }

  return (
    <div className="md:container md:mx-auto md:max-w-6xl md:px-4 md:py-4">
      <div className="chat-shell flex overflow-hidden bg-card md:rounded-2xl md:border md:border-border md:shadow-sm">
        {/* Members presence sidebar — চ্যাটে যুক্ত সব সদস্য অ্যাক্টিভ তালিকা দেখতে পাবে */}
        <aside
          className="hidden w-72 shrink-0 flex-col border-r border-border bg-background/50 lg:flex"
          aria-label={t("presence.membersAria")}
        >
          <PresencePanel presence={presence} />
        </aside>

        {/* Chat main */}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="min-w-0">
              <h2 className="truncate font-bold text-foreground">
                {t("room.groupChatTitle")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("room.onlineCount", {
                  count: formatNumber(onlineStaffCount, locale),
                })}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={toggleSoundMuted}
                title={
                  soundMuted
                    ? t("connection.unmuteSound")
                    : t("connection.muteSound")
                }
                aria-label={
                  soundMuted
                    ? t("connection.unmuteSound")
                    : t("connection.muteSound")
                }
              >
                {soundMuted ? (
                  <VolumeX className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <Volume2 className="h-5 w-5 text-primary" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 lg:hidden"
                onClick={() => setShowMembers(true)}
                aria-label={t("presence.membersAria")}
              >
                <Users className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Connection status banner */}
          {connectionStatus !== "connected" && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200"
            >
              {connectionStatus === "offline" ? (
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              )}
              <span>
                {connectionStatus === "offline"
                  ? t("connection.offline")
                  : t("connection.reconnecting")}
              </span>
            </div>
          )}

          {/* Messages */}
          <div
            ref={containerRef}
            onScroll={onScroll}
            onClick={(e) => {
              if (e.target === e.currentTarget) setActivePickerMsgId(null);
            }}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-muted/30 p-4"
          >
            {loadingMore && (
              <div className="flex justify-center py-2">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}
            {!hasMoreOld && messages.length > 0 && (
              <p className="text-center text-xs text-muted-foreground">
                {t("room.allLoaded")}
              </p>
            )}

            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const sender = (
                  typeof msg.sender === "object"
                    ? msg.sender
                    : { _id: msg.sender, name: msg.unsentFirstName || tCommon("member") }
                ) as User;
                const isDeletedSender = sender.name === "Deleted Member";
                const isOwn = Boolean(
                  userId && String(sender._id) === String(userId)
                );
                const isUnsent = Boolean(msg.isUnsent || msg.isDeleted);
                const canUnsend = isOwn && !isUnsent;
                const displayFirstName =
                  msg.unsentFirstName || getFirstName(sender.name, tCommon("member"));
                const isSenderOnline =
                  !isDeletedSender && Boolean(onlinePresenceSet.get(sender._id));
                const showUnreadDivider = firstUnreadMessageId === msg._id;
                const isPickerOpen = activePickerMsgId === msg._id;
                const replyPreview = msg.replyTo || null;
                const replyName = replyPreview
                  ? replyPreview.senderId &&
                    String(replyPreview.senderId) === String(userId)
                    ? t("reply.you")
                    : replyPreview.senderName || tCommon("member")
                  : "";
                const replyText = replyPreview?.isUnsent
                  ? t("reply.messageUnavailable")
                  : replyPreview?.text ||
                    (replyPreview?.hasImages ? t("reply.photo") : "");

                // অ্যাডমিন কর্তৃক সদস্য যোগ/সরানোর সিস্টেম নোটিফিকেশন (Messenger-স্টাইল)
                if (msg.isSystem) {
                  const actorName = sender.name || tCommon("member");
                  const targetName =
                    msg.systemTarget && typeof msg.systemTarget === "object"
                      ? msg.systemTarget.name || tCommon("member")
                      : tCommon("member");
                  return (
                    <div key={msg._id} className="flex justify-center py-0.5">
                      <p className="rounded-full bg-muted px-3 py-1 text-center text-[11px] font-medium text-muted-foreground">
                        {msg.systemAction === "member_removed"
                          ? t("system.removed", { actor: actorName, target: targetName })
                          : t("system.added", { actor: actorName, target: targetName })}
                      </p>
                    </div>
                  );
                }

                return (
                  <React.Fragment key={msg._id}>
                    {showUnreadDivider && (
                      <div
                        ref={unreadDividerRef}
                        className="my-2 flex items-center gap-3"
                      >
                        <span className="h-px flex-1 bg-[#E11D1D]" />
                        <span className="rounded-full bg-[#E11D1D] px-3 py-0.5 text-[11px] font-bold text-white shadow-xs">
                          {t("unread.newMessagesDivider")}
                        </span>
                        <span className="h-px flex-1 bg-[#E11D1D]" />
                      </div>
                    )}

                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{
                        opacity: 0,
                        scale: 0.96,
                        transition: { duration: 0.2 },
                      }}
                      className={cn(
                        "group/msg flex items-end gap-2.5",
                        isOwn ? "flex-row-reverse" : ""
                      )}
                    >
                      {/* Avatar (স্টাফদের জন্য সবুজ অনলাইন ডট) */}
                      <div className="relative mb-1 shrink-0">
                        <Avatar
                          src={isDeletedSender ? undefined : sender.avatar}
                          alt={sender.name}
                          fallback={isDeletedSender ? "D" : sender.name.charAt(0)}
                          className="h-8 w-8"
                        />
                        {isSenderOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />
                        )}
                      </div>

                      {/* Bubble column + chip + seen row */}
                      <div
                        data-msg-anchor={msg._id}
                        className={cn(
                          "relative flex max-w-[82%] flex-col sm:max-w-[70%]",
                          isOwn ? "items-end" : "items-start"
                        )}
                      >
                        <div
                          className={cn(
                            "flex items-center gap-1.5",
                            isOwn ? "flex-row-reverse" : "flex-row"
                          )}
                        >
                          <div
                            onClick={
                              !isUnsent ? () => handleBubbleTap(msg._id) : undefined
                            }
                            onTouchStart={
                              !isUnsent ? () => startLongPress(msg._id) : undefined
                            }
                            onTouchEnd={!isUnsent ? cancelLongPress : undefined}
                            onTouchMove={!isUnsent ? cancelLongPress : undefined}
                            onTouchCancel={!isUnsent ? cancelLongPress : undefined}
                            onContextMenu={
                              !isUnsent
                                ? (e) => {
                                    const selected = window.getSelection()?.toString();
                                    if (selected) return;
                                    e.preventDefault();
                                    setActivePickerMsgId(msg._id);
                                  }
                                : undefined
                            }
                            className={cn(
                              "relative select-text rounded-2xl px-4 py-2.5 shadow-sm transition-colors duration-200",
                              isUnsent
                                ? "border border-border bg-muted/70 text-muted-foreground"
                                : isOwn
                                ? "rounded-tr-sm bg-primary text-primary-foreground"
                                : "rounded-tl-sm bg-card text-foreground"
                            )}
                          >
                            {!isOwn && !isUnsent && (
                              <p
                                className={cn(
                                  "mb-1 text-xs font-semibold",
                                  isDeletedSender
                                    ? "italic text-muted-foreground"
                                    : "text-primary dark:text-blue-300"
                                )}
                              >
                                {sender.name}
                              </p>
                            )}
                            <motion.div
                              key={isUnsent ? "unsent" : "active"}
                              initial={{ opacity: 0.4 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.2 }}
                            >
                              {isUnsent ? (
                                <p className="text-xs italic text-muted-foreground">
                                  {isOwn
                                    ? t("unsend.youUnsent")
                                    : t("unsend.otherUnsent", {
                                        name: displayFirstName,
                                      })}
                                </p>
                              ) : (
                                <>
                                  {replyPreview && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        scrollToMessage(replyPreview._id);
                                      }}
                                      className={cn(
                                        "mb-1.5 flex w-full max-w-full flex-col gap-0.5 overflow-hidden rounded-md border-l-2 px-2 py-1 text-left",
                                        isOwn
                                          ? "border-white/70 bg-white/15"
                                          : "border-primary bg-primary/5"
                                      )}
                                    >
                                      <span
                                        className={cn(
                                          "truncate text-[11px] font-semibold",
                                          isOwn
                                            ? "text-primary-foreground"
                                            : "text-primary dark:text-blue-300"
                                        )}
                                      >
                                        {replyName}
                                      </span>
                                      <span
                                        className={cn(
                                          "truncate text-xs",
                                          isOwn
                                            ? "text-primary-foreground/80"
                                            : "text-muted-foreground"
                                        )}
                                      >
                                        {replyText || t("reply.photo")}
                                      </span>
                                    </button>
                                  )}
                                  {msg.text && (
                                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                      {msg.text}
                                    </p>
                                  )}
                                  {msg.images && msg.images.length > 0 && (
                                    <div
                                      className={cn(
                                        "mt-2 grid gap-2",
                                        msg.images.length > 1
                                          ? "grid-cols-2"
                                          : "grid-cols-1"
                                      )}
                                    >
                                      {msg.images.map((img, i) => (
                                        <button
                                          key={i}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLightbox(img);
                                          }}
                                          className="overflow-hidden rounded-lg"
                                          aria-label={t("room.viewLargeAria")}
                                        >
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          <img
                                            src={img}
                                            alt={t("room.chatImageAlt")}
                                            className="max-h-48 w-full object-cover"
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </>
                              )}
                            </motion.div>

                            <div
                              className={cn(
                                "mt-1 flex items-center gap-2",
                                isOwn ? "justify-end" : ""
                              )}
                            >
                              <span className="text-[10px] opacity-75">
                                {formatTime(msg.createdAt, locale)}
                              </span>
                              {msg.isEdited && !isUnsent && (
                                <span className="text-[10px] italic opacity-75">
                                  {t("edit.edited")}
                                </span>
                              )}
                              {canUnsend && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmUnsendId(msg._id);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium opacity-0 transition-opacity hover:bg-white/15 focus-visible:opacity-100 group-hover/msg:opacity-100"
                                  title={t("unsend.button")}
                                  aria-label={t("unsend.aria")}
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>{t("unsend.button")}</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Desktop hover reaction trigger */}
                          {!isUnsent && (
                            <button
                              type="button"
                              onClick={() =>
                                setActivePickerMsgId(isPickerOpen ? null : msg._id)
                              }
                              aria-label={t("reactions.reactAria")}
                              className={cn(
                                "hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 sm:inline-flex",
                                isPickerOpen
                                  ? "opacity-100 bg-muted"
                                  : "opacity-0 group-hover/msg:opacity-100"
                              )}
                            >
                              <SmilePlus className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {/* Overlapping Reaction Chip */}
                        {!isUnsent && (msg.totalReactions || 0) > 0 && (
                          <ReactionChip
                            summary={msg.reactionSummary}
                            totalReactions={msg.totalReactions}
                            myReaction={msg.myReaction}
                            isOwn={isOwn}
                            onClick={() => setReactionsModalMsgId(msg._id)}
                          />
                        )}

                        {/* Messenger-style Seen by row */}
                        <SeenRow
                          isOwn={isOwn}
                          isUnsent={isUnsent}
                          seenCount={msg.seenCount}
                          seenBy={msg.seenBy}
                          onClick={() =>
                            setSeenModalTarget({
                              id: msg._id,
                              canViewNotSeen: isOwn || isStaff,
                            })
                          }
                        />
                      </div>
                    </motion.div>
                  </React.Fragment>
                );
              })}
            </AnimatePresence>

            {typingUser && (
              <div className="flex items-center gap-3">
                <Avatar fallback="..." className="h-8 w-8" />
                <div className="rounded-2xl rounded-tl-sm bg-card px-4 py-2.5 text-xs text-muted-foreground shadow-sm">
                  <span>{t("room.typing", { name: typingUser })}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Floating "↓ N new messages" button when scrolled up */}
          <AnimatePresence>
            {!isNearBottom && unreadCount > 0 && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                onClick={() => scrollToBottom("smooth")}
                className="absolute bottom-20 right-5 z-20 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#E11D1D] px-3.5 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D1D]"
              >
                <ArrowDown className="h-4 w-4" />
                <span>
                  {t("unread.newMessagesFloating", {
                    count: formatNumber(unreadCount, locale),
                  })}
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Upload progress bar */}
          {uploadProgress !== null && (
            <div className="border-t border-border bg-muted/40 px-4 py-2">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>{t("room.uploadingImages")}</span>
                <span>{formatNumber(uploadProgress, locale)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Image previews */}
          {imagePreview.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-border p-3">
              {imagePreview.map((img, i) => (
                <div key={i} className="relative h-16 w-16 overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute right-0 top-0 rounded-bl-lg bg-accent p-0.5 text-white"
                    aria-label={t("room.removeImageAria")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Reply preview bar (Facebook Messenger-স্টাইল) */}
          {replyTarget && !editTarget && (
            <div className="flex items-center gap-2 border-t border-border bg-muted/40 px-3 py-2">
              <Reply className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1 border-l-2 border-primary pl-2">
                <p className="truncate text-xs font-semibold text-primary dark:text-blue-300">
                  {t("reply.replyingTo", {
                    name:
                      (typeof replyTarget.sender === "object"
                        ? replyTarget.sender.name
                        : "") ||
                      replyTarget.unsentFirstName ||
                      tCommon("member"),
                  })}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {replyTarget.isUnsent
                    ? t("reply.messageUnavailable")
                    : replyTarget.text ||
                      ((replyTarget.images?.length ?? 0) > 0
                        ? t("reply.photo")
                        : "")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("reply.cancel")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Edit preview bar */}
          {editTarget && (
            <div className="flex items-center gap-2 border-t border-border bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
              <Pencil className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-300">
                {t("edit.editing")}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {editTarget.text}
              </span>
              <button
                type="button"
                onClick={cancelEdit}
                className="ml-auto shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={t("edit.cancel")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Input */}
          <div className="flex items-center gap-2 border-t border-border p-3">
            {!editTarget && (
              <label
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-primary"
                aria-label={t("room.attachImageAria")}
              >
                <ImageIcon className="h-5 w-5" />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageSelect}
                />
              </label>
            )}
            <Input
              ref={inputRef}
              placeholder={
                editTarget ? t("edit.placeholder") : t("room.inputPlaceholder")
              }
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                emitTyping();
              }}
              onKeyDown={handleKeyDown}
              className="flex-1"
              aria-label={t("room.inputAria")}
            />
            <Button
              onClick={handleSend}
              disabled={
                sending ||
                (editTarget
                  ? !input.trim()
                  : !input.trim() && images.length === 0)
              }
              size="icon"
              className="h-10 w-10"
              aria-label={editTarget ? t("edit.saveAria") : t("room.sendAria")}
            >
              {sending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : editTarget ? (
                <Check className="h-5 w-5" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Members presence drawer (mobile) */}
      <Sheet open={showMembers} onOpenChange={setShowMembers} side="right">
        <SheetContent className="flex flex-col p-0">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <SheetHeader className="p-0">
              <SheetTitle className="flex items-center gap-2 text-base">
                <Users className="h-5 w-5 text-primary" />
                {t("presence.membersDrawerTitle", {
                  count: formatNumber(presence.length, locale),
                })}
              </SheetTitle>
            </SheetHeader>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" aria-label={tCommon("close")}>
                <X className="h-5 w-5" />
              </Button>
            </SheetClose>
          </div>
          <div className="min-h-0 flex-1">
            <PresencePanel presence={presence} hideHeader />
          </div>
        </SheetContent>
      </Sheet>

      {/* Seen Detail Modal */}
      <SeenDetailModal
        messageId={seenModalTarget?.id || null}
        canViewNotSeen={Boolean(seenModalTarget?.canViewNotSeen)}
        onClose={() => setSeenModalTarget(null)}
      />

      {/* Reactions Detail Modal */}
      <ReactionsDetailModal
        messageId={reactionsModalMsgId}
        currentUserId={userId}
        onClose={() => setReactionsModalMsgId(null)}
        onRemoveOwnReaction={(id) => handleToggleReaction(id, useChatStore.getState().messages.find((m) => m._id === id)?.myReaction || "like")}
      />

      {/* Confirm Unsend Dialog */}
      <Dialog
        open={!!confirmUnsendId}
        onOpenChange={(open) => {
          if (!open) setConfirmUnsendId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("unsend.dialogTitle")}</DialogTitle>
            <DialogDescription>{t("unsend.dialogDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={unsending}>
                {tCommon("cancel")}
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={unsending}
              onClick={() => confirmUnsendId && handleUnsend(confirmUnsendId)}
            >
              <Trash2 className="h-4 w-4" />
              {unsending ? t("unsend.unsending") : t("unsend.confirmBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={t("room.imagePreviewLabel")}
        >
          <button
            type="button"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            onClick={() => setLightbox(null)}
            aria-label={tCommon("close")}
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox}
            alt={t("room.chatImageAlt")}
            className="max-h-[90vh] max-w-full object-contain"
          />
        </div>
      )}

      {/* Reaction picker popover — মেসেজ এরিয়ার ক্লিপিং এড়াতে body-তে portal */}
      {activePickerMsg && !pickerIsUnsent && (
        <ReactionPickerPortal
          messageId={activePickerMsg._id}
          alignRight={pickerIsOwn}
          onOutside={closePicker}
        >
          <ReactionPickerPopover
            myReaction={activePickerMsg.myReaction}
            onSelect={(type) => handleToggleReaction(activePickerMsg._id, type)}
            onReplyClick={() => startReply(activePickerMsg)}
            canEdit={Boolean(pickerIsOwn && !pickerIsUnsent && activePickerMsg.text)}
            onEditClick={() => startEdit(activePickerMsg)}
            canUnsend={pickerIsOwn}
            onUnsendClick={() => {
              setActivePickerMsgId(null);
              setConfirmUnsendId(activePickerMsg._id);
            }}
            alignRight={pickerIsOwn}
          />
        </ReactionPickerPortal>
      )}
    </div>
  );
}
