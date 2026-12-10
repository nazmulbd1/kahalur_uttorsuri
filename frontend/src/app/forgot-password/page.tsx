"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  KeyRound,
  MailCheck,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  ArrowLeft,
  Eye,
  EyeOff,
} from "lucide-react";
import { forgotPassword, resetPassword } from "@/lib/api/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNumber, toEnDigits } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

// Backend-এর সাথে মিলিয়ে: ৩ মিনিট OTP মেয়াদ ও ৩ মিনিট resend cooldown
const OTP_TTL_SECONDS = 180;
const RESEND_COOLDOWN_SECONDS = 180;

type ErrorKind = "wrong" | "expired" | "too_many" | "cooldown" | "generic";
type Step = "request" | "reset" | "done";

function classifyError(message: string): ErrorKind {
  if (
    message.includes("৫ বার") ||
    message.includes("বাতিল") ||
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
  if (
    message.includes("ভুল") ||
    message.toLowerCase().includes("invalid") ||
    message.toLowerCase().includes("wrong")
  ) {
    return "wrong";
  }
  return "generic";
}

export default function ForgotPasswordPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("auth.forgot");
  const router = useRouter();

  const [step, setStep] = React.useState<Step>("request");
  const [email, setEmail] = React.useState("");
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [otpSecondsLeft, setOtpSecondsLeft] = React.useState(OTP_TTL_SECONDS);
  const [cooldown, setCooldown] = React.useState(0);
  const [errorState, setErrorState] = React.useState<{
    kind: ErrorKind;
    message: string;
  } | null>(null);

  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (step !== "reset") return;
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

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
      inputRefs.current[Math.min(index + clean.length, 5)]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setErrorState(null);
    if (index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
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
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setErrorState(null);
    inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  // ধাপ ১: ইমেইলে রিসেট কোড পাঠানো
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error(t("errors.missingEmail"));
      return;
    }

    setSending(true);
    setErrorState(null);
    try {
      const res = await forgotPassword(trimmed);
      const data = (res.data || {}) as {
        cooldownSeconds?: number;
        expiresInSeconds?: number;
      };
      setOtpSecondsLeft(data.expiresInSeconds || OTP_TTL_SECONDS);
      setCooldown(data.cooldownSeconds || RESEND_COOLDOWN_SECONDS);
      setDigits(["", "", "", "", "", ""]);
      setStep("reset");
      toast.success(res.message || t("toasts.sent"));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err: any) {
      const msg = err?.response?.data?.message || t("errors.resendFailed");
      const kind = classifyError(msg);
      setErrorState({ kind, message: msg });
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  // ধাপ ২: কোড যাচাই করে নতুন পাসওয়ার্ড সেট
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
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
    if (newPassword.length < 6) {
      const msg = t("errors.passwordMin");
      setErrorState({ kind: "generic", message: msg });
      toast.error(msg);
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = t("errors.passMismatch");
      setErrorState({ kind: "generic", message: msg });
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    setErrorState(null);
    try {
      const res = await resetPassword(email.trim(), otpCode, newPassword);
      if (res.success) {
        toast.success(res.message || t("toasts.resetSuccess"));
        setStep("done");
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
    setSending(true);
    setErrorState(null);
    try {
      const res = await forgotPassword(email.trim());
      const data = (res.data || {}) as {
        cooldownSeconds?: number;
        expiresInSeconds?: number;
      };
      toast.success(res.message || t("toasts.resent"));
      setCooldown(data.cooldownSeconds || RESEND_COOLDOWN_SECONDS);
      setOtpSecondsLeft(data.expiresInSeconds || OTP_TTL_SECONDS);
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      const msg = err?.response?.data?.message || t("errors.resendFailed");
      setErrorState({ kind: classifyError(msg), message: msg });
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  // ধাপ ৩: সফল
  if (step === "done") {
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
        <p className="mt-4 text-lg text-muted-foreground">{t("successDesc")}</p>
        <div className="mt-8">
          <Button size="lg" onClick={() => router.push("/login")}>
            <KeyRound className="h-5 w-5" /> {t("goLogin")}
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
          {step === "reset" ? (
            <MailCheck className="h-8 w-8" />
          ) : (
            <KeyRound className="h-8 w-8" />
          )}
        </div>
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        {step === "reset" ? (
          <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>
              {t("sentTo")} <strong className="text-foreground">{email}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep("request");
                setErrorState(null);
              }}
              className="text-xs font-medium text-primary hover:underline"
              aria-label={t("emailChangeAria")}
            >
              {t("emailChange")}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
        )}
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          {step === "request" ? (
            <form onSubmit={handleSendCode} className="space-y-5">
              <div>
                <Label htmlFor="forgot-email">{t("emailLabel")}</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  placeholder={t("emailPlaceholder")}
                  className="mt-1.5"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {errorState && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-accent/30 bg-accent/10 p-3.5 text-sm text-accent"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed">{errorState.message}</p>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={sending}>
                <MailCheck className="h-4 w-4" />
                {sending ? t("sending") : t("sendBtn")}
              </Button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {t("backToLogin")}
              </Link>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-6">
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

              {/* New password */}
              <div>
                <Label htmlFor="new-password">{t("newPassword")}</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="confirm-password">{t("confirmPassword")}</Label>
                <Input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="mt-1.5"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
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
                disabled={
                  submitting || isExpired || isBlockedByAttempts || otpCode.length < 6
                }
              >
                <ShieldCheck className="h-4 w-4" />
                {submitting ? t("resetting") : t("resetBtn")}
              </Button>
            </form>
          )}

          {step === "reset" && (
            <div className="mt-6 flex flex-col items-center gap-3 border-t border-border pt-5 text-center">
              <p className="text-xs text-muted-foreground">{t("didNotReceive")}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sending || cooldown > 0}
                onClick={handleResend}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", sending && "animate-spin")} />
                {cooldown > 0
                  ? t("resendWait", { seconds: formatNumber(cooldown, locale) })
                  : sending
                  ? t("sendingCode")
                  : t("resendBtn")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
