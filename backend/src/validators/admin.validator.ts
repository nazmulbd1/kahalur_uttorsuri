import { z } from "zod";
import { getMessages, type SupportedLocale } from "../locales";
import {
  createLocalizedFieldSchema,
  createOptionalLocalizedFieldSchema,
} from "../utils/localized";

export function createRejectApplicationSchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    reason: z.string().trim().min(2, v.rejectReasonRequired).max(500),
  });
}

export function createCategorySchema(locale: SupportedLocale = "en") {
  const v = getMessages(locale).validation;
  return z.object({
    name: createLocalizedFieldSchema({
      minLen: 2,
      maxLen: 120,
      requiredMessage: v.categoryNameRequired,
    }),
    slug: z.string().trim().optional(),
    description: createOptionalLocalizedFieldSchema(500),
    color: z.string().trim().max(30).optional(),
  });
}

export function createUpdateCategorySchema(locale: SupportedLocale = "en") {
  return createCategorySchema(locale).partial();
}

export function createUpdateSettingsSchema(_locale: SupportedLocale = "en") {
  return z.object({
    organizationName: createOptionalLocalizedFieldSchema(),
    orgName: createOptionalLocalizedFieldSchema(),
    tagline: createOptionalLocalizedFieldSchema(),
    description: createOptionalLocalizedFieldSchema(),
    about: createOptionalLocalizedFieldSchema(),
    mission: createOptionalLocalizedFieldSchema(),
    vision: createOptionalLocalizedFieldSchema(),
    foundedYear: z.string().trim().optional(),
    heroTitle: createOptionalLocalizedFieldSchema(),
    heroText: createOptionalLocalizedFieldSchema(),
    heroSubtitle: createOptionalLocalizedFieldSchema(),
    phone: z.string().trim().optional(),
    email: z.string().trim().optional(),
    address: createOptionalLocalizedFieldSchema(),
    mapEmbed: z.string().trim().optional(),
    facebookGroup: z.string().trim().optional(),
    facebookPage: z.string().trim().optional(),
    youtube: z.string().trim().optional(),
    contact: z
      .object({
        phone: z.string().trim().optional(),
        email: z.string().trim().optional(),
        address: createOptionalLocalizedFieldSchema(),
        mapEmbed: z.string().trim().optional(),
      })
      .optional(),
    social: z
      .object({
        facebookGroup: z.string().trim().optional(),
        facebookPage: z.string().trim().optional(),
        youtube: z.string().trim().optional(),
      })
      .optional(),
    developer: z
      .object({
        name: z.string().trim().optional(),
        title: createOptionalLocalizedFieldSchema(),
        bio: createOptionalLocalizedFieldSchema(),
        phone: z.string().trim().optional(),
        whatsapp: z.string().trim().optional(),
        email: z.string().trim().optional(),
        linkedin: z.string().trim().optional(),
        github: z.string().trim().optional(),
        portfolio: z.string().trim().optional(),
      })
      .optional(),
    stats: z
      .object({
        totalPosts: z.coerce.number().int().min(0).optional(),
        totalMembers: z.coerce.number().int().min(0).optional(),
        totalBeneficiaries: z.coerce.number().int().min(0).optional(),
        years: z.coerce.number().int().min(0).optional(),
      })
      .optional(),
  });
}
