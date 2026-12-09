/**
 * Backward-compatible wrapper around locale-aware formatting utilities.
 */
import {
  formatDate,
  formatTime,
  timeAgo,
  toBnDigits,
  toEnDigits,
  formatNumber,
  formatMonthName,
} from "./format";

export {
  formatDate,
  formatTime,
  timeAgo,
  formatNumber,
  formatMonthName,
  toEnDigits,
  toBnDigits,
};

export function toBnNumber(num: number | string): string {
  return toBnDigits(num);
}

export function formatBnDate(date: string | Date): string {
  return formatDate(date, "bn");
}

export function formatBnTime(date: string | Date): string {
  return formatTime(date, "bn");
}

export function timeAgoBn(date: string | Date): string {
  return timeAgo(date, "bn");
}
