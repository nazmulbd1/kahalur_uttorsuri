import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.deletionPending");
  return {
    title: t("requestedTitle"),
    description: t("requestedDesc"),
    robots: { index: false, follow: false },
  };
}

export default function AccountDeletionRequestedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
