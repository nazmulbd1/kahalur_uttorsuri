import type { Locale } from "@/i18n/config";

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export const enMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const bnMonths = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

/** Converts Bengali digits (০-৯) to English ASCII digits (0-9) */
export function toEnDigits(val: number | string): string {
  return String(val).replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
}

/** Converts English digits (0-9) to Bengali digits (০-৯) */
export function toBnDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => bnDigits[parseInt(d, 10)]);
}

/** Formats numbers in the active locale ("0-9" for en, "০-৯" for bn) */
export function formatNumber(num: number | string, locale: Locale = "en"): string {
  const normalized = toEnDigits(num);
  return locale === "bn" ? toBnDigits(normalized) : normalized;
}

/** Returns localized month name for 1-12 */
export function formatMonthName(month: number, locale: Locale = "en"): string {
  const list = locale === "bn" ? bnMonths : enMonths;
  return list[month - 1] ?? "";
}

/** Extracts { year, month, day } in Asia/Dhaka timezone */
export function getDhakaDateParts(
  date: string | Date
): { year: number; month: number; day: number } | null {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(d);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!year || !month || !day) return null;
  return { year, month, day };
}

/** Returns YYYY-MM-DD key in Asia/Dhaka timezone for accurate day comparison */
export function toDhakaDateKey(date: string | Date): string {
  const parts = getDhakaDateParts(date);
  if (!parts) return "";
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day
  ).padStart(2, "0")}`;
}

export function isSameDhakaDay(
  dateA: string | Date,
  dateB: string | Date
): boolean {
  const keyA = toDhakaDateKey(dateA);
  const keyB = toDhakaDateKey(dateB);
  return Boolean(keyA && keyB && keyA === keyB);
}

export function isAfterDhakaDay(
  laterDate: string | Date,
  earlierDate: string | Date
): boolean {
  const laterKey = toDhakaDateKey(laterDate);
  const earlierKey = toDhakaDateKey(earlierDate);
  return Boolean(laterKey && earlierKey && laterKey > earlierKey);
}

/**
 * Formats date in Asia/Dhaka timezone:
 * - en: "12 January 2025"
 * - bn: "১২ জানুয়ারি ২০২৫"
 */
export function formatDate(date: string | Date, locale: Locale = "en"): string {
  const parts = getDhakaDateParts(date);
  if (!parts) return formatNumber(String(date), locale);

  const day = formatNumber(parts.day, locale);
  const month = formatMonthName(parts.month, locale);
  const year = formatNumber(parts.year, locale);
  return `${day} ${month} ${year}`;
}

/** Formats Asia/Dhaka time for en ("3:30 PM") or bn ("বিকাল ৩:৩০") */
export function formatTime(date: string | Date, locale: Locale = "en"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const hour24 = hourRaw === 24 ? 0 : hourRaw;
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const hour12 = hour24 % 12 || 12;

  if (locale === "en") {
    const ampm = hour24 >= 12 ? "PM" : "AM";
    return `${hour12}:${minute} ${ampm}`;
  }

  let period = "রাত";
  if (hour24 >= 4 && hour24 < 6) period = "ভোর";
  else if (hour24 >= 6 && hour24 < 12) period = "সকাল";
  else if (hour24 >= 12 && hour24 < 15) period = "দুপুর";
  else if (hour24 >= 15 && hour24 < 18) period = "বিকাল";
  else if (hour24 >= 18 && hour24 < 20) period = "সন্ধ্যা";

  return `${period} ${toBnDigits(hour12)}:${toBnDigits(minute)}`;
}

/** Formats full date & time in Asia/Dhaka timezone */
export function formatDateTime(
  date: string | Date,
  locale: Locale = "en"
): string {
  const datePart = formatDate(date, locale);
  const timePart = formatTime(date, locale);
  return timePart ? `${datePart}, ${timePart}` : datePart;
}

/** Formats relative time ("Just now" / "এইমাত্র", etc.) */
export function timeAgo(date: string | Date, locale: Locale = "en"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (locale === "en") {
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
    return formatDate(d, "en");
  }

  if (diff < 60) return "এইমাত্র";
  if (diff < 3600) return `${toBnDigits(Math.floor(diff / 60))} মিনিট আগে`;
  if (diff < 86400) return `${toBnDigits(Math.floor(diff / 3600))} ঘণ্টা আগে`;
  if (diff < 2592000) return `${toBnDigits(Math.floor(diff / 86400))} দিন আগে`;
  return formatDate(d, "bn");
}

/** Formats staff presence last active timestamp ("Active 12 min ago" / "Active yesterday") */
export function formatLastActive(
  date: string | Date | null | undefined,
  locale: Locale = "en"
): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  const todayKey = toDhakaDateKey(now);
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayKey = toDhakaDateKey(yesterday);
  const targetKey = toDhakaDateKey(d);

  if (locale === "en") {
    if (diffSec < 60) return "Active just now";
    if (diffSec < 3600) return `Active ${Math.floor(diffSec / 60)} min ago`;
    if (targetKey === todayKey) return `Active ${Math.floor(diffSec / 3600)} hr ago`;
    if (targetKey === yesterdayKey) return "Active yesterday";
    return `Active ${formatDate(d, "en")}`;
  }

  if (diffSec < 60) return "এইমাত্র সক্রিয় ছিলেন";
  if (diffSec < 3600) return `${toBnDigits(Math.floor(diffSec / 60))} মিনিট আগে সক্রিয়`;
  if (targetKey === todayKey) return `${toBnDigits(Math.floor(diffSec / 3600))} ঘণ্টা আগে সক্রিয়`;
  if (targetKey === yesterdayKey) return "গতকাল সক্রিয় ছিলেন";
  return `${formatDate(d, "bn")}-এ সক্রিয়`;
}
