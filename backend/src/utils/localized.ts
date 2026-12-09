import { z } from "zod";

export interface LocalizedText {
  en: string;
  bn: string;
}

const BENGALI_REGEX = /[\u0980-\u09FF]/;

/** Normalizes object, JSON string, or plain string into `{ en, bn }`. */
export function normalizeLocalizedText(input: unknown): LocalizedText {
  if (!input) return { en: "", bn: "" };

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          return {
            en: typeof parsed.en === "string" ? parsed.en.trim() : "",
            bn: typeof parsed.bn === "string" ? parsed.bn.trim() : "",
          };
        }
      } catch {
        // treat as plain string
      }
    }
    return BENGALI_REGEX.test(trimmed)
      ? { en: "", bn: trimmed }
      : { en: trimmed, bn: "" };
  }

  if (typeof input === "object" && !Array.isArray(input)) {
    const obj = input as Record<string, unknown>;
    return {
      en: typeof obj.en === "string" ? obj.en.trim() : "",
      bn: typeof obj.bn === "string" ? obj.bn.trim() : "",
    };
  }

  return { en: "", bn: "" };
}

export function stripHtmlPlain(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

export function createLocalizedFieldSchema(options: {
  minLen?: number;
  maxLen?: number;
  stripHtmlForMin?: boolean;
  requiredMessage: string;
}) {
  const { minLen = 1, maxLen, stripHtmlForMin = false, requiredMessage } = options;

  return z
    .any()
    .transform((val) => normalizeLocalizedText(val))
    .refine(
      (val) => {
        const enLen = stripHtmlForMin ? stripHtmlPlain(val.en).length : val.en.length;
        const bnLen = stripHtmlForMin ? stripHtmlPlain(val.bn).length : val.bn.length;
        return enLen >= minLen || bnLen >= minLen;
      },
      { message: requiredMessage }
    )
    .refine(
      (val) => {
        if (!maxLen) return true;
        return val.en.length <= maxLen && val.bn.length <= maxLen;
      },
      { message: requiredMessage }
    );
}

export function createOptionalLocalizedFieldSchema(maxLen?: number) {
  return z
    .any()
    .optional()
    .transform((val) => (val === undefined ? undefined : normalizeLocalizedText(val)))
    .refine(
      (val) => {
        if (!val || !maxLen) return true;
        return val.en.length <= maxLen && val.bn.length <= maxLen;
      },
      { message: "Value exceeds maximum allowed length" }
    );
}
