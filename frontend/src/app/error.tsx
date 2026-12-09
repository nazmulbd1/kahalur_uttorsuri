"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errors");

  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-accent/10 text-accent">
        <AlertTriangle className="h-10 w-10" />
      </div>
      <h1 className="text-3xl font-bold text-foreground">{t("errorTitle")}</h1>
      <p className="mt-4 text-muted-foreground">{t("errorDesc")}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset} size="lg">
          <RefreshCw className="h-5 w-5" /> {t("retry")}
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">
            <Home className="h-5 w-5" /> {t("backHome")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
