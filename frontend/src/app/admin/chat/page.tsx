"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  UserMinus,
  UserPlus,
  MessageSquare,
  Trash2,
  Search,
} from "lucide-react";
import {
  getChatMembers,
  getChatPresence,
  removeChatMember,
  addChatMember,
  getAdminChatMessages,
  adminDeleteChatMessage,
} from "@/lib/api/chat";
import { useChatStore } from "@/lib/store/chat";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { formatNumber, formatTime, formatLastActive, timeAgo, toEnDigits } from "@/lib/utils/format";
import { toast } from "sonner";
import type { ChatMember, ChatMessage, User } from "@/types";
import type { Locale } from "@/i18n/config";

type MemberFilter = "all" | "approved" | "notAdded" | "removed";

export default function AdminChatPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.chat");
  const tChat = useTranslations("chat");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [msgSearch, setMsgSearch] = React.useState("");
  const [selectedSender, setSelectedSender] = React.useState("");
  const [memSearch, setMemSearch] = React.useState("");
  const [memFilter, setMemFilter] = React.useState<MemberFilter>("all");
  const [confirmDeleteMsg, setConfirmDeleteMsg] = React.useState<ChatMessage | null>(
    null
  );

  const unwrapUser = (u: User | string | undefined): User => {
    if (u && typeof u === "object") return u;
    return {
      _id: String(u || ""),
      name: tCommon("member"),
      email: "",
      phone: "",
      role: "member",
      status: "approved",
      chatAccess: "none",
      createdAt: "",
    };
  };

  const { data: membersData, isLoading: memLoading } = useQuery({
    queryKey: ["chat-members-admin"],
    queryFn: getChatMembers,
  });

  const { data: presenceData } = useQuery({
    queryKey: ["chat-presence-admin"],
    queryFn: getChatPresence,
    staleTime: 15_000,
  });

  const livePresence = useChatStore((s) => s.presence);

  const presenceMap = React.useMemo(() => {
    const map = new Map<string, { online: boolean; lastActiveAt?: string | null }>();
    for (const item of presenceData?.data || []) {
      map.set(item.user._id, {
        online: item.online,
        lastActiveAt: item.lastActiveAt,
      });
    }
    for (const item of livePresence) {
      map.set(item.user._id, {
        online: item.online,
        lastActiveAt: item.lastActiveAt,
      });
    }
    return map;
  }, [presenceData?.data, livePresence]);

  const { data: msgData, isLoading: msgLoading } = useQuery({
    queryKey: ["chat-messages-admin", msgSearch, selectedSender],
    queryFn: () =>
      getAdminChatMessages({
        limit: 100,
        search: msgSearch || undefined,
        sender: selectedSender || undefined,
      }),
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => removeChatMember(id),
    onSuccess: () => {
      toast.success(t("removeToast"));
      queryClient.invalidateQueries({ queryKey: ["chat-members-admin"] });
      queryClient.invalidateQueries({ queryKey: ["chat-presence-admin"] });
    },
  });

  const addMut = useMutation({
    mutationFn: (id: string) => addChatMember(id),
    onSuccess: () => {
      toast.success(t("addToast"));
      queryClient.invalidateQueries({ queryKey: ["chat-members-admin"] });
    },
  });

  const deleteMsgMut = useMutation({
    mutationFn: (id: string) => adminDeleteChatMessage(id),
    onSuccess: (_res, id) => {
      toast.success(t("deleteMsgToast"));
      setConfirmDeleteMsg(null);
      queryClient.setQueryData(
        ["chat-messages-admin", msgSearch, selectedSender],
        (old: any) => {
          if (!old || !Array.isArray(old.data)) return old;
          return {
            ...old,
            data: old.data.filter((m: ChatMessage) => m._id !== id),
          };
        }
      );
      queryClient.invalidateQueries({ queryKey: ["chat-messages-admin"] });
    },
    onError: () => {
      toast.error(t("deleteMsgErrorToast"));
    },
  });

  const members: ChatMember[] = membersData?.data ?? [];
  const messages = msgData?.data ?? [];

  const inGroupCount = members.filter(
    (cm) => unwrapUser(cm.user).chatAccess === "approved"
  ).length;

  const filteredMembers = members.filter((cm) => {
    const u = unwrapUser(cm.user);
    const access = u.chatAccess || "none";
    const matchesFilter =
      memFilter === "all"
        ? true
        : memFilter === "approved"
          ? access === "approved"
          : memFilter === "removed"
            ? access === "removed"
            : access !== "approved" && access !== "removed";
    if (!matchesFilter) return false;
    const q = memSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">
            <span>{t("tabMembers")}</span>
            <CountBadge count={inGroupCount} />
          </TabsTrigger>
          <TabsTrigger value="messages">
            <span>{t("tabMessages")}</span>
            <CountBadge count={messages.length} />
          </TabsTrigger>
        </TabsList>

        {/* Members */}
        <TabsContent value="members" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("searchMembersPlaceholder")}
                value={memSearch}
                onChange={(e) => setMemSearch(e.target.value)}
                className="pl-9"
                aria-label={t("searchMembersAria")}
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={memFilter}
                onChange={(e) => setMemFilter(e.target.value as MemberFilter)}
                aria-label={t("filterStatusAria")}
              >
                <option value="all">{t("filterAll")}</option>
                <option value="approved">{t("statusActive")}</option>
                <option value="notAdded">{t("statusNotAdded")}</option>
                <option value="removed">{t("statusRemoved")}</option>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-2xl" />
              ))
            ) : filteredMembers.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t("emptyMembers")}
                </CardContent>
              </Card>
            ) : (
              filteredMembers.map((cm) => {
                const u = unwrapUser(cm.user);
                const access = u.chatAccess || "none";
                const isApproved = access === "approved";
                const isRemoved = access === "removed";
                const pres = presenceMap.get(u._id);
                const isOnline = isApproved && Boolean(pres?.online);
                const lastActive = pres?.lastActiveAt ?? u.lastActiveAt;

                return (
                  <Card key={cm._id}>
                    <CardContent className="flex items-center gap-4 p-4">
                      <div className="relative shrink-0">
                        <Avatar
                          src={u.avatar}
                          alt={u.name}
                          fallback={u.name.charAt(0)}
                          className="h-11 w-11"
                        />
                        {isApproved && (
                          <span
                            title={isOnline ? t("online") : t("offline")}
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card transition-colors",
                              isOnline
                                ? "bg-emerald-500"
                                : "bg-slate-400 dark:bg-slate-600"
                            )}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{u.name}</p>
                        <p className="text-xs text-muted-foreground">{toEnDigits(u.phone)}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              isApproved ? "success" : isRemoved ? "accent" : "muted"
                            }
                            className="text-[10px]"
                          >
                            {isApproved
                              ? t("statusActive")
                              : isRemoved
                                ? t("statusRemoved")
                                : t("statusNotAdded")}
                          </Badge>
                          {isApproved && (
                            <span
                              className={cn(
                                "text-[11px] font-medium",
                                isOnline
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-muted-foreground"
                              )}
                            >
                              {isOnline
                                ? t("activeNow")
                                : formatLastActive(lastActive, locale)}
                            </span>
                          )}
                        </div>
                      </div>
                      {isApproved ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-accent hover:text-accent"
                          onClick={() => removeMut.mutate(cm._id)}
                          title={t("removeMemberAria")}
                          aria-label={t("removeMemberAria")}
                        >
                          <UserMinus className="h-5 w-5" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-success hover:text-success"
                          onClick={() => addMut.mutate(cm._id)}
                          title={isRemoved ? t("addMemberAria") : t("addToGroupAria")}
                          aria-label={isRemoved ? t("addMemberAria") : t("addToGroupAria")}
                        >
                          <UserPlus className="h-5 w-5" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Messages */}
        <TabsContent value="messages" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("searchPlaceholder")}
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                className="pl-9"
                aria-label={t("searchAria")}
              />
            </div>
            <div className="w-full sm:w-60">
              <Select
                value={selectedSender}
                onChange={(e) => setSelectedSender(e.target.value)}
                aria-label={t("filterSenderAria")}
              >
                <option value="">{t("allMembers")}</option>
                {members.map((cm) => {
                  const u = unwrapUser(cm.user);
                  return (
                    <option key={u._id} value={u._id}>
                      {u.name}
                    </option>
                  );
                })}
              </Select>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("colSender")}</TableHead>
                  <TableHead>{t("colMessage")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("colTime")}</TableHead>
                  <TableHead className="text-right">{t("colAction")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {msgLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-8 w-20" /></TableCell>
                    </TableRow>
                  ))
                ) : messages.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                      {t("emptyMessages")}
                    </TableCell>
                  </TableRow>
                ) : (
                  messages.map((msg) => {
                    const sender = unwrapUser(msg.sender);
                    const targetName =
                      msg.systemTarget && typeof msg.systemTarget === "object"
                        ? msg.systemTarget.name || tCommon("member")
                        : tCommon("member");
                    const systemText =
                      msg.systemAction === "member_removed"
                        ? tChat("system.removed", { actor: sender.name, target: targetName })
                        : tChat("system.added", { actor: sender.name, target: targetName });
                    return (
                      <TableRow key={msg._id}>
                        <TableCell className="font-medium">{sender.name}</TableCell>
                        <TableCell>
                          {msg.isSystem ? (
                            <span className="italic text-muted-foreground">
                              {systemText}
                            </span>
                          ) : msg.isUnsent ? (
                            <Badge variant="muted" className="font-normal italic">
                              {t("userUnsentBadge")}
                            </Badge>
                          ) : msg.text ? (
                            <span className="line-clamp-1">{msg.text}</span>
                          ) : msg.images?.length ? (
                            <Badge variant="muted">
                              <MessageSquare className="mr-1 h-3 w-3" />{" "}
                              {t("photosBadge", {
                                count: formatNumber(msg.images.length, locale),
                              })}
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                          {formatTime(msg.createdAt, locale)} • {timeAgo(msg.createdAt, locale)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-accent hover:bg-accent/10 hover:text-accent"
                            onClick={() => setConfirmDeleteMsg(msg)}
                            aria-label={t("deleteAria")}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="hidden sm:inline">{t("deleteBtn")}</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Confirm Delete Dialog */}
      <Dialog
        open={!!confirmDeleteMsg}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteMsg(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirmTitle")}</DialogTitle>
            <DialogDescription>{t("confirmDesc")}</DialogDescription>
          </DialogHeader>
          {confirmDeleteMsg && (
            <div className="rounded-xl bg-muted/60 p-3 text-sm">
              <p className="text-xs font-semibold text-primary">
                {unwrapUser(confirmDeleteMsg.sender).name}
              </p>
              <p className="mt-1 line-clamp-3 text-foreground">
                {confirmDeleteMsg.isUnsent
                  ? t("userUnsentBadge")
                  : confirmDeleteMsg.text ||
                    (confirmDeleteMsg.images?.length
                      ? t("photosPreview", {
                          count: formatNumber(confirmDeleteMsg.images.length, locale),
                        })
                      : "")}
              </p>
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={deleteMsgMut.isPending}>
                {tCommon("cancel")}
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={deleteMsgMut.isPending}
              onClick={() =>
                confirmDeleteMsg && deleteMsgMut.mutate(confirmDeleteMsg._id)
              }
            >
              <Trash2 className="h-4 w-4" />
              {deleteMsgMut.isPending ? tCommon("deleting") : t("confirmDeleteBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
