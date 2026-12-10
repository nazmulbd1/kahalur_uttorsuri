"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Check, Eye, Loader2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getMessageSeen } from "@/lib/api/chat";
import { useChatStore } from "@/lib/store/chat";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";
import type { MessageSeenDetail, SeenUserBrief } from "@/types";

interface SeenRowProps {
  isOwn: boolean;
  isUnsent: boolean;
  seenCount?: number;
  seenBy?: SeenUserBrief[];
  onClick: () => void;
}

export function SeenRow({
  isOwn,
  isUnsent,
  seenCount = 0,
  seenBy = [],
  onClick,
}: SeenRowProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat.seen");

  if (isUnsent) return null;

  if (seenCount <= 0) {
    if (!isOwn) return null;
    return (
      <div className="mt-1 flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
        <Check className="h-3 w-3" />
        <span>{t("sent")}</span>
      </div>
    );
  }

  const visibleAvatars = seenBy.slice(0, 3);
  const extraCount = Math.max(0, seenCount - visibleAvatars.length);
  const previewNames = visibleAvatars
    .slice(0, 2)
    .map((u) => u.name.trim().split(/\s+/)[0] || u.name)
    .join(", ");
  const remainingForNames = Math.max(0, seenCount - Math.min(2, visibleAvatars.length));
  const namesSummary =
    remainingForNames > 0
      ? `${previewNames} ${t("moreCount", { count: formatNumber(remainingForNames, locale) })}`
      : previewNames;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t("openDetailsAria")}
      className={cn(
        "mt-1 inline-flex min-h-[24px] max-w-full items-center gap-1.5 rounded-full px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        isOwn ? "self-end" : "self-start"
      )}
    >
      <span className="flex shrink-0 items-center -space-x-1">
        <AnimatePresence initial={false}>
          {visibleAvatars.map((u) => (
            <motion.span
              key={u._id}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.18 }}
              className="inline-block rounded-full ring-1 ring-background"
            >
              <Avatar
                src={u.avatar}
                alt={u.name}
                fallback={u.name.charAt(0)}
                className="h-4 w-4 text-[9px]"
              />
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
      {previewNames && (
        <span className="truncate font-medium">
          {t("seenByNames", { names: namesSummary })}
        </span>
      )}
      {!previewNames && extraCount > 0 && (
        <span className="font-semibold">
          {t("moreCount", { count: formatNumber(extraCount, locale) })}
        </span>
      )}
    </button>
  );
}

interface SeenDetailModalProps {
  messageId: string | null;
  canViewNotSeen: boolean;
  onClose: () => void;
}

export function SeenDetailModal({
  messageId,
  canViewNotSeen,
  onClose,
}: SeenDetailModalProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat.seen");

  const [detail, setDetail] = React.useState<MessageSeenDetail | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [tab, setTab] = React.useState<"seen" | "notSeen">("seen");
  const liveSeenCount = useChatStore((s) =>
    messageId ? s.messages.find((m) => m._id === messageId)?.seenCount ?? 0 : 0
  );

  React.useEffect(() => {
    if (!messageId) {
      setDetail(null);
      setTab("seen");
      return;
    }
    let cancelled = false;
    setLoading(true);
    getMessageSeen(messageId)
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

  // মডাল খোলা থাকা অবস্থায় নতুন কেউ দেখলে সাথে সাথে আপডেট
  React.useEffect(() => {
    if (!messageId) return;
    let cancelled = false;
    getMessageSeen(messageId)
      .then((res) => {
        if (!cancelled && res.data) {
          setDetail(res.data);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [messageId, liveSeenCount]);

  const seenList = detail?.seenBy || [];
  const notSeenList = detail?.notSeen || [];

  return (
    <Dialog open={!!messageId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" />
            {t("modalTitle")}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            {/* Tabs: Not seen yet শুধু sender/admin/moderator দেখবে */}
            <div className="flex gap-2 border-b border-border pb-2.5">
              <button
                type="button"
                onClick={() => setTab("seen")}
                className={cn(
                  "min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors",
                  tab === "seen"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground hover:bg-muted/80"
                )}
              >
                {t("tabSeenBy", { count: formatNumber(seenList.length, locale) })}
              </button>
              {canViewNotSeen && (
                <button
                  type="button"
                  onClick={() => setTab("notSeen")}
                  className={cn(
                    "min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors",
                    tab === "notSeen"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground hover:bg-muted/80"
                  )}
                >
                  {t("tabNotSeenYet", {
                    count: formatNumber(notSeenList.length, locale),
                  })}
                </button>
              )}
            </div>

            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {tab === "seen" ? (
                seenList.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    {t("emptySeen")}
                  </p>
                ) : (
                  seenList.map((item) => (
                    <div
                      key={item.user._id}
                      className="flex items-center gap-3 rounded-xl px-2.5 py-2"
                    >
                      <Avatar
                        src={item.user.avatar}
                        alt={item.user.name}
                        fallback={item.user.name.charAt(0)}
                        className="h-9 w-9 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.user.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(item.seenAt, locale)}
                        </p>
                      </div>
                    </div>
                  ))
                )
              ) : notSeenList.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t("emptyNotSeen")}
                </p>
              ) : (
                notSeenList.map((item) => (
                  <div
                    key={item.user._id}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2"
                  >
                    <Avatar
                      src={item.user.avatar}
                      alt={item.user.name}
                      fallback={item.user.name.charAt(0)}
                      className="h-9 w-9 shrink-0 opacity-80"
                    />
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.user.name}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
