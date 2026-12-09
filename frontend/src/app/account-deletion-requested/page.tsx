"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CheckCircle2, Home, LogIn } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AccountDeletionRequestedPage() {
  const t = useTranslations("auth.deletionPending");

  return (
    <div className="container mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20">
      <Card className="w-full">
        <CardContent className="p-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <Badge variant="secondary" className="mb-3">
            {t("requestedBadge")}
          </Badge>
          <h1 className="text-2xl font-bold">{t("requestedTitle")}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {t("requestedDesc")}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button asChild className="flex-1">
              <Link href="/login">
                <LogIn className="h-4 w-4" />
                {t("goLogin")}
              </Link>
            </Button>
            <Button asChild variant="outline" className="flex-1">
              <Link href="/">
                <Home className="h-4 w-4" />
                {t("goHome")}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
