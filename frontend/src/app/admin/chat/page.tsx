"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  X,
  UserMinus,
  UserPlus,
  MessageSquare,
  Trash2,
  Search,
} from "lucide-react";
import {
  getChatRequests,
  approveChatRequest,
  rejectChatRequest,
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
import { formatNumber, formatTime, formatLastActive, timeAgo } from "@/lib/utils/format";
import { toast } from "sonner";
import type { ChatMember, ChatMessage, ChatRequest, User } from "@/types";
import type { Locale } from "@/i18n/config";

export default function AdminChatPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.chat");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [msgSearch, setMsgSearch] = React.useState("");
  const [selectedSender, setSelectedSender] = React.useState("");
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

  const { data: reqData, isLoading: reqLoading } = useQuery({
    queryKey: ["chat-requests"],
    queryFn: getChatRequests,
  });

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

  const approveMut = useMutation({
    mutationFn: (id: string) => approveChatRequest(id),
    onSuccess: () => {
      toast.success(t("approveToast"));
      queryClient.invalidateQueries({ queryKey: ["chat-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-chat-requests"] });
      queryClient.invalidateQueries({ queryKey: ["chat-members-admin"] });
      queryClient.invalidateQueries({ queryKey: ["chat-presence-admin"] });
    },
  });

  const rejectMut = useMutation({
    mutationFn: (id: string) => rejectChatRequest(id),
    onSuccess: () => {
      toast.success(t("rejectToast"));
      queryClient.invalidateQueries({ queryKey: ["chat-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-chat-requests"] });
    },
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

  const requests: ChatRequest[] = reqData?.data ?? [];
  const members: ChatMember[] = membersData?.data ?? [];
  const messages = msgData?.data ?? [];

  return (
    <div className="space-y-6">
      <Tabs defaultValue="requests">
        <TabsList>
          <TabsTrigger value="requests">
            <span>{t("tabRequests")}</span>
            <CountBadge count={requests.length} />
          </TabsTrigger>
          <TabsTrigger value="members">
            <span>{t("tabMembers")}</span>
            <CountBadge count={members.length} />
          </TabsTrigger>
          <TabsTrigger value="messages">
            <span>{t("tabMessages")}</span>
            <CountBadge count={messages.length} />
          </TabsTrigger>
        </TabsList>

        {/* Requests */}
        <TabsContent value="requests">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("colMember")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("colPhone")}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t("colTime")}</TableHead>
                  <TableHead className="text-right">{t("colAction")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reqLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-28" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-8 w-28" /></TableCell>
                    </TableRow>
                  ))
                ) : requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                      {t("emptyRequests")}
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((req) => {
                    const u = unwrapUser(req.user);
                    return (
                      <TableRow key={req._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={u.avatar}
                              alt={u.name}
                              fallback={u.name.charAt(0)}
                              className="h-9 w-9"
                            />
                            <div>
                              <span className="font-medium">{u.name}</span>
                              <p className="text-xs text-muted-foreground md:hidden">{u.phone}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{u.phone}</TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
                          {timeAgo(req.createdAt, locale)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="success"
                              size="icon"
                              onClick={() => approveMut.mutate(req._id)}
                              title={t("approveAria")}
                              aria-label={t("approveAria")}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="icon"
                              onClick={() => rejectMut.mutate(req._id)}
                              title={t("rejectAria")}
                              aria-label={t("rejectAria")}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Members */}
        <TabsContent value="members">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-2xl" />
              ))
            ) : members.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t("emptyMembers")}
                </CardContent>
              </Card>
            ) : (
              members.map((cm) => {
                const u = unwrapUser(cm.user);
                const isRemoved = u.chatAccess === "removed";
                const pres = presenceMap.get(u._id);
                const isOnline = !isRemoved && Boolean(pres?.online);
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
                        {!isRemoved && (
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
                        <p className="text-xs text-muted-foreground">{u.phone}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge
                            variant={isRemoved ? "accent" : "success"}
                            className="text-[10px]"
                          >
                            {isRemoved ? t("statusRemoved") : t("statusActive")}
                          </Badge>
                          {!isRemoved && (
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
                      {!isRemoved ? (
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
                          title={t("addMemberAria")}
                          aria-label={t("addMemberAria")}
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
                    return (
                      <TableRow key={msg._id}>
                        <TableCell className="font-medium">{sender.name}</TableCell>
                        <TableCell>
                          {msg.isUnsent ? (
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
