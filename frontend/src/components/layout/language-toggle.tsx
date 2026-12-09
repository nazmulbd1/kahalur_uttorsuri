"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store/auth";
import { updateProfile } from "@/lib/api/auth";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils/cn";

export function LanguageToggle({
  className,
  fullWidth = false,
}: {
  className?: string;
  fullWidth?: boolean;
}) {
  const locale = useLocale() as Locale;
  const t = useTranslations("common");
  const router = useRouter();
  const { isAuthenticated, user, setUser } = useAuthStore();
  const [switching, setSwitching] = React.useState(false);

  const nextLocale: Locale = locale === "en" ? "bn" : "en";

  const handleToggle = async () => {
    if (switching) return;
    setSwitching(true);

    document.documentElement.classList.add("locale-switching");
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
    document.documentElement.lang = nextLocale;

    if (isAuthenticated && user) {
      updateProfile({ preferredLang: nextLocale })
        .then((res) => {
          if (res?.success && res.data) {
            setUser(res.data);
          }
        })
        .catch(() => undefined);
    }

    router.refresh();
    setTimeout(() => {
      document.documentElement.classList.remove("locale-switching");
      setSwitching(false);
    }, 220);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleToggle}
      disabled={switching}
      aria-label={t("switchLanguageAria")}
      className={cn(
        "gap-1.5 font-semibold",
        fullWidth && "w-full justify-center",
        className
      )}
    >
      <Globe className="h-4 w-4 shrink-0 text-primary" />
      <span>{t("switchToLanguage")}</span>
    </Button>
  );
}
