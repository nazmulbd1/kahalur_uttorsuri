"use client";

import * as React from "react";
import Link from "next/link";
import { useAuthStore } from "@/lib/store/auth";

interface AccountJoinLinkProps {
  href?: string;
  className?: string;
  children: React.ReactNode;
}

export function AccountJoinLink({
  href = "/join",
  className,
  children,
}: AccountJoinLinkProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (isAuthenticated) return null;

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
