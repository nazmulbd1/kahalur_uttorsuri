"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Menu, X, User, LogOut, LayoutDashboard, MessageSquare } from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetClose } from "@/components/ui/sheet";
import { useAuthStore } from "@/lib/store/auth";
import { useChatStore } from "@/lib/store/chat";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";

export function SiteHeader() {
  const t = useTranslations("nav");
  const tUnread = useTranslations("chat.unread");
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const unreadCount = useChatStore((s) => s.unreadCount);
  const unreadPulseKey = useChatStore((s) => s.unreadPulseKey);
  const [scrolled, setScrolled] = React.useState(false);

  // গ্রুপ চ্যাটে যুক্ত (approved) সদস্যরাই শুধু চ্যাট নেভ লিংক দেখবে ও প্রবেশ করতে পারবে
  const canChat =
    isAuthenticated &&
    user?.status === "approved" &&
    user?.chatAccess === "approved";
  const showChatUnread = canChat && unreadCount > 0;
  const unreadBadgeLabel =
    unreadCount > 99 ? tUnread("overflowBadge") : formatNumber(unreadCount, locale);

  const navLinks = [
    { href: "/", label: t("home") },
    { href: "/posts", label: t("posts") },
    { href: "/archive", label: t("archive") },
    { href: "/about", label: t("about") },
    { href: "/team", label: t("team") },
    { href: "/contact", label: t("contact") },
  ];

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled
          ? "glass border-b border-border shadow-sm"
          : "bg-background/80 backdrop-blur"
      )}
    >
      <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                isActive(link.href)
                  ? "bg-primary/10 text-primary"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle className="hidden sm:inline-flex" />
          <ThemeToggle />

          {isAuthenticated && user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Button asChild variant="ghost" size="sm">
                <Link href="/profile">
                  <User className="h-4 w-4" />
                  {t("profile")}
                </Link>
              </Button>
              {(user.role === "admin" || user.role === "moderator") && (
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin">
                    <LayoutDashboard className="h-4 w-4" />
                    {t("admin")}
                  </Link>
                </Button>
              )}
              {canChat && (
                <Button asChild variant="ghost" size="sm">
                  <Link
                    href="/chat"
                    aria-label={
                      showChatUnread
                        ? `${t("chat")} (${tUnread("badgeAria", { count: formatNumber(unreadCount, locale) })})`
                        : undefined
                    }
                  >
                    <MessageSquare className="h-4 w-4" />
                    {t("chat")}
                    {showChatUnread && (
                      <motion.span
                        key={unreadPulseKey}
                        initial={{ scale: 1.32 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 520, damping: 20 }}
                        className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E11D1D] px-1.5 text-[11px] font-bold leading-none text-white shadow-xs animate-pulse"
                      >
                        {unreadBadgeLabel}
                      </motion.span>
                    )}
                  </Link>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={logout}
                aria-label={t("logout")}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">{t("login")}</Link>
              </Button>
              <Button asChild variant="accent" size="sm">
                <Link href="/join">{t("joinUs")}</Link>
              </Button>
            </div>
          )}

          {/* Mobile chat shortcut */}
          {canChat && (
            <Button asChild variant="ghost" size="icon" className="sm:hidden">
              <Link
                href="/chat"
                className="relative"
                aria-label={
                  showChatUnread
                    ? `${t("chat")} (${tUnread("badgeAria", { count: formatNumber(unreadCount, locale) })})`
                    : t("chat")
                }
              >
                <MessageSquare className="h-5 w-5" />
                {showChatUnread && (
                  <motion.span
                    key={unreadPulseKey}
                    initial={{ scale: 1.32 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 520, damping: 20 }}
                    className="absolute -right-1.5 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E11D1D] px-1 text-[10px] font-bold leading-none text-white shadow-xs animate-pulse"
                  >
                    {unreadBadgeLabel}
                  </motion.span>
                )}
              </Link>
            </Button>
          )}

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(true)}
            aria-label={t("menu")}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Mobile drawer */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <div className="flex flex-col gap-6 pt-8">
            <div className="flex items-center justify-between">
              <Logo showText={false} />
              <div className="flex items-center gap-2">
                <LanguageToggle />
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label={t("close")}>
                    <X className="h-5 w-5" />
                  </Button>
                </SheetClose>
              </div>
            </div>

            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-xl px-4 py-3 text-base font-medium transition-colors",
                    isActive(link.href)
                      ? "bg-primary/10 text-primary"
                      : "text-foreground/80 hover:bg-muted"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="border-t border-border pt-4 flex flex-col gap-2">
              {isAuthenticated && user ? (
                <>
                  <Button asChild variant="outline">
                    <Link href="/profile" onClick={() => setOpen(false)}>
                      <User className="h-4 w-4" /> {t("profile")}
                    </Link>
                  </Button>
                  {(user.role === "admin" || user.role === "moderator") && (
                    <Button asChild variant="outline">
                      <Link href="/admin" onClick={() => setOpen(false)}>
                        <LayoutDashboard className="h-4 w-4" /> {t("adminPanel")}
                      </Link>
                    </Button>
                  )}
                  {canChat && (
                    <Button asChild variant="outline">
                      <Link href="/chat" onClick={() => setOpen(false)}>
                        <MessageSquare className="h-4 w-4" />
                        {t("groupChat")}
                        {showChatUnread && (
                          <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E11D1D] px-1.5 text-[11px] font-bold leading-none text-white">
                            {unreadBadgeLabel}
                          </span>
                        )}
                      </Link>
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    onClick={() => {
                      logout();
                      setOpen(false);
                    }}
                  >
                    <LogOut className="h-4 w-4" /> {t("logout")}
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild variant="outline">
                    <Link href="/login" onClick={() => setOpen(false)}>
                      {t("login")}
                    </Link>
                  </Button>
                  <Button asChild variant="accent">
                    <Link href="/join" onClick={() => setOpen(false)}>
                      {t("joinUs")}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
