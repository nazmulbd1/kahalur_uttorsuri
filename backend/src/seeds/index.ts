import { connectDatabase, disconnectDatabase } from "../config/db";
import { env } from "../config/env";
import { User } from "../models/User";
import { Category } from "../models/Category";
import { Post } from "../models/Post";
import { SiteSettings } from "../models/SiteSettings";
import { normalizeLocalizedText } from "../utils/localized";
import { createBaseSlug } from "../utils/slug";

const DEFAULT_CATEGORIES = [
  {
    name: { en: "Madrasa & Orphanage", bn: "মাদ্রাসা ও এতিমখানা" },
    slug: "madrasa-and-orphanage",
    description: {
      en: "Comprehensive support programs for madrasas and orphanages",
      bn: "মাদ্রাসা ও এতিমখানায় সার্বিক সহায়তা কার্যক্রম",
    },
    color: "#1F2A8A",
  },
  {
    name: { en: "Financial Aid", bn: "আর্থিক সহায়তা" },
    slug: "financial-aid",
    description: {
      en: "Financial support for the poor, sick, and people in distress",
      bn: "গরীব, অসুস্থ ও বিপদগ্রস্ত মানুষকে আর্থিক সহায়তা",
    },
    color: "#E11D1D",
  },
  {
    name: { en: "Education Support", bn: "শিক্ষা সহায়তা" },
    slug: "education-support",
    description: {
      en: "Providing textbooks, notebooks, and study guides to needy students",
      bn: "গরীব শিক্ষার্থীদের বই, খাতা ও গাইড কিনে দেওয়া",
    },
    color: "#7C3AED",
  },
  {
    name: { en: "Ramadan Food", bn: "রমজান খাদ্যসামগ্রী" },
    slug: "ramadan-food",
    description: {
      en: "Distributing Iftar and food packages among poor families during Ramadan",
      bn: "রমজানে গরীব পরিবারে ইফতার ও খাদ্যসামগ্রী বিতরণ",
    },
    color: "#F59E0B",
  },
  {
    name: { en: "Winter Aid", bn: "শীতবস্ত্র বিতরণ" },
    slug: "winter-aid",
    description: {
      en: "Distributing blankets and winter clothes to cold-affected people",
      bn: "শীতে শীতার্ত মানুষের মাঝে কম্বল ও শীতবস্ত্র বিতরণ",
    },
    color: "#0EA5E9",
  },
  {
    name: { en: "Quran Distribution", bn: "কোরআন বিতরণ" },
    slug: "quran-distribution",
    description: {
      en: "Distributing copies of the Holy Quran among madrasa students",
      bn: "মাদ্রাসার শিক্ষার্থীদের মাঝে পবিত্র কোরআন শরীফ দান",
    },
    color: "#0E9F5A",
  },
  {
    name: { en: "Awareness Programs", bn: "সচেতনতামূলক কাজ" },
    slug: "awareness",
    description: {
      en: "Social and health awareness initiatives",
      bn: "সামাজিক ও স্বাস্থ্য সচেতনতামূলক কর্মসূচি",
    },
    color: "#EC4899",
  },
  {
    name: { en: "Competition", bn: "প্রতিযোগিতা" },
    slug: "competition",
    description: {
      en: "Online competitions and prize distribution in our Facebook group",
      bn: "ফেসবুক গ্রুপে অনলাইন প্রতিযোগিতা ও পুরস্কার বিতরণ",
    },
    color: "#1877F2",
  },
  {
    name: { en: "Others", bn: "অন্যান্য" },
    slug: "others",
    description: {
      en: "Other humanitarian and social initiatives",
      bn: "অন্যান্য মানবিক ও সামাজিক কার্যক্রম",
    },
    color: "#64748B",
  },
];

