import { z } from "zod";
import { getMessages, type SupportedLocale } from "../locales";
import {
  createLocalizedFieldSchema,
  createOptionalLocalizedFieldSchema,
} from "../utils/localized";

const optionalStringOrArray = z
  .union([z.string(), z.array(z.string())])
  .optional();

export function createCreatePostSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    title: createLocalizedFieldSchema({
      minLen: 3,
      maxLen: 250,
      requiredMessage: v.postTitleRequired,
    }),
    category: z.string().trim().min(1, v.postCategoryRequired),
    eventDate: z.string().trim().min(1, v.postEventDateRequired),
    content: createLocalizedFieldSchema({
      minLen: 10,
      stripHtmlForMin: true,
      requiredMessage: v.postContentRequired,
    }),
    excerpt: createOptionalLocalizedFieldSchema(400),
    status: z.enum(["draft", "published", "hidden"]).default("draft"),
    coverIndex: z.coerce.number().int().min(0).optional(),
    coverPublicId: z.string().trim().optional(),
    imageOrder: optionalStringOrArray,
    imageMeta: z.string().optional(),
  });
}

export function createUpdatePostSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    title: createLocalizedFieldSchema({
      minLen: 3,
      maxLen: 250,
      requiredMessage: v.postTitleRequired,
    }).optional(),
    category: z.string().trim().min(1, v.postCategoryRequired).optional(),
    eventDate: z.string().trim().optional(),
    content: createLocalizedFieldSchema({
      minLen: 10,
      stripHtmlForMin: true,
      requiredMessage: v.postContentRequired,
    }).optional(),
    excerpt: createOptionalLocalizedFieldSchema(400),
    status: z.enum(["draft", "published", "hidden"]).optional(),
    coverIndex: z.coerce.number().int().min(0).optional(),
    coverPublicId: z.string().trim().optional(),
    existingImages: optionalStringOrArray,
    removeImageIds: optionalStringOrArray,
    imageOrder: optionalStringOrArray,
    imageMeta: z.string().optional(),
  });
}
