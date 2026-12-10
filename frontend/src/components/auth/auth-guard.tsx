"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/store/auth";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/types";

interface AuthGuardProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  allowedRoles?: UserRole[];
}

export function AuthGuard({
  children,
  requireAdmin = false,
  allowedRoles,
}: AuthGuardProps) {
  const { user, isAuthenticated, loading, transientError, fetchUser } =
    useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = React.useState(false);

  React.useEffect(() => {
    if (!isAuthenticated) {
      fetchUser();
    }
  }, [isAuthenticated, fetchUser]);

  React.useEffect(() => {
    if (loading) return;
    if (user?.status === "deletion_requested") {
      router.replace("/account-deletion-pending");
      return;
    }
    if (transientError && !user) {
      // সাময়িক নেটওয়ার্ক/সার্ভার ওয়েকআপ ত্রুটি: লগআউট না করে পুনরায় চেষ্টা
      const t = setTimeout(() => fetchUser(), 3000);
      return () => clearTimeout(t);
    }
    if (!isAuthenticated || !user || user.status !== "approved") {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }
    if (requireAdmin && user.role !== "admin") {
      router.replace("/profile");
      return;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace("/profile");
      return;
    }
    setChecked(true);
  }, [isAuthenticated, user, loading, requireAdmin, allowedRoles, router, pathname]);

  if (!checked || loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-10 w-48" />
        <div className="mt-6 space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
