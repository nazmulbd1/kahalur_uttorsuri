import type { Locale } from "@/i18n/config";

export type BilingualObject = {
  en?: string;
  bn?: string;
};

export type LocalizedText = string | BilingualObject | null | undefined;

function tryParseBilingualString(value: string): BilingualObject | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) return null;
  try {
    const parsed = JSON.parse(trimmed);
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      ("en" in parsed || "bn" in parsed)
    ) {
      return parsed as BilingualObject;
    }
  } catch {
    // plain string
  }
  return null;
}

/**
 * Resolves a localized field `{ en, bn }` or plain string for the given locale,
 * falling back to the alternate language if the active locale text is empty.
 */
export function getLocalized(field: LocalizedText, locale: Locale = "en"): string {
  if (!field) return "";
  if (typeof field === "string") {
    const parsed = tryParseBilingualString(field);
    if (!parsed) return field;
    const preferred = parsed[locale]?.trim();
    if (preferred) return preferred;
    const fallbackKey: Locale = locale === "bn" ? "en" : "bn";
    return parsed[fallbackKey]?.trim() || "";
  }
  const preferred = field[locale]?.trim();
  if (preferred) return preferred;
  const fallbackKey: Locale = locale === "bn" ? "en" : "bn";
  return field[fallbackKey]?.trim() || "";
}

/** Normalizes either a string or `{ en, bn }` object into `{ en, bn }` for editing forms */
export function toBilingualObject(
  field: LocalizedText,
  defaultTarget: Locale = "bn"
): { en: string; bn: string } {
  if (!field) return { en: "", bn: "" };
  if (typeof field === "string") {
    const parsed = tryParseBilingualString(field);
    if (parsed) {
      return { en: parsed.en ?? "", bn: parsed.bn ?? "" };
    }
    return defaultTarget === "en" ? { en: field, bn: "" } : { en: "", bn: field };
  }
  return {
    en: field.en ?? "",
    bn: field.bn ?? "",
  };
}
