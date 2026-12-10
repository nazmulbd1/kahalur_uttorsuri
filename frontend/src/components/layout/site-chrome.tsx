"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { useAuthStore } from "@/lib/store/auth";

export function AuthInitializer() {
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const loading = useAuthStore((s) => s.loading);
  const pathname = usePathname();
  const router = useRouter();
  const lastSyncRef = React.useRef<number>(0);

  React.useEffect(() => {
    lastSyncRef.current = Date.now();
    fetchUser();
  }, [fetchUser]);

  // ব্রাউজার/ট্যাবে ফিরে এলে ও সচল অবস্থায় সেশন নীরবে রিফ্রেশ রাখা
  React.useEffect(() => {
    const syncSession = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }
      const now = Date.now();
      if (now - lastSyncRef.current < 10 * 60 * 1000) return;
      lastSyncRef.current = now;
      if (isAuthenticated) {
        fetchUser();
      }
    };

    window.addEventListener("focus", syncSession);
    document.addEventListener("visibilitychange", syncSession);
    const timer = setInterval(syncSession, 4 * 60 * 60 * 1000);

    return () => {
      window.removeEventListener("focus", syncSession);
      document.removeEventListener("visibilitychange", syncSession);
      clearInterval(timer);
    };
  }, [isAuthenticated, fetchUser]);

  React.useEffect(() => {
    if (
      !loading &&
      user?.status === "deletion_requested" &&
      pathname !== "/account-deletion-pending"
    ) {
      router.replace("/account-deletion-pending");
    }
  }, [loading, user?.status, pathname, router]);

  return null;
}

export function ChromeHeader() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <SiteHeader />;
}

export function ChromeFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/chat")) return null;
  return <SiteFooter />;
}
