import * as React from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AdminShell } from "@/components/layout/admin-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["admin", "moderator"]}>
      <AdminShell>{children}</AdminShell>
    </AuthGuard>
  );
}
