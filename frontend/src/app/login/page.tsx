"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { LogIn, AlertTriangle, XCircle } from "lucide-react";
import { useAuthStore } from "@/lib/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toEnDigits } from "@/lib/utils/format";
import { toast } from "sonner";
import type { User } from "@/types";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

function LoginContent() {
  const router = useRouter();
  const t = useTranslations("auth.login");
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const { login, user, isAuthenticated, logout } = useAuthStore();
  const [submittedUser, setSubmittedUser] = React.useState<User | null>(null);
  const [needsVerifyEmail, setNeedsVerifyEmail] = React.useState(false);

  const demoAccounts = [
    { label: t("demoAccounts.admin"), identifier: "nazmulsheikhnahid@gmail.com" },
    { label: t("demoAccounts.moderator"), identifier: "rafiq@example.com" },
    { label: t("demoAccounts.memberChatApproved"), identifier: "sohel@example.com" },
    { label: t("demoAccounts.memberChatNone"), identifier: "kamal@example.com" },
    { label: t("demoAccounts.memberChatPending"), identifier: "nur@example.com" },
    { label: t("demoAccounts.memberChatRemoved"), identifier: "babul@example.com" },
    { label: t("demoAccounts.unverified"), identifier: "unverified@example.com" },
    { label: t("demoAccounts.pending"), identifier: "jamal@example.com" },
    { label: t("demoAccounts.rejected"), identifier: "tarek@example.com" },
  ];

  const schema = React.useMemo(
    () =>
      z.object({
        identifier: z.string().min(2, t("validation.identifierRequired")),
        password: z.string().min(6, t("validation.passwordMin")),
      }),
    [t]
  );

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const idReg = register("identifier");

  React.useEffect(() => {
    if (user?.status === "deletion_requested") {
      router.replace("/account-deletion-pending");
      return;
    }
    if (isAuthenticated && user && user.status === "approved") {
      if (redirectTo && redirectTo.startsWith("/")) {
        router.replace(redirectTo);
      } else if (user.role === "admin") {
        router.replace("/admin");
      } else if (user.role === "moderator") {
        router.replace("/admin/posts");
      } else {
        router.replace("/profile");
      }
    }
  }, [isAuthenticated, user, redirectTo, router]);

  const onSubmit = async (data: FormValues) => {
    try {
      const normalizedId = toEnDigits(data.identifier);
      const result = await login(normalizedId, data.password);
      if (result.success) {
        const currentUser = useAuthStore.getState().user;
        if (
          result.code === "DELETION_PENDING" ||
          currentUser?.status === "deletion_requested"
        ) {
          router.replace("/account-deletion-pending");
          return;
        }
        setSubmittedUser(currentUser);

        if (currentUser?.status === "pending") {
          toast.info(t("toasts.pending"));
          return;
        }
        if (currentUser?.status === "rejected") {
          toast.error(t("toasts.rejected"));
          return;
        }
        if (currentUser?.status === "suspended") {
          toast.error(t("toasts.suspended"));
          return;
        }

        toast.success(t("toasts.success"));
        if (redirectTo && redirectTo.startsWith("/")) {
          router.push(redirectTo);
        } else if (currentUser?.role === "admin") {
          router.push("/admin");
        } else if (currentUser?.role === "moderator") {
          router.push("/admin/posts");
        } else {
          router.push("/profile");
        }
      } else {
        toast.error(result.message || t("toasts.failed"));
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || t("toasts.failed");
      const status = err?.response?.status;
      const errData = err?.response?.data?.data;
      if (
        status === 403 &&
        (errData?.emailVerified === false || msg.includes("যাচাই") || msg.toLowerCase().includes("verif"))
      ) {
        setNeedsVerifyEmail(true);
        toast.info(t("toasts.verifyRedirect"));
        const targetEmail =
          errData?.email ||
          (data.identifier.includes("@") ? data.identifier.trim() : "");
        router.push(
          targetEmail
            ? `/verify-email?email=${encodeURIComponent(targetEmail)}`
            : "/verify-email"
        );
        return;
      }
      toast.error(msg);
    }
  };

  if (submittedUser && submittedUser.status !== "approved") {
    const statusConfig = {
      pending: {
        icon: AlertTriangle,
        color: "#F59E0B",
        title: t("status.pendingTitle"),
        desc: t("status.pendingDesc"),
      },
      rejected: {
        icon: XCircle,
        color: "#E11D1D",
        title: t("status.rejectedTitle"),
        desc: submittedUser.rejectReason
          ? t("status.rejectedReason", { reason: submittedUser.rejectReason })
          : t("status.rejectedFallback"),
      },
      suspended: {
        icon: XCircle,
        color: "#E11D1D",
        title: t("status.suspendedTitle"),
        desc: t("status.suspendedDesc"),
      },
    };
    const cfg = statusConfig[submittedUser.status as keyof typeof statusConfig];
    const Icon = cfg.icon;

    return (
      <div className="container mx-auto flex max-w-md flex-col items-center justify-center px-4 py-20">
        <Card className="w-full">
          <CardContent className="p-8 text-center">
            <div
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full"
              style={{ backgroundColor: `${cfg.color}15`, color: cfg.color }}
            >
              <Icon className="h-10 w-10" />
            </div>
            <h1 className="text-2xl font-bold">{cfg.title}</h1>
            <p className="mt-3 text-muted-foreground">{cfg.desc}</p>
            <div className="mt-6 flex flex-col gap-2">
              <Button
                className="w-full"
                variant="outline"
                onClick={() => {
                  setSubmittedUser(null);
                  logout();
                }}
              >
                {t("status.tryAnother")}
              </Button>
              <Button asChild variant="ghost" className="w-full">
                <Link href="/contact">{t("status.contact")}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:py-20">
      <div className="mb-8 text-center">
        <Badge variant="muted" className="mb-3">{t("badge")}</Badge>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <Label htmlFor="identifier">{t("identifierLabel")}</Label>
              <Input
                id="identifier"
                placeholder={t("identifierPlaceholder")}
                className="mt-1.5"
                {...idReg}
                onChange={(e) => {
                  const converted = toEnDigits(e.target.value);
                  e.target.value = converted;
                  idReg.onChange(e);
                  setValue("identifier", converted, { shouldValidate: true });
                }}
              />
              {errors.identifier && (
                <p className="mt-1 text-xs text-accent">{errors.identifier.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="password">{t("passwordLabel")}</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="mt-1.5"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-accent">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <LogIn className="h-4 w-4" />
              {isSubmitting ? t("submitting") : t("submit")}
            </Button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm text-muted-foreground">
            {needsVerifyEmail && (
              <div>
                <Link
                  href="/verify-email"
                  className="font-semibold text-accent hover:underline"
                >
                  {t("verifyLink")}
                </Link>
              </div>
            )}
            {!isAuthenticated && (
              <div>
              {t("noAccount")}{" "}
              <Link href="/join" className="font-semibold text-primary hover:underline">
                {t("joinLink")}
              </Link>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {USE_MOCK && (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/60 p-4">
          <p className="mb-2.5 text-xs font-semibold text-muted-foreground">
            {t("demoTitle")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {demoAccounts.map((acc) => (
              <button
                key={acc.identifier}
                type="button"
                onClick={() => {
                  setValue("identifier", acc.identifier, { shouldValidate: true });
                  setValue("password", "123456", { shouldValidate: true });
                }}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-md px-4 py-20">
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
