"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Pencil, Reply, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMessageReactions } from "@/lib/api/chat";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";
import type { MessageReactionDetail, ReactionType } from "@/types";

export const REACTION_ITEMS: {
  type: ReactionType;
  emoji: string;
}[] = [
  { type: "like", emoji: "👍" },
  { type: "care", emoji: "🥰" },
  { type: "love", emoji: "❤️" },
  { type: "haha", emoji: "😆" },
  { type: "sad", emoji: "😢" },
  { type: "angry", emoji: "😡" },
];

export const REACTION_EMOJI_MAP: Record<ReactionType, string> = {
  like: "👍",
  care: "🥰",
  love: "❤️",
  haha: "😆",
  sad: "😢",
  angry: "😡",
};

interface ReactionPickerPopoverProps {
  myReaction?: ReactionType | null;
  onSelect: (type: ReactionType) => void;
  canUnsend?: boolean;
  onUnsendClick?: () => void;
  canEdit?: boolean;
  onEditClick?: () => void;
  onReplyClick?: () => void;
  alignRight?: boolean;
}

export function ReactionPickerPopover({
  myReaction,
  onSelect,
  canUnsend,
  onUnsendClick,
  canEdit,
  onEditClick,
  onReplyClick,
  alignRight,
}: ReactionPickerPopoverProps) {
  const t = useTranslations("chat.reactions");
  const tUnsend = useTranslations("chat.unsend");
  const tReply = useTranslations("chat.reply");
  const tEdit = useTranslations("chat.edit");

  const hasActions = Boolean(onReplyClick || (canEdit && onEditClick) || (canUnsend && onUnsendClick));

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 4 }}
      transition={{ duration: 0.14 }}
      role="toolbar"
      aria-label={t("pickerAria")}
      className={cn(
        "z-30 flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 rounded-full border border-border bg-card px-1 py-0.5 shadow-lg dark:border-slate-700 dark:bg-slate-900 sm:px-1.5 sm:py-1",
        alignRight ? "origin-bottom-right" : "origin-bottom-left"
      )}
    >
      {REACTION_ITEMS.map((item, idx) => {
        const active = myReaction === item.type;
        const label = t(`types.${item.type}`);
        return (
          <motion.button
            key={item.type}
            type="button"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.025, type: "spring", stiffness: 480, damping: 22 }}
            onClick={() => onSelect(item.type)}
            title={label}
            aria-label={label}
            aria-pressed={active}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full text-base transition-transform duration-150 hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:w-10 sm:text-xl",
              active
                ? "bg-primary/15 ring-1 ring-primary dark:bg-primary/30"
                : "hover:bg-muted dark:hover:bg-slate-800"
            )}
          >
            <span>{item.emoji}</span>
          </motion.button>
        );
      })}
      {hasActions && <span className="mx-0.5 h-5 w-px bg-border sm:h-6" />}
      {onReplyClick && (
        <button
          type="button"
          onClick={onReplyClick}
          title={tReply("button")}
          aria-label={tReply("aria")}
          className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:px-2.5 dark:hover:bg-slate-800"
        >
          <Reply className="h-4 w-4" />
          <span className="hidden sm:inline">{tReply("button")}</span>
        </button>
      )}
      {canEdit && onEditClick && (
        <button
          type="button"
          onClick={onEditClick}
          title={tEdit("button")}
          aria-label={tEdit("aria")}
          className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:px-2.5 dark:hover:bg-slate-800"
        >
          <Pencil className="h-4 w-4" />
          <span className="hidden sm:inline">{tEdit("button")}</span>
        </button>
      )}
      {canUnsend && onUnsendClick && (
        <button
          type="button"
          onClick={onUnsendClick}
          title={tUnsend("button")}
          aria-label={tUnsend("aria")}
          className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive sm:h-10 sm:px-2.5"
        >
          <Trash2 className="h-4 w-4" />
          <span className="hidden sm:inline">{tUnsend("button")}</span>
        </button>
      )}
    </motion.div>
  );
}

interface ReactionChipProps {
  summary?: Partial<Record<ReactionType, number>>;
  totalReactions?: number;
  myReaction?: ReactionType | null;
  isOwn?: boolean;
  onClick: () => void;
}

