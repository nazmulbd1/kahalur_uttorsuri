"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Shield, ShieldCheck, UserX, Search } from "lucide-react";
import {
  getMembers,
  makeModerator,
  removeModerator,
} from "@/lib/api/admin";
import { toEnDigits } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuthStore } from "@/lib/store/auth";
import { toast } from "sonner";

export default function ModeratorsPage() {
  const t = useTranslations("admin.moderators");
  const tRoles = useTranslations("common.roles");
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const [search, setSearch] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-members"],
    queryFn: getMembers,
  });

  const makeModMut = useMutation({
    mutationFn: (id: string) => makeModerator(id),
    onSuccess: () => {
      toast.success(t("makeModToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });

  const removeModMut = useMutation({
    mutationFn: (id: string) => removeModerator(id),
    onSuccess: () => {
      toast.success(t("removeModToast"));
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
    },
  });

  const members = data?.data ?? [];
  const moderators = members.filter((m) => m.role === "moderator");
  const regularMembers = members.filter((m) => m.role === "member");

  const filter = (list: typeof members) =>
    list.filter(
      (m) =>
        !search ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.phone.includes(search) ||
        m.email.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Tabs defaultValue="moderators">
        <TabsList>
          <TabsTrigger value="moderators">
            <ShieldCheck className="h-4 w-4" />
            <span>{t("tabModerators")}</span>
            <CountBadge count={moderators.length} />
          </TabsTrigger>
          <TabsTrigger value="members">
            <Shield className="h-4 w-4" />
            <span>{t("tabAssign")}</span>
            <CountBadge count={regularMembers.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="moderators">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))
            ) : filter(moderators).length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t("emptyModerators")}
                </CardContent>
              </Card>
            ) : (
              filter(moderators).map((m) => (
                <Card key={m._id}>
                  <CardContent className="flex items-center gap-4 p-5">
                    <Avatar
                      src={m.avatar}
                      alt={m.name}
                      fallback={m.name.charAt(0)}
                      className="h-12 w-12"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{toEnDigits(m.phone)}</p>
                      <Badge variant="secondary" className="mt-1">
                        <ShieldCheck className="mr-1 h-3 w-3" /> {tRoles("moderator")}
                      </Badge>
                    </div>
                    {currentUser?.role === "admin" && m._id !== currentUser._id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-accent hover:text-accent"
                        onClick={() => removeModMut.mutate(m._id)}
                        title={t("removeTitle")}
                      >
                        <UserX className="h-5 w-5" />
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="members">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))
            ) : filter(regularMembers).length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t("emptyMembers")}
                </CardContent>
              </Card>
            ) : (
              filter(regularMembers).map((m) => (
                <Card key={m._id}>
                  <CardContent className="flex items-center gap-4 p-5">
                    <Avatar
                      src={m.avatar}
                      alt={m.name}
                      fallback={m.name.charAt(0)}
                      className="h-12 w-12"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{toEnDigits(m.phone)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => makeModMut.mutate(m._id)}
                    >
                      <Shield className="h-4 w-4" /> {t("assignBtn")}
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
