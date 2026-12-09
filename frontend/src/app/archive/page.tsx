"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Archive as ArchiveIcon, ChevronRight } from "lucide-react";
import { getArchive } from "@/lib/api/posts";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMonthName, formatNumber } from "@/lib/utils/format";
import type { Locale } from "@/i18n/config";

export default function ArchivePage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("common.archive");

  const { data, isLoading } = useQuery({
    queryKey: ["archive"],
    queryFn: getArchive,
  });

  const archive = data?.data ?? [];

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-10">
        <Badge variant="muted" className="mb-3">{t("badge")}</Badge>
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-6">
              <Skeleton className="h-7 w-24" />
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Skeleton key={j} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : archive.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-16 text-center">
          <ArchiveIcon className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-xl font-bold">{t("empty")}</h3>
        </div>
      ) : (
        <div className="space-y-6">
          {archive.map((yearItem) => {
            const totalInYear = yearItem.months.reduce((sum, m) => sum + m.count, 0);
            return (
              <div
                key={yearItem.year}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
              >
                <div className="flex items-center justify-between bg-primary/5 px-6 py-4">
                  <h2 className="text-2xl font-bold text-primary">
                    {formatNumber(yearItem.year, locale)}
                  </h2>
                  <Badge variant="muted">
                    {t("postCount", { count: formatNumber(totalInYear, locale) })}
                  </Badge>
                </div>
                <div className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
                  {yearItem.months.map((m) => (
                    <Link
                      key={m.month}
                      href={`/posts?year=${yearItem.year}&month=${m.month}`}
                      className="group flex items-center justify-between rounded-xl border border-border bg-background px-4 py-4 transition-all hover:border-primary hover:shadow-md"
                    >
                      <div>
                        <div className="font-bold text-foreground group-hover:text-primary">
                          {formatMonthName(m.month, locale)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {t("postCount", { count: formatNumber(m.count, locale) })}
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
