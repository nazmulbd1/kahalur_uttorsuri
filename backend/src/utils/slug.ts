import slugify from "slugify";
import type { Model } from "mongoose";
import type { LocalizedText } from "./localized";

/**
 * ইংরেজি শিরোনাম থাকলে তা থেকে, নইলে বাংলা শিরোনাম থেকে ইউনিক স্লাগ তৈরি করে।
 */
export function createBaseSlug(input: string | Partial<LocalizedText>): string {
  const source =
    typeof input === "string"
      ? input
      : input.en?.trim() || input.bn?.trim() || "";

  const ascii = slugify(source, { lower: true, strict: true, trim: true });
  if (ascii && ascii.length >= 2) {
    return ascii;
  }
  const unicodeSlug = source
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return unicodeSlug || `post-${Date.now()}`;
}

export async function generateUniqueSlug<T>(
  model: Model<T>,
  title: string | Partial<LocalizedText>,
  excludeId?: string
): Promise<string> {
  const base = createBaseSlug(title);
  let candidate = base;
  let counter = 1;

  while (true) {
    const query: Record<string, unknown> = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const existing = await model.exists(query);
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}