export async function runSeeds() {
  // পুরনো flat unique index (name_1) থাকলে বাদ দেওয়া
  await Category.collection.dropIndex("name_1").catch(() => undefined);

  // ১. ডিফল্ট অ্যাডমিন তৈরি বা মাইগ্রেশন
  const targetEmail = env.ADMIN_EMAIL.toLowerCase();
  const targetAdmin = await User.findOne({ email: targetEmail });
  const existingAdmins = await User.find({ role: "admin" });

  if (targetAdmin) {
    let changed = false;
    if (targetAdmin.role !== "admin") {
      targetAdmin.role = "admin";
      changed = true;
    }
    if (targetAdmin.status !== "approved") {
      targetAdmin.status = "approved";
      changed = true;
    }
    if (!targetAdmin.emailVerified) {
      targetAdmin.emailVerified = true;
      changed = true;
    }
    if (!targetAdmin.preferredLang) {
      targetAdmin.preferredLang = "en";
      changed = true;
    }
    if (targetAdmin.chatAccess !== "approved") {
      targetAdmin.chatAccess = "approved";
      changed = true;
    }
    if (changed) {
      await targetAdmin.save({ validateBeforeSave: false });
    }
    console.log(`Admin account active: ${targetAdmin.email}`);
  } else if (existingAdmins.length > 0) {
    // পুরনো ডিফল্ট অ্যাডমিন থাকলে সেটিকে নতুন .env অ্যাডমিন তথ্যে আপডেট করা
    const primaryAdmin =
      existingAdmins.find((a) => a.email === "admin@kahaluruttorsuri.org") ||
      existingAdmins[0];
    const phoneConflict = await User.findOne({
      _id: { $ne: primaryAdmin._id },
      phone: env.ADMIN_PHONE,
    });
    if (!phoneConflict) {
      primaryAdmin.name = env.ADMIN_NAME;
      primaryAdmin.email = targetEmail;
      primaryAdmin.phone = env.ADMIN_PHONE;
      primaryAdmin.password = env.ADMIN_PASSWORD;
      primaryAdmin.emailVerified = true;
      primaryAdmin.status = "approved";
      primaryAdmin.chatAccess = "approved";
      primaryAdmin.preferredLang = primaryAdmin.preferredLang || "en";
      await primaryAdmin.save({ validateBeforeSave: false });
      console.log(`Admin account updated to: ${targetEmail}`);
    } else {
      console.warn(
        `Skipped updating admin phone due to existing user with phone ${env.ADMIN_PHONE}`
      );
    }
  } else {
    await User.create({
      name: env.ADMIN_NAME,
      email: targetEmail,
      phone: env.ADMIN_PHONE,
      password: env.ADMIN_PASSWORD,
      role: "admin",
      status: "approved",
      emailVerified: true,
      preferredLang: "en",
      chatAccess: "approved",
      occupation: "সংগঠক ও প্রতিষ্ঠাতা",
      presentAddress: "কাহালু উপজেলা, বগুড়া",
      permanentAddress: "কাহালু উপজেলা, বগুড়া",
      education: "স্নাতকোত্তর",
      bloodGroup: "A+",
      approvedAt: new Date(),
    });
    console.log(`Default admin created: ${targetEmail}`);
  }

  // ২. ডিফল্ট ক্যাটাগরি Seed ও পুরনো string ডকুমেন্ট মাইগ্রেশন
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await Category.findOne({
      $or: [{ slug: cat.slug }, { "name.bn": cat.name.bn }, { "name.en": cat.name.en }],
    }).lean();

    if (!existing) {
      await Category.create({
        name: cat.name,
        slug: cat.slug || createBaseSlug(cat.name),
        description: cat.description,
        color: cat.color,
      });
    } else if (typeof existing.name === "string" || !existing.name?.en) {
      await Category.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: cat.name,
            description: cat.description,
            color: existing.color || cat.color,
          },
        }
      );
    }
  }
  console.log("Default bilingual categories verified/seeded");

  // ৩. ডিফল্ট SiteSettings (singleton) ও পুরনো string ডকুমেন্ট মাইগ্রেশন
  const existingSettings = await SiteSettings.findOne({ key: "default" }).lean();
  if (!existingSettings) {
    await SiteSettings.create({ key: "default" });
    console.log("Default bilingual site settings created");
  } else if (typeof existingSettings.orgName === "string") {
    await SiteSettings.updateOne(
      { _id: existingSettings._id },
      {
        $set: {
          orgName: {
            en: "Kahalur Uttorsuri",
            bn: normalizeLocalizedText(existingSettings.orgName).bn || "আমরা কাহালুর উত্তরসূরী",
          },
          tagline: {
            en: "People of Kahalu for the People of Kahalu",
            bn: normalizeLocalizedText(existingSettings.tagline).bn || "কাহালুর মানুষের জন্য কাহালুর মানুষ",
          },
          about: {
            en: "Dedicated to the welfare of the people of Kahalu Upazila. Serving humanity since 2020.",
            bn: normalizeLocalizedText(existingSettings.about).bn || "কাহালু উপজেলার মানুষের কল্যাণে নিবেদিত প্রাণ।",
          },
          mission: {
            en: "Standing beside the poor, sick, students, and distressed people of Kahalu Upazila.",
            bn: normalizeLocalizedText(existingSettings.mission).bn || "কাহালু উপজেলার অসহায় মানুষদের পাশে দাঁড়ানো।",
          },
          vision: {
            en: "Bringing positive change to Kahalu Upazila through compassionate service.",
            bn: normalizeLocalizedText(existingSettings.vision).bn || "সেবার মাধ্যমে কাহালু উপজেলায় ইতিবাচক পরিবর্তন আনা।",
          },
          heroText: {
            en: "Working Together, Building Kahalu",
            bn: normalizeLocalizedText(existingSettings.heroText).bn || "একসাথে কাজ করি, কাহালুকে সাজাই",
          },
          heroSubtitle: {
            en: "Kahalur Uttorsuri is a non-political voluntary organization dedicated to madrasas, orphanages, the poor, and people in distress.",
            bn: normalizeLocalizedText(existingSettings.heroSubtitle).bn || "আমরা কাহালুর উত্তরসূরী, একটি অরাজনৈতিক স্বেচ্ছাসেবী সংগঠন।",
          },
          "contact.address": {
            en: "Kahalu Upazila, Bogura District, Bangladesh",
            bn: normalizeLocalizedText(existingSettings.contact?.address).bn || "কাহালু উপজেলা, বগুড়া জেলা, বাংলাদেশ",
          },
        },
      }
    );
    console.log("Migrated SiteSettings to bilingual schema");
  }

  // ৪. পুরনো Post ডকুমেন্টে string title/content থাকলে { en, bn }-এ রূপান্তর
  const legacyPosts = await Post.find().lean();
  for (const p of legacyPosts) {
    if (
      typeof p.title === "string" ||
      typeof p.content === "string" ||
      typeof p.excerpt === "string"
    ) {
      await Post.updateOne(
        { _id: p._id },
        {
          $set: {
            title: normalizeLocalizedText(p.title),
            content: normalizeLocalizedText(p.content),
            excerpt: normalizeLocalizedText(p.excerpt),
          },
        }
      );
    }
  }
}

if (require.main === module) {
  (async () => {
    try {
      await connectDatabase();
      await runSeeds();
      console.log("Seed completed successfully!");
      await disconnectDatabase();
      process.exit(0);
    } catch (err) {
      console.error("Seed failed:", err);
      await disconnectDatabase().catch(() => undefined);
      process.exit(1);
    }
  })();
}
