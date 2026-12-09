import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, Home, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("join");
  return {
    title: t("successMetaTitle"),
    description: t("successMetaDescription"),
  };
}

export default async function JoinSuccessPage() {
  const t = await getTranslations("join.success");

  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-success/10">
        <CheckCircle2 className="h-14 w-14 text-success" />
      </div>
      <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">
        {t("desc")}
      </p>

      <div className="mt-8 w-full rounded-2xl border border-border bg-card p-6 text-left">
        <h3 className="mb-3 flex items-center gap-2 font-bold">
          <Mail className="h-5 w-5 text-primary" />
          {t("nextStepsTitle")}
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <span className="text-primary">{t("step1")}</span>
            {t("step1Desc")}
          </li>
          <li className="flex gap-2">
            <span className="text-primary">{t("step2")}</span>
            {t("step2Desc")}
          </li>
          <li className="flex gap-2">
            <span className="text-primary">{t("step3")}</span>
            {t("step3Desc")}
          </li>
        </ul>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/">
            <Home className="h-5 w-5" /> {t("backHome")}
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">{t("login")}</Link>
        </Button>
      </div>
    </div>
  );
}
