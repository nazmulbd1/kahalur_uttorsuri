"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Search, RotateCcw, Trash2 } from "lucide-react";
import {
  getDeletionRequests,
  restoreMemberDeletion,
  permanentDeleteMember,
} from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CountBadge } from "@/components/ui/count-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermanentDeleteDialog } from "@/components/admin/permanent-delete-dialog";
import { formatDate, formatNumber } from "@/lib/utils/format";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";
import type { User } from "@/types";

export default function DeletionRequestsPage() {
  const t = useTranslations("admin.deletionRequests");
  const tRoles = useTranslations("common.roles");
  const tStatuses = useTranslations("common.statuses");
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-deletion-requests", search, page],
    queryFn: () => getDeletionRequests(search, page, 10),
  });

  const items = data?.data?.items ?? [];
  const meta = data?.data?.meta ?? { page: 1, limit: 10, total: 0, totalPages: 1 };

  const restoreMut = useMutation({
    mutationFn: (id: string) => restoreMemberDeletion(id),
    onSuccess: (res) => {
      toast.success(res?.message || t("restoreSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-deletion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("restoreFailed"));
    },
  });

  const permDeleteMut = useMutation({
    mutationFn: ({ id, deleteMessages }: { id: string; deleteMessages: boolean }) =>
      permanentDeleteMember(id, deleteMessages),
    onSuccess: (res) => {
      toast.success(res?.message || t("deleteSuccess"));
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-deletion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["admin-members"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("deleteFailed"));
    },
  });

  const roleLabels: Record<string, string> = {
    admin: tRoles("admin"),
    moderator: tRoles("moderator"),
    member: tRoles("member"),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-3.5 text-sm font-medium sm:self-auto">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={meta.total} alertWhenPositive />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("colMember")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("colEmail")}</TableHead>
              <TableHead className="hidden lg:table-cell">{t("colPrevRole")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("colRequestedDate")}</TableHead>
              <TableHead className="hidden xl:table-cell">{t("colReason")}</TableHead>
              <TableHead className="text-right">{t("colAction")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-36" /></TableCell>
                  <TableCell className="hidden lg:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell className="hidden xl:table-cell"><Skeleton className="h-5 w-40" /></TableCell>
                  <TableCell><Skeleton className="ml-auto h-8 w-36" /></TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((m) => (
                <TableRow key={m._id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={m.avatar}
                        alt={m.name}
                        fallback={m.name.charAt(0)}
                        className="h-9 w-9"
                      />
                      <div>
                        <p className="font-medium">{m.name}</p>
                        <p className="text-xs text-muted-foreground md:hidden">{m.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {m.email}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">
                        {roleLabels[m.role] || m.role}
                      </Badge>
                      {m.previousStatus && (
                        <Badge variant="secondary">
                          {tStatuses(m.previousStatus as any) || m.previousStatus}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                    {m.deletionRequestedAt
                      ? formatDate(m.deletionRequestedAt, locale)
                      : "—"}
                  </TableCell>
                  <TableCell className="hidden max-w-xs truncate xl:table-cell text-sm text-muted-foreground">
                    {m.deletionReason || t("noReason")}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={restoreMut.isPending}
                        onClick={() => restoreMut.mutate(m._id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t("restoreBtn")}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleteTarget(m)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t("permanentDeleteBtn")}</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {t("prev")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t("pageInfo", {
              page: formatNumber(page, locale),
              total: formatNumber(meta.totalPages, locale),
            })}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("next")}
          </Button>
        </div>
      )}

      <PermanentDeleteDialog
        member={deleteTarget}
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        loading={permDeleteMut.isPending}
        onConfirm={(id, deleteMessages) =>
          permDeleteMut.mutate({ id, deleteMessages })
        }
      />
    </div>
  );
}
