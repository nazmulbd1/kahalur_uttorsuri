"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { io } from "socket.io-client";
import {
  LayoutDashboard,
  FileText,
  Users,
  Shield,
  MessageSquare,
  Settings,
  Menu,
  X,
  LogOut,
  Tag,
  ShieldAlert,
  ExternalLink,
  UserX,
  UserCog,
  ClipboardList,
  Mail,
} from "lucide-react";
import { useAuthStore } from "@/lib/store/auth";
import { getDashboard } from "@/lib/api/admin";
import { getChatRequests } from "@/lib/api/chat";
import { getSocketToken } from "@/lib/api/auth";
import { USE_MOCK } from "@/lib/api/axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Avatar } from "@/components/ui/avatar";
import { CountBadge } from "@/components/ui/count-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { cn } from "@/lib/utils/cn";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const { user, logout } = useAuthStore();
  const [open, setOpen] = React.useState(false);
  const isAdmin = user?.role === "admin";
  const isStaff = user?.role === "admin" || user?.role === "moderator";
  const queryClient = useQueryClient();

  const { data: dashData } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getDashboard,
    enabled: isAdmin,
    staleTime: 30_000,
  });

  const { data: chatReqData } = useQuery({
    queryKey: ["admin-chat-requests"],
    queryFn: getChatRequests,
    enabled: isAdmin,
    staleTime: 30_000,
  });

  const deletionRequestsCount = dashData?.data?.deletionRequests ?? 0;
  const chatRequestsCount = chatReqData?.data?.length ?? 0;
  const profileChangesCount = dashData?.data?.profileChanges ?? 0;
  const pendingApplicationsCount = dashData?.data?.pendingApplications ?? 0;
  const unreadMessagesCount = dashData?.data?.unreadMessages ?? 0;

  // সদস্যরা প্রোফাইল পরিবর্তন করলে স্টাফরা লাইভ নোটিফিকেশন পায় (/notifications namespace)
  React.useEffect(() => {
    if (!isStaff || USE_MOCK) return;

    const socket = io(`${process.env.NEXT_PUBLIC_SOCKET_URL || ""}/notifications`, {
      withCredentials: true,
      transports: ["polling", "websocket"],
      auth: (cb) => {
        getSocketToken()
          .then((res) => cb({ token: res.data?.token }))
          .catch(() => cb({}));
      },
    });

    socket.on(
      "profile:updated",
      (payload: { actorId?: string; targetName?: string; changes?: unknown[] }) => {
        // নিজের করা পরিবর্তনের জন্য নিজে নোটিফিকেশন পাবে না
        if (payload?.actorId && payload.actorId === user?._id) return;
        toast.info(t("profileChanges.toastTitle"), {
          description: t("profileChanges.toastBody", {
            name: payload?.targetName || "",
            count: payload?.changes?.length ?? 0,
          }),
        });
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["admin-profile-changes"] });
        queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      }
    );

    // নতুন contact message এলে admin লাইভ নোটিফিকেশন পায়
    socket.on(
      "contact:created",
      (payload: { name?: string; subject?: string }) => {
        if (!isAdmin) return;
        toast.info(t("messages.toastTitle"), {
          description: t("messages.toastBody", {
            name: payload?.name || "",
            subject: payload?.subject || "",
          }),
        });
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["admin-contact-messages"] });
      }
    );

    // নতুন আবেদন (ইমেইল ভেরিফাইড) এলে admin লাইভ নোটিফিকেশন পায়
    socket.on("application:created", (payload: { name?: string }) => {
      if (!isAdmin) return;
      toast.info(t("applications.newToastTitle"), {
        description: t("applications.newToastBody", {
          name: payload?.name || "",
        }),
      });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [isStaff, isAdmin, user?._id, t, queryClient]);

  const navItems: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly: boolean;
    badgeCount?: number;
  }[] = [
    { href: "/admin", label: t("nav.dashboard"), icon: LayoutDashboard, adminOnly: true },
    {
      href: "/admin/applications",
      label: t("nav.applications"),
      icon: FileText,
      adminOnly: true,
      badgeCount: pendingApplicationsCount,
    },
    { href: "/admin/members", label: t("nav.members"), icon: Users, adminOnly: true },
    { href: "/admin/moderators", label: t("nav.moderators"), icon: Shield, adminOnly: true },
    {
      href: "/admin/deletion-requests",
      label: t("nav.deletionRequests"),
      icon: UserX,
      adminOnly: true,
      badgeCount: deletionRequestsCount,
    },
    {
      href: "/admin/profile-changes",
      label: t("nav.profileChanges"),
      icon: UserCog,
      adminOnly: true,
      badgeCount: profileChangesCount,
    },
    { href: "/admin/posts", label: t("nav.posts"), icon: FileText, adminOnly: false },
    { href: "/admin/categories", label: t("nav.categories"), icon: Tag, adminOnly: true },
    {
      href: "/admin/chat",
      label: t("nav.chat"),
      icon: MessageSquare,
      adminOnly: true,
      badgeCount: chatRequestsCount,
    },
    {
      href: "/admin/messages",
      label: t("nav.messages"),
      icon: Mail,
      adminOnly: true,
      badgeCount: unreadMessagesCount,
    },
    { href: "/admin/audit-logs", label: t("nav.auditLogs"), icon: ClipboardList, adminOnly: true },
    { href: "/admin/settings", label: t("nav.settings"), icon: Settings, adminOnly: true },
  ];

  const visibleItems = navItems.filter((item) => (item.adminOnly ? isAdmin : true));

  const currentNav = navItems.find((i) =>
    i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href)
  );
  const isForbiddenForModerator = !isAdmin && currentNav?.adminOnly;
  const activeLabel = currentNav?.label || t("panelTitle");

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border p-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="overflow-hidden rounded-full bg-white ring-1 ring-primary/20">
            <Image
              src="/logo.jpg"
              alt={tCommon("orgName")}
              width={36}
              height={36}
              className="object-cover"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold text-primary">
              {isAdmin ? t("panelTitle") : t("moderatorPanelTitle")}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {tCommon("orgName")}
            </span>
          </div>
        </Link>
        <SheetClose asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("closeMenu")}>
            <X className="h-5 w-5" />
          </Button>
        </SheetClose>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label={t("navAria")}>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground/80 hover:bg-muted"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>
              {typeof item.badgeCount === "number" && (
                <CountBadge
                  count={item.badgeCount}
                  alertWhenPositive
                  className={
                    active && item.badgeCount === 0
                      ? "bg-white/25 text-white dark:bg-white/25 dark:text-white"
                      : undefined
                  }
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <Link
            href="/profile"
            title={tNav("profile")}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl transition-colors hover:bg-muted"
          >
            <Avatar
              src={user?.avatar}
              alt={user?.name}
              fallback={user?.name?.charAt(0) || "U"}
              className="h-9 w-9"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">
                {user?.role === "admin" ? tCommon("roles.admin") : tCommon("roles.moderator")}
              </p>
            </div>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            aria-label={tNav("logout")}
            title={tNav("logout")}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      <Sheet open={open} onOpenChange={setOpen} side="left">
        <SheetContent className="w-72 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setOpen(true)}
              aria-label={t("openMenu")}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-lg font-bold">{activeLabel}</h1>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ExternalLink className="h-4 w-4" />
                <span className="hidden sm:inline">{t("viewSite")}</span>
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {isForbiddenForModerator ? (
            <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent">
                <ShieldAlert className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold">{t("forbidden.title")}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("forbidden.desc")}
              </p>
              <Button asChild className="mt-6">
                <Link href="/admin/posts">{t("forbidden.goPosts")}</Link>
              </Button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
