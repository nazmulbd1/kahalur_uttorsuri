"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Users,
  FileText,
  Clock,
  MessageSquare,
  Bell,
  Mail,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { getDashboard } from "@/lib/api/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/utils/format";
import type { Stats, DashboardData } from "@/types";
import type { Locale } from "@/i18n/config";

export default function AdminDashboard() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.dashboard");

  const statCards = [
    { key: "totalMembers", label: t("totalMembers"), icon: Users, color: "#1F2A8A" },
    { key: "pendingApplications", label: t("pendingApplications"), icon: Clock, color: "#F59E0B" },
    { key: "totalPosts", label: t("totalPosts"), icon: FileText, color: "#0E9F5A" },
    { key: "chatMembers", label: t("chatMembers"), icon: MessageSquare, color: "#E11D1D" },
  ];

  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getDashboard,
  });

  const d: DashboardData | undefined = data?.data;
  const stats: Stats = d?.stats ?? {
    totalPosts: 0,
    totalMembers: 0,
    totalBeneficiaries: 0,
    years: 0,
  };
  const monthlyPosts = d?.monthlyPosts ?? [];
  const monthlyMembers = d?.monthlyMembers ?? [];

  const values: Record<string, number> = {
    totalMembers: stats.totalMembers || 0,
    pendingApplications: d?.pendingApplications || 0,
    totalPosts: stats.totalPosts || 0,
    chatMembers: d?.chatMembers || 0,
  };

  return (
    <div className="space-y-6">
      {/* প্রোফাইল পরিবর্তনের নোটিফিকেশন */}
      {!isLoading && (d?.profileChanges ?? 0) > 0 && (
        <Link
          href="/admin/profile-changes"
          className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-4 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
        >
          <Bell className="h-5 w-5 shrink-0" />
          <span>
            {t("profileChangeNotice", {
              count: formatNumber(d?.profileChanges ?? 0, locale),
            })}
          </span>
        </Link>
      )}

      {/* অপঠিত মেসেজ নোটিফিকেশন */}
      {!isLoading && (d?.unreadMessages ?? 0) > 0 && (
        <Link
          href="/admin/messages"
          className="flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
        >
          <Mail className="h-5 w-5 shrink-0" />
          <span>
            {t("unreadMessagesNotice", {
              count: formatNumber(d?.unreadMessages ?? 0, locale),
            })}
          </span>
        </Link>
      )}

      {/* পেন্ডিং আবেদনের নোটিফিকেশন */}
      {!isLoading && (d?.pendingApplications ?? 0) > 0 && (
        <Link
          href="/admin/applications"
          className="flex items-center gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/5 p-4 text-sm font-medium text-[#B45309] transition-colors hover:bg-[#F59E0B]/10 dark:text-[#FBBF24]"
        >
          <FileText className="h-5 w-5 shrink-0" />
          <span>
            {t("pendingApplicationsNotice", {
              count: formatNumber(d?.pendingApplications ?? 0, locale),
            })}
          </span>
        </Link>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? statCards.map((s) => (
              <Skeleton key={s.key} className="h-32 w-full rounded-2xl" />
            ))
          : statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.key}>
                  <CardContent className="flex items-center gap-4 p-5">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${s.color}15`, color: s.color }}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-3xl font-extrabold">
                        {formatNumber(values[s.key], locale)}
                      </p>
                      <p className="text-sm text-muted-foreground">{s.label}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("monthlyPosts")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyPosts}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name={t("postsLabel")} fill="#1F2A8A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("memberGrowth")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyMembers}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name={t("membersLabel")}
                    stroke="#0E9F5A"
                    strokeWidth={3}
                    dot={{ fill: "#0E9F5A", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
