"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";

export interface CountBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  count: number;
  /** "অনুরোধ" বা পেন্ডিং ট্যাবের জন্য: ০-এর বেশি হলে লাল ব্যাজ + হালকা pulse, ০ হলে ধূসর */
  alertWhenPositive?: boolean;
  /** "tab" (TabsTrigger-এর ভেতর) অথবা "solid" (ট্যাবের বাইরে সাধারণ কাউন্ট) */
  mode?: "tab" | "solid";
}

export function CountBadge({
  count,
  alertWhenPositive = false,
  mode = "tab",
  className,
  ...props
}: CountBadgeProps) {
  const locale = useLocale() as Locale;
  let colorClasses = "";

  if (alertWhenPositive) {
    colorClasses =
      count > 0
        ? "bg-[#E11D1D] text-white animate-gentle-pulse shadow-sm"
        : "bg-slate-300 text-slate-800 dark:bg-white/15 dark:text-slate-200";
  } else if (mode === "solid") {
    colorClasses =
      count > 0
        ? "bg-[#1F2A8A] text-white shadow-sm dark:bg-[#4f5bd5]"
        : "bg-slate-300 text-slate-800 dark:bg-white/15 dark:text-slate-200";
  } else {
    colorClasses =
      "bg-slate-300 text-slate-900 dark:bg-white/15 dark:text-white group-data-[state=active]:bg-[#1F2A8A] group-data-[state=active]:text-white group-data-[state=active]:shadow-sm dark:group-data-[state=active]:bg-[#4f5bd5] dark:group-data-[state=active]:text-white";
  }

  return (
    <span
      className={cn(
        "inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-full px-1.5 text-[14px] font-bold leading-none tabular-nums transition-colors",
        colorClasses,
        className
      )}
      {...props}
    >
      {formatNumber(count, locale)}
    </span>
  );
}
