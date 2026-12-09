"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, RotateCcw, LogOut } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth";
import { restoreAccount } from "@/lib/api/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/utils/format";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

export default function AccountDeletionPendingPage() {
  const router = useRouter();
  const locale = useLocale() as Locale;
  const t = useTranslations("auth.deletionPending");
  const { user, loading, fetchUser, setUser, logout } = useAuthStore();
  const [restoring, setRestoring] = React.useState(false);

  React.useEffect(() => {
    if (!user && !loading) {
      fetchUser();
    }
  }, [user, loading, fetchUser]);

  React.useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.status === "approved") {
      router.replace("/profile");
    }
  }, [user, loading, router]);

  if (loading || !user || user.status !== "deletion_requested") {
    return (
      <div className="container mx-auto max-w-lg px-4 py-20">
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const res = await restoreAccount();
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        toast.success(t("restoreSuccess"));
        router.replace("/profile");
      } else {
        toast.error(res.message || t("restoreFailed"));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("restoreFailed"));
    } finally {
      setRestoring(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="container mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20">
      <Card className="w-full border-red-500/40">
        <CardContent className="p-8 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
            <AlertTriangle className="h-10 w-10" />
          </div>
          <Badge variant="accent" className="mb-3">
            {t("badge")}
          </Badge>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {t("desc")}
          </p>

          {(user.deletionRequestedAt || user.deletionReason) && (
            <div className="mt-5 space-y-1.5 rounded-xl bg-muted/60 p-4 text-left text-xs">
              {user.deletionRequestedAt && (
                <p>
                  <span className="font-semibold text-foreground">
                    {t("requestedAtLabel")}{" "}
                  </span>
                  <span className="text-muted-foreground">
                    {formatDate(user.deletionRequestedAt, locale)}
                  </span>
                </p>
              )}
              {user.deletionReason && (
                <p>
                  <span className="font-semibold text-foreground">
                    {t("reasonLabel")}{" "}
                  </span>
                  <span className="text-muted-foreground">
                    {user.deletionReason}
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              className="flex-1"
              onClick={handleRestore}
              disabled={restoring}
            >
              <RotateCcw className="h-4 w-4" />
              {restoring ? t("restoring") : t("restoreBtn")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleLogout}
              disabled={restoring}
            >
              <LogOut className="h-4 w-4" />
              {t("logoutBtn")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
