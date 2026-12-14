"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Search,
  Mail,
  MailOpen,
  Trash2,
  CheckCheck,
  Reply,
  Phone,
} from "lucide-react";
import {
  getContactMessages,
  markContactMessageRead,
  markAllContactMessagesRead,
  deleteContactMessage,
} from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, timeAgo, toEnDigits } from "@/lib/utils/format";
import type { ContactMessage } from "@/types";
import type { Locale } from "@/i18n/config";

type StatusFilter = "all" | "unread" | "read";

export default function MessagesPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.messages");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [status, setStatus] = React.useState<StatusFilter>("all");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<ContactMessage | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-contact-messages", status, search],
    queryFn: () => getContactMessages(status, search, 1, 50),
  });

  const messages = data?.data?.items ?? [];
  const unreadCount = data?.data?.meta?.unread ?? 0;
  const total = data?.data?.meta?.total ?? messages.length;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
  };

  const readMut = useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      markContactMessageRead(id, isRead),
    onSuccess: (_res, vars) => {
      invalidate();
      toast.success(vars.isRead ? t("markedReadToast") : t("markedUnreadToast"));
    },
  });

  const allReadMut = useMutation({
    mutationFn: markAllContactMessagesRead,
    onSuccess: () => {
      invalidate();
      toast.success(t("allReadToast"));
    },
  });

  const deleteMut = useMutation({
    mutationFn: deleteContactMessage,
    onSuccess: () => {
      invalidate();
      setConfirmOpen(false);
      setDetailOpen(false);
      setSelected(null);
      toast.success(t("deletedToast"));
    },
  });

  // মেসেজ খুললে সাথে সাথে read হিসেবে চিহ্নিত করা হয়
  const openMessage = (msg: ContactMessage) => {
    setSelected({ ...msg, isRead: true });
    setDetailOpen(true);
    if (!msg.isRead) {
      markContactMessageRead(msg._id, true)
        .then(invalidate)
        .catch(() => {});
    }
  };

  const toggleRead = () => {
    if (!selected) return;
    const nextRead = !selected.isRead;
    setSelected({ ...selected, isRead: nextRead });
    readMut.mutate({ id: selected._id, isRead: nextRead });
  };

  return (
    <div className="space-y-6">
      {/* ফিল্টার ও অ্যাকশন */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label className="mb-1.5 block text-xs text-muted-foreground">
            {t("searchLabel")}
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="w-full sm:w-44">
          <Label className="mb-1.5 block text-xs text-muted-foreground">
            {t("filterLabel")}
          </Label>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
          >
            <option value="all">{t("filterAll")}</option>
            <option value="unread">{t("filterUnread")}</option>
            <option value="read">{t("filterRead")}</option>
          </Select>
        </div>
        <Button
          variant="outline"
          className="h-10"
          disabled={unreadCount === 0 || allReadMut.isPending}
          onClick={() => allReadMut.mutate()}
        >
          <CheckCheck className="h-4 w-4" />
          {t("markAllRead")}
        </Button>
      </div>

      {/* সামারি */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 font-medium">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={total} mode="solid" />
        </div>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 font-medium">
          <MailOpen className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">{t("unreadLabel")}</span>
          <CountBadge count={unreadCount} alertWhenPositive mode="solid" />
        </div>
      </div>

      {/* ইনবক্স লিস্ট */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isLoading ? (
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-64" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            {t("empty")}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {messages.map((msg) => (
              <li key={msg._id}>
                <button
                  type="button"
                  onClick={() => openMessage(msg)}
                  className={cn(
                    "flex w-full items-start gap-4 p-4 text-left transition-colors hover:bg-muted/60",
                    !msg.isRead && "bg-primary/[0.04]"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                      msg.isRead
                        ? "bg-muted text-muted-foreground"
                        : "bg-primary/10 text-primary"
                    )}
                  >
                    {msg.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "truncate text-sm",
                          msg.isRead
                            ? "font-medium text-foreground/80"
                            : "font-bold text-foreground"
                        )}
                      >
                        {msg.name}
                      </span>
                      {!msg.isRead && (
                        <Badge variant="accent" className="shrink-0 text-[10px]">
                          {t("unread")}
                        </Badge>
                      )}
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                        {timeAgo(msg.createdAt, locale)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block truncate text-sm",
                        msg.isRead ? "text-foreground/70" : "text-foreground"
                      )}
                    >
                      {msg.subject}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {msg.message}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* বিস্তারিত (detail) */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("detailTitle")}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("detailTitle")}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                  {selected.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold">{selected.name}</h3>
                    {selected.isRead ? (
                      <Badge variant="muted" className="text-[10px]">
                        {t("read")}
                      </Badge>
                    ) : (
                      <Badge variant="accent" className="text-[10px]">
                        {t("unread")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("receivedAt")}: {formatDateTime(selected.createdAt, locale)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <DetailField
                  icon={<Mail className="h-3.5 w-3.5" />}
                  label={t("email")}
                  value={selected.email}
                />
                <DetailField
                  icon={<Phone className="h-3.5 w-3.5" />}
                  label={t("phone")}
                  value={selected.phone ? toEnDigits(selected.phone) : "-"}
                />
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {t("subject")}
                </p>
                <p className="mt-0.5 text-sm font-semibold">{selected.subject}</p>
              </div>

              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {t("messageLabel")}
                </p>
                <p className="mt-1 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-relaxed">
                  {selected.message}
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleRead}
                disabled={readMut.isPending}
              >
                {selected?.isRead ? (
                  <>
                    <Mail className="h-4 w-4" />
                    {t("markUnread")}
                  </>
                ) : (
                  <>
                    <MailOpen className="h-4 w-4" />
                    {t("markRead")}
                  </>
                )}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                {t("delete")}
              </Button>
            </div>
            {selected && (
              <Button asChild variant="success" size="sm">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    `Re: ${selected.subject}`
                  )}`}
                >
                  <Reply className="h-4 w-4" />
                  {t("reply")}
                </a>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ডিলিট নিশ্চিতকরণ */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("deleteConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("deleteConfirmDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{tCommon("cancel")}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={() => selected && deleteMut.mutate(selected._id)}
            >
              <Trash2 className="h-4 w-4" />
              {deleteMut.isPending ? t("deleting") : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 break-all text-sm">{value}</p>
    </div>
  );
}
