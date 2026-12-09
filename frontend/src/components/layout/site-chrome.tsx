"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { useAuthStore } from "@/lib/store/auth";

export function AuthInitializer() {
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const pathname = usePathname();
  const router = useRouter();

  React.useEffect(() => {
    fetchUser();
  }, [fetchUser]);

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
