"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  MailCheck,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Home,
  LogIn,
  Edit3,
} from "lucide-react";
import { verifyEmail, resendOtp } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, toEnDigits } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// Backend-এর সাথে মিলিয়ে: OTP মেয়াদ ৩ মিনিট ও resend cooldown ৩ মিনিট
const OTP_TTL_SECONDS = 180;
const RESEND_COOLDOWN_SECONDS = 180;

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return trimmed;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

type ErrorKind = "wrong" | "expired" | "too_many" | "cooldown" | "generic";

function classifyError(message: string): ErrorKind {
  if (
    message.includes("৫ বার") ||
    message.includes("বাতিল") ||
    message.includes("সীমা") ||
    message.toLowerCase().includes("too many")
  ) {
    return "too_many";
  }
  if (message.includes("মেয়াদ") || message.toLowerCase().includes("expir")) {
    return "expired";
  }
  if (
    message.includes("অপেক্ষা") ||
    message.includes("সেকেন্ড") ||
    message.toLowerCase().includes("wait")
  ) {
    return "cooldown";
  }
  if (message.includes("ভুল") || message.toLowerCase().includes("invalid") || message.toLowerCase().includes("wrong")) {
    return "wrong";
  }
  return "generic";
}

function VerifyEmailContent() {
  const locale = useLocale() as Locale;
  const t = useTranslations("auth.verify");
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const canResendImmediately = searchParams.get("retry") === "1";

  const [email, setEmail] = React.useState(initialEmail);
  const [editingEmail, setEditingEmail] = React.useState(!initialEmail);
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [submitting, setSubmitting] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = React.useState(false);
  const [errorState, setErrorState] = React.useState<{
    kind: ErrorKind;
    message: string;
  } | null>(null);

  const [otpSecondsLeft, setOtpSecondsLeft] = React.useState(OTP_TTL_SECONDS);
  const [cooldown, setCooldown] = React.useState(
    initialEmail && !canResendImmediately ? RESEND_COOLDOWN_SECONDS : 0
  );

  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (verifiedSuccess) return;
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [verifiedSuccess]);

  React.useEffect(() => {
    if (initialEmail) {
      inputRefs.current[0]?.focus();
    }
  }, [initialEmail]);

  const formatCountdown = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${formatNumber(String(m).padStart(2, "0"), locale)}:${formatNumber(
      String(s).padStart(2, "0"),
      locale
    )}`;
  };

  const otpCode = digits.join("");
  const isExpired = otpSecondsLeft === 0;
  const isBlockedByAttempts = errorState?.kind === "too_many";

  const handleDigitChange = (index: number, rawValue: string) => {
    // Always auto-convert Bengali digits (০-৯) to English ASCII digits (0-9)
    const clean = toEnDigits(rawValue).replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6 - index && i < clean.length; i++) {
        next[index + i] = clean[i];
      }
      setDigits(next);
      setErrorState(null);
      const focusIdx = Math.min(index + clean.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setErrorState(null);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = toEnDigits(e.clipboardData.getData("text"))
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    setErrorState(null);
    inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error(t("errors.missingEmail"));
      setEditingEmail(true);
      return;
    }
    if (isExpired) {
      const msg = t("errors.expiredMsg");
      setErrorState({ kind: "expired", message: msg });
      toast.error(msg);
      return;
    }
    if (!/^\d{6}$/.test(otpCode)) {
      const msg = t("errors.incompleteOtp");
      setErrorState({ kind: "wrong", message: msg });
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    setErrorState(null);
    try {
      const res = await verifyEmail(email.trim(), otpCode);
      if (res.success) {
        toast.success(res.message || t("toasts.verified"));
        setVerifiedSuccess(true);
      } else {
        const msg = res.message || t("errors.failed");
        setErrorState({ kind: classifyError(msg), message: msg });
        toast.error(msg);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || t("errors.invalidOrExpired");
      const kind = classifyError(msg);
      setErrorState({ kind, message: msg });
      if (kind === "wrong" || kind === "too_many") {
        setDigits(["", "", "", "", "", ""]);
        inputRefs.current[0]?.focus();
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error(t("errors.enterEmailFirst"));
      setEditingEmail(true);
      return;
    }
    setResending(true);
    setErrorState(null);
    try {
      const res = await resendOtp(email.trim());
      toast.success(res.message || t("toasts.resent"));
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setOtpSecondsLeft(OTP_TTL_SECONDS);
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t("errors.resendFailed");
      setErrorState({ kind: classifyError(msg), message: msg });
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  if (verifiedSuccess) {
    return (
      <div className="container mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-14 w-14" />
        </div>
        <Badge variant="success" className="mb-3">
          {t("successBadge")}
        </Badge>
        <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">
          {t("successTitle")}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {t("successDesc")}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/">
              <Home className="h-5 w-5" /> {t("backHome")}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">
              <LogIn className="h-5 w-5" /> {t("goLogin")}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:py-20">
      <div className="mb-8 text-center">
        <Badge variant="muted" className="mb-3">
          {t("badge")}
        </Badge>
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold">{t("title")}</h1>

        {email && !editingEmail ? (
          <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>
              {t("sentTo")}{" "}
              <strong className="text-foreground">{maskEmail(email)}</strong>
            </span>
            <button
              type="button"
              onClick={() => setEditingEmail(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              aria-label={t("emailChangeAria")}
            >
              <Edit3 className="h-3 w-3" /> {t("emailChange")}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        )}
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleVerify} className="space-y-6">
            {(editingEmail || !email) && (
              <div>
                <Label htmlFor="verify-email">{t("emailLabel")}</Label>
                <Input
                  id="verify-email"
                  type="email"
                  placeholder={t("emailPlaceholder")}
                  className="mt-1.5"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            )}

            {/* 6-box OTP input */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label>{t("otpLabel")}</Label>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-xs font-semibold",
                    isExpired ? "text-accent" : "text-success"
                  )}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {isExpired
                    ? t("expired")
                    : t("timeRemaining", { time: formatCountdown(otpSecondsLeft) })}
                </span>
              </div>

              <div
                className="grid grid-cols-6 gap-2 sm:gap-2.5"
                role="group"
                aria-label={t("otpGroupAria")}
              >
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    maxLength={6}
                    value={digit}
                    disabled={submitting || isBlockedByAttempts}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    aria-label={t("otpDigitAria", {
                      index: formatNumber(index + 1, locale),
                    })}
                    className={cn(
                      "h-12 w-full rounded-xl border bg-background text-center text-xl font-bold text-foreground shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 sm:h-14 sm:text-2xl",
                      errorState
                        ? "border-accent focus:border-accent focus:ring-accent/25"
                        : digit
                        ? "border-primary"
                        : "border-border"
                    )}
                  />
                ))}
              </div>

              {USE_MOCK && (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  {t("mockHint")}
                </p>
              )}
            </div>

            {errorState && (
              <div
                role="alert"
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3.5 text-sm",
                  errorState.kind === "expired" || errorState.kind === "cooldown"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    : "border-accent/30 bg-accent/10 text-accent"
                )}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    {errorState.kind === "too_many"
                      ? t("errors.tooManyTitle")
                      : errorState.kind === "expired"
                      ? t("errors.expiredTitle")
                      : errorState.kind === "wrong"
                      ? t("errors.wrongTitle")
                      : errorState.kind === "cooldown"
                      ? t("errors.cooldownTitle")
                      : t("errors.genericTitle")}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                    {errorState.message}
                  </p>
                </div>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || isExpired || isBlockedByAttempts || otpCode.length < 6}
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting ? t("verifying") : t("verifyBtn")}
            </Button>
          </form>

          <div className="mt-6 flex flex-col items-center gap-3 border-t border-border pt-5 text-center">
            <p className="text-xs text-muted-foreground">
              {t("didNotReceive")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resending || cooldown > 0}
              onClick={handleResend}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", resending && "animate-spin")} />
              {cooldown > 0
                ? t("resendWait", { seconds: formatNumber(cooldown, locale) })
                : resending
                ? t("sendingCode")
                : t("resendBtn")}
            </Button>
            <Link
              href="/login"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("backToLogin")}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-md px-4 py-20">
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
