import { enMessages, type LocaleMessages } from "./en";
import { bnMessages } from "./bn";

export type SupportedLocale = "en" | "bn";

export const DEFAULT_LOCALE: SupportedLocale = "en";

export function parseAcceptLanguage(header?: string | string[]): SupportedLocale {
  if (!header) return DEFAULT_LOCALE;
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw) return DEFAULT_LOCALE;
  const primary = raw.split(",")[0]?.trim().toLowerCase() || "";
  if (primary === "bn" || primary.startsWith("bn-")) {
    return "bn";
  }
  return "en";
}

export function getMessages(locale: SupportedLocale = DEFAULT_LOCALE): LocaleMessages {
  return locale === "bn" ? bnMessages : enMessages;
}

export { enMessages, bnMessages };
export type { LocaleMessages };
