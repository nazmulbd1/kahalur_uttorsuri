"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Shield, Crown, Users, Droplets } from "lucide-react";
import { getTeam } from "@/lib/api/site";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/utils/format";
import type { User } from "@/types";
import type { Locale } from "@/i18n/config";

export default function TeamPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("common.team");
  const tRoles = useTranslations("common.roles");

  const roleConfig = {
    admin: { label: tRoles("adminAndAdvisor"), icon: Crown, color: "#E11D1D" },
    moderator: { label: tRoles("moderator"), icon: Shield, color: "#1F2A8A" },
    member: { label: tRoles("member"), icon: Users, color: "#0E9F5A" },
  };

  const { data, isLoading } = useQuery({
    queryKey: ["team"],
    queryFn: getTeam,
  });

  const members = data?.data ?? [];
  const admins = members.filter((m) => m.role === "admin");
  const moderators = members.filter((m) => m.role === "moderator");
  const regular = members.filter((m) => m.role === "member");

  const Section = ({
    title,
    list,
    icon: Icon,
    color,
  }: {
    title: string;
    list: User[];
    icon: typeof Crown;
    color: string;
  }) =>
    list.length > 0 ? (
      <div>
        <h2 className="mb-5 flex items-center gap-2 text-2xl font-bold">
          <Icon className="h-6 w-6" style={{ color }} />
          {title}
          <Badge variant="muted" className="ml-2">
            {t("countLabel", { count: formatNumber(list.length, locale) })}
          </Badge>
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => {
            const role = roleConfig[m.role];
            return (
              <div
                key={m._id}
                className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md"
              >
                <Avatar
                  src={m.avatar}
                  alt={m.name}
                  fallback={m.name.charAt(0)}
                  className="h-14 w-14 shrink-0 text-lg"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold text-foreground">{m.name}</h3>
                  <p className="truncate text-sm text-muted-foreground">
                    {m.profession || t("volunteerFallback")}
                  </p>
                  {m.orgPosition && (
                    <p className="truncate text-xs font-medium text-primary">
                      {m.orgPosition}
                    </p>
                  )}
                  {m.bio && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {m.bio}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                      style={{ backgroundColor: `${color}15`, color }}
                    >
                      <role.icon className="h-3 w-3" />
                      {role.label}
                    </span>
                    {m.bloodGroup && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                        <Droplets className="h-3 w-3" />
                        {m.bloodGroup}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : null;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-10 text-center">
        <Badge variant="muted" className="mb-3">{t("badge")}</Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
            >
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-12">
          <Section
            title={t("adminsSection")}
            list={admins}
            icon={Crown}
            color="#E11D1D"
          />
          <Section
            title={t("moderatorsSection")}
            list={moderators}
            icon={Shield}
            color="#1F2A8A"
          />
          <Section
            title={t("membersSection")}
            list={regular}
            icon={Users}
            color="#0E9F5A"
          />
        </div>
      )}
    </div>
  );
}
