"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { formatLastActive, formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";
import type { ChatPresenceItem } from "@/types";

interface PresencePanelProps {
  presence: ChatPresenceItem[];
  hideHeader?: boolean;
}

export function PresencePanel({ presence, hideHeader }: PresencePanelProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("chat.presence");
  const [query, setQuery] = React.useState("");

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = React.useMemo(() => {
    if (!normalizedQuery) return presence;
    return presence.filter((item) =>
      item.user.name.toLowerCase().includes(normalizedQuery)
    );
  }, [presence, normalizedQuery]);

  const onlineList = filtered.filter((item) => item.online);
  const offlineList = filtered.filter((item) => !item.online);

  const renderMemberRow = (item: ChatPresenceItem) => (
    <div
      key={item.user._id}
      className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-muted/70"
    >
      <div className="relative shrink-0">
        <Avatar
          src={item.user.avatar}
          alt={item.user.name}
          fallback={item.user.name.charAt(0)}
          className="h-9 w-9"
        />
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card transition-colors duration-300",
            item.online ? "bg-emerald-500" : "bg-slate-400 dark:bg-slate-600"
          )}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {item.user.name}
        </p>
        <p
          className={cn(
            "truncate text-xs",
            item.online
              ? "font-medium text-emerald-700 dark:text-emerald-400"
              : "text-muted-foreground"
          )}
        >
          {item.online
            ? t("activeNow")
            : formatLastActive(item.lastActiveAt, locale)}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      {!hideHeader && (
        <div className="border-b border-border p-4">
          <h3 className="flex items-center gap-2 font-bold text-foreground">
            <Users className="h-5 w-5 text-primary" />
            <span>{t("membersTitle")}</span>
            <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-foreground">
              {formatNumber(presence.length, locale)}
            </span>
          </h3>
        </div>
      )}

      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="h-9 pl-8 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {t("emptySearch")}
          </p>
        ) : (
          <>
            {onlineList.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 px-2 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {t("onlineGroup", { count: formatNumber(onlineList.length, locale) })}
                </p>
                <div className="space-y-0.5">{onlineList.map(renderMemberRow)}</div>
              </div>
            )}

            {offlineList.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 px-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-slate-600" />
                  {t("offlineGroup", { count: formatNumber(offlineList.length, locale) })}
                </p>
                <div className="space-y-0.5">{offlineList.map(renderMemberRow)}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