export function ReactionChip({
  summary,
  totalReactions = 0,
  myReaction,
  isOwn,
  onClick,
}: ReactionChipProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat.reactions");

  if (!totalReactions || totalReactions <= 0) return null;

  const topEmojis = REACTION_ITEMS.filter((item) => (summary?.[item.type] || 0) > 0)
    .sort((a, b) => (summary?.[b.type] || 0) - (summary?.[a.type] || 0))
    .slice(0, 3);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${t("modalTitle")} (${formatNumber(totalReactions, locale)})`}
      className={cn(
        "relative z-10 -mt-2 inline-flex min-h-[28px] items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        isOwn ? "mr-1 self-end" : "ml-1 self-start",
        myReaction
          ? "border-primary/50 bg-blue-50 text-primary dark:border-blue-400/50 dark:bg-blue-950/80 dark:text-blue-200"
          : "border-border bg-card text-foreground dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      )}
    >
      <span className="flex items-center -space-x-0.5 text-sm leading-none">
        {topEmojis.map((item) => (
          <span key={item.type}>{item.emoji}</span>
        ))}
      </span>
      <span className="text-[11px] font-bold">
        {formatNumber(totalReactions, locale)}
      </span>
    </button>
  );
}

interface ReactionsDetailModalProps {
  messageId: string | null;
  currentUserId: string;
  onClose: () => void;
  onRemoveOwnReaction: (messageId: string) => void;
}

export function ReactionsDetailModal({
  messageId,
  currentUserId,
  onClose,
  onRemoveOwnReaction,
}: ReactionsDetailModalProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat.reactions");

  const [detail, setDetail] = React.useState<MessageReactionDetail | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"all" | ReactionType>("all");

  React.useEffect(() => {
    if (!messageId) {
      setDetail(null);
      setActiveTab("all");
      return;
    }
    let cancelled = false;
    setLoading(true);
    getMessageReactions(messageId)
      .then((res) => {
        if (!cancelled && res.data) {
          setDetail(res.data);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [messageId]);

  const reactions = detail?.reactions || [];
  const filtered =
    activeTab === "all"
      ? reactions
      : reactions.filter((r) => r.type === activeTab);

  return (
    <Dialog open={!!messageId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("modalTitle")}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={cn(
                  "min-h-[36px] rounded-full px-3 text-xs font-semibold transition-colors",
                  activeTab === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground hover:bg-muted/80"
                )}
              >
                {t("allTab", { count: formatNumber(detail?.totalReactions ?? 0, locale) })}
              </button>
              {REACTION_ITEMS.filter((item) => (detail?.counts?.[item.type] || 0) > 0).map(
                (item) => {
                  const cnt = detail?.counts?.[item.type] || 0;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setActiveTab(item.type)}
                      className={cn(
                        "inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors",
                        activeTab === item.type
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground hover:bg-muted/80"
                      )}
                    >
                      <span>{item.emoji}</span>
                      <span>{formatNumber(cnt, locale)}</span>
                    </button>
                  );
                }
              )}
            </div>

            {/* User List */}
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t("emptyList")}
                </p>
              ) : (
                filtered.map((entry, idx) => {
                  const u = entry.user;
                  const isSelf = Boolean(currentUserId && String(u._id) === String(currentUserId));
                  return (
                    <button
                      key={`${u._id}-${idx}`}
                      type="button"
                      disabled={!isSelf}
                      onClick={() => {
                        if (isSelf && messageId) {
                          onRemoveOwnReaction(messageId);
                          onClose();
                        }
                      }}
                      className={cn(
                        "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                        isSelf
                          ? "cursor-pointer hover:bg-muted"
                          : "cursor-default"
                      )}
                    >
                      <Avatar
                        src={u.avatar}
                        alt={u.name}
                        fallback={u.name.charAt(0)}
                        className="h-9 w-9 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {u.name}
                        </p>
                        {isSelf && (
                          <p className="text-[11px] font-medium text-primary dark:text-blue-400">
                            {t("clickToRemove")}
                          </p>
                        )}
                      </div>
                      <span className="text-lg" aria-label={t(`types.${entry.type}`)}>
                        {REACTION_EMOJI_MAP[entry.type]}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
