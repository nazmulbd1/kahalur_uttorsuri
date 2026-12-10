"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { getProfileChanges, markProfileChangesViewed } from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  PROFILE_OPTION_GROUPS,
  type ProfileOptionGroup,
} from "@/lib/constants/profile-options";
import { formatDateTime, formatNumber } from "@/lib/utils/format";
import type { Locale } from "@/i18n/config";

const PROFILE_FIELDS = [
  "name",
  "fatherName",
  "email",
  "phone",
  "dateOfBirth",
  "bloodGroup",
  "gender",
  "religion",
  "maritalStatus",
  "orgPosition",
  "profession",
  "education",
  "presentAddress",
  "permanentAddress",
  "bio",
] as const;

export default function ProfileChangesPage() {
  const t = useTranslations("admin.profileChanges");
  const tRoles = useTranslations("common.roles");
  const tProfile = useTranslations("auth.profile");
  const tOptions = useTranslations("common.profileOptions");
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [expanded, setExpanded] = React.useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-profile-changes", page, search],
    queryFn: () => getProfileChanges(page, 20, search || undefined),
  });

  // পেজ খোলার সাথে সাথেই unread count পরিষ্কার হয়
  React.useEffect(() => {
    markProfileChangesViewed()
      .then(() => queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }))
      .catch(() => undefined);
  }, [queryClient]);

  const items = data?.data?.items ?? [];
  const meta = data?.data?.meta ?? { page: 1, limit: 20, total: 0, totalPages: 1 };

  const fieldLabel = (field: string) =>
    (PROFILE_FIELDS as readonly string[]).includes(field)
      ? tProfile(field as (typeof PROFILE_FIELDS)[number])
      : field;

  const valueLabel = (field: string, value: string) => {
    if (!value) return t("emptyValue");
    if (field === "gender" || field === "religion" || field === "maritalStatus") {
      const group = field as ProfileOptionGroup;
      return PROFILE_OPTION_GROUPS[group].includes(value)
        ? tOptions(`${group}.${value}`)
        : value;
    }
    return value;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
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
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex h-10 items-center gap-2 self-start rounded-xl border border-border bg-card px-3.5 text-sm font-medium sm:self-auto">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={meta.total} mode="solid" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>{t("colTime")}</TableHead>
              <TableHead>{t("colMember")}</TableHead>
              <TableHead>{t("colActor")}</TableHead>
              <TableHead>{t("colSource")}</TableHead>
              <TableHead className="text-right">{t("colCount")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-5" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((log) => {
                const changes = log.meta?.changes ?? [];
                const actorObj = typeof log.actor === "object" ? log.actor : null;
                const actorName = actorObj?.name || "—";
                const actorRole = actorObj?.role ? tRoles(actorObj.role as any) : "";
                const isOpen = expanded === log._id;
                return (
                  <React.Fragment key={log._id}>
                    <TableRow
                      className="cursor-pointer"
                      onClick={() => setExpanded(isOpen ? null : log._id)}
                    >
                      <TableCell className="text-muted-foreground">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(log.createdAt, locale)}
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {log.targetUser?.name || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{actorName}</div>
                        {actorRole && (
                          <div className="text-xs text-muted-foreground">{actorRole}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={log.meta?.byAdmin ? "success" : "secondary"}>
                          {log.meta?.byAdmin ? t("byAdmin") : t("byMember")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {t("fieldCount", { count: formatNumber(changes.length, locale) })}
                      </TableCell>
                    </TableRow>
                    {isOpen && (
                      <TableRow>
                        <TableCell colSpan={6} className="bg-muted/30">
                          <ul className="space-y-2 py-1">
                            {changes.length === 0 ? (
                              <li className="text-sm text-muted-foreground">
                                {t("emptyValue")}
                              </li>
                            ) : (
                              changes.map((change, idx) => (
                                <li
                                  key={`${log._id}-${change.field}-${idx}`}
                                  className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr_1fr] sm:items-center sm:gap-3"
                                >
                                  <span className="font-medium">
                                    {fieldLabel(change.field)}
                                  </span>
                                  <span className="text-muted-foreground">
                                    <span className="mr-1 text-xs">{t("prevLabel")}:</span>
                                    <span className="line-through">
                                      {valueLabel(change.field, change.from)}
                                    </span>
                                  </span>
                                  <span>
                                    <span className="mr-1 text-xs text-muted-foreground">
                                      {t("newLabel")}:
                                    </span>
                                    {valueLabel(change.field, change.to)}
                                  </span>
                                </li>
                              ))
                            )}
                          </ul>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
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
