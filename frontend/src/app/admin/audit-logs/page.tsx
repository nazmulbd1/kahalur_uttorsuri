"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { getAuditLogs } from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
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
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import type { Locale } from "@/i18n/config";

export default function AuditLogsPage() {
  const t = useTranslations("admin.auditLogs");
  const tRoles = useTranslations("common.roles");
  const locale = useLocale() as Locale;
  const [page, setPage] = React.useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", page],
    queryFn: () => getAuditLogs(page, 20),
  });

  const items = data?.data?.items ?? [];
  const meta = data?.data?.meta ?? { page: 1, limit: 20, total: 0, totalPages: 1 };

  const getActionLabel = (action: string) => {
    const known = [
      "ACCOUNT_DELETION_REQUESTED",
      "ACCOUNT_RESTORED_BY_USER",
      "ACCOUNT_RESTORED_BY_ADMIN",
      "ACCOUNT_PERMANENTLY_DELETED",
      "POST_EDITED",
      "POST_HIDDEN",
      "POST_UNHIDDEN",
      "POST_DELETED",
      "PROFILE_UPDATED",
    ];
    return known.includes(action) ? t(`actions.${action}` as any) : action;
  };

  const getActionVariant = (action: string): "accent" | "success" | "secondary" => {
    if (action.includes("DELETED") || action === "POST_HIDDEN") return "accent";
    if (action.includes("RESTORED") || action === "POST_UNHIDDEN") return "success";
    return "secondary";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">{t("heading")}</h2>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={meta.total} mode="solid" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("colTime")}</TableHead>
              <TableHead>{t("colActor")}</TableHead>
              <TableHead>{t("colAction")}</TableHead>
              <TableHead>{t("colTarget")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("colDetails")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-40" /></TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((log) => {
                const actorObj = typeof log.actor === "object" ? log.actor : null;
                const actorName = actorObj?.name || "—";
                const actorRole = actorObj?.role ? tRoles(actorObj.role as any) : "";
                let details = "—";
                if (typeof log.meta?.deleteMessages === "boolean") {
                  details = log.meta.deleteMessages
                    ? t("messagesDeleted")
                    : t("messagesPreserved");
                } else if (log.meta?.reason) {
                  details = String(log.meta.reason);
                }

                return (
                  <TableRow key={log._id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(log.createdAt, locale)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{actorName}</div>
                      {actorRole && (
                        <div className="text-xs text-muted-foreground">{actorRole}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getActionVariant(log.action)}>
                        {getActionLabel(log.action)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {log.targetPost?.title || log.targetUser?.name || "—"}
                    </TableCell>
                    <TableCell className="hidden max-w-xs truncate md:table-cell text-xs text-muted-foreground">
                      {details}
                    </TableCell>
                  </TableRow>
                );
              })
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
    </div>
  );
}
