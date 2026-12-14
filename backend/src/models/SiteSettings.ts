import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { LocalizedText } from "../utils/localized";

export interface ISiteSettings extends Document {
  key: string;
  orgName: LocalizedText;
  tagline: LocalizedText;
  about: LocalizedText;
  mission: LocalizedText;
  vision: LocalizedText;
  foundedYear: string;
  contact: {
    phone: string;
    email: string;
    address: LocalizedText;
    mapEmbed: string;
  };
  social: {
    facebookGroup: string;
    facebookPage: string;
    youtube: string;
  };
  heroText: LocalizedText;
  heroSubtitle: LocalizedText;
  stats: {
    totalPosts?: number;
    totalMembers?: number;
    totalBeneficiaries: number;
    years?: number;
  };
  developer: {
    name: string;
    title: LocalizedText;
    bio: LocalizedText;
    phone: string;
    whatsapp: string;
    email: string;
    linkedin: string;
    github: string;
    portfolio: string;
    avatar: {
      url: string;
      publicId: string;
      width?: number;
      height?: number;
    };
  };
}

const localizedSchema = new Schema<LocalizedText>(
  {
    en: { type: String, default: "", trim: true },
    bn: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: "default", unique: true },
    orgName: {
      type: localizedSchema,
      default: () => ({
        en: "Kahalur Uttorsuri",
        bn: "আমরা কাহালুর উত্তরসূরী",
      }),
    },
    tagline: {
      type: localizedSchema,
      default: () => ({
        en: "People of Kahalu for the People of Kahalu",
        bn: "কাহালুর মানুষের জন্য কাহালুর মানুষ",
      }),
    },
    about: {
      type: localizedSchema,
      default: () => ({
        en: "Dedicated to the welfare of the people of Kahalu Upazila. Serving humanity since 2020.",
        bn: "কাহালু উপজেলার মানুষের কল্যাণে নিবেদিত প্রাণ। ২০২০ সাল থেকে সেবাময় পথে এগিয়ে যাচ্ছি।",
      }),
    },
    mission: {
      type: localizedSchema,
      default: () => ({
        en: "Standing beside the poor, sick, students, and distressed people of Kahalu Upazila.",
        bn: "কাহালু উপজেলার গরীব, অসুস্থ, শিক্ষার্থী ও বিপদগ্রস্ত মানুষদের পাশে দাঁড়ানো।",
      }),
    },
    vision: {
      type: localizedSchema,
      default: () => ({
        en: "Bringing positive change to Kahalu Upazila through compassionate service.",
        bn: "সেবার মাধ্যমে কাহালু উপজেলায় ইতিবাচক পরিবর্তন আনা।",
      }),
    },
    foundedYear: { type: String, default: "2020" },
    contact: {
      phone: { type: String, default: "01721-874875" },
      email: { type: String, default: "kahaluruttorsuri@gmail.com" },
      address: {
        type: localizedSchema,
        default: () => ({
          en: "Kahalu Upazila, Bogura District, Bangladesh",
          bn: "কাহালু উপজেলা, বগুড়া জেলা, বাংলাদেশ",
        }),
      },
      mapEmbed: {
        type: String,
        default: "https://www.google.com/maps?q=Kahalu+Bogra+Bangladesh&output=embed",
      },
    },
    social: {
      facebookGroup: {
        type: String,
        default: "https://www.facebook.com/groups/kahaluruttorsuri",
      },
      facebookPage: {
        type: String,
        default: "https://www.facebook.com/kahaluruttorsuri",
      },
      youtube: { type: String, default: "" },
    },
    heroText: {
      type: localizedSchema,
      default: () => ({
        en: "Working Together, Building Kahalu",
        bn: "একসাথে কাজ করি, কাহালুকে সাজাই",
      }),
    },
    heroSubtitle: {
      type: localizedSchema,
      default: () => ({
        en: "Kahalur Uttorsuri is a non-political voluntary organization dedicated to madrasas, orphanages, the poor, and people in distress.",
        bn: "আমরা কাহালুর উত্তরসূরী, একটি অরাজনৈতিক স্বেচ্ছাসেবী সংগঠন। মাদ্রাসা, এতিমখানা, গরীব ও বিপদগ্রস্ত মানুষের জন্য কাজ করি।",
      }),
    },
    stats: {
      totalPosts: { type: Number },
      totalMembers: { type: Number },
      totalBeneficiaries: { type: Number, default: 5200 },
      years: { type: Number },
    },
    developer: {
      name: { type: String, default: "", trim: true },
      title: {
        type: localizedSchema,
        default: () => ({ en: "", bn: "" }),
      },
      bio: {
        type: localizedSchema,
        default: () => ({ en: "", bn: "" }),
      },
      phone: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      email: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      github: { type: String, default: "" },
      portfolio: { type: String, default: "" },
      avatar: {
        url: { type: String, default: "" },
        publicId: { type: String, default: "" },
        width: { type: Number },
        height: { type: Number },
      },
    },
  },
  { timestamps: true }
);

export const SiteSettings: Model<ISiteSettings> =
  mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettings>("SiteSettings", siteSettingsSchema);
