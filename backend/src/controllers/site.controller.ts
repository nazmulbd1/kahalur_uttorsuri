import type { Request, Response } from "express";
import { Post } from "../models/Post";
import { User } from "../models/User";
import { SiteSettings, type ISiteSettings } from "../models/SiteSettings";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { AppError } from "../utils/AppError";
import { serializeSiteSettings } from "../utils/serializers";
import { normalizeLocalizedText } from "../utils/localized";
import { uploadImage, deleteImage } from "../services/upload.service";

async function getOrCreateSettings() {
  let settings = await SiteSettings.findOne({ key: "default" });
  if (!settings) {
    settings = await SiteSettings.create({ key: "default" });
  }
  return settings;
}

export const getSiteStats = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const [totalPosts, totalMembers, settings] = await Promise.all([
    Post.countDocuments({ status: "published" }),
    // সদস্য সংখ্যা সবসময় লাইভ হিসাব হয় — admin/moderator সহ সব approved ইউজার,
    // placeholder (ডিলিট হওয়া) অ্যাকাউন্ট বাদ দিয়ে। নতুন সদস্য approve হলেই বাড়ে।
    User.countDocuments({ status: "approved", isPlaceholder: { $ne: true } }),
    getOrCreateSettings(),
  ]);

  const currentYear = new Date().getFullYear();
  const years = Math.max(1, currentYear - 2020);

  return sendSuccess(
    res,
    {
      totalPosts: settings.stats?.totalPosts ?? totalPosts,
      totalMembers,
      totalBeneficiaries: settings.stats?.totalBeneficiaries ?? 5200,
      years: settings.stats?.years ?? years,
    },
    m.common.success
  );
});

export const getSiteSettings = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const settings = await getOrCreateSettings();
    return sendSuccess(res, serializeSiteSettings(settings), m.common.success);
  }
);

export const updateSiteSettings = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const settings = await getOrCreateSettings();
    const b = req.body;

    if (b.orgName !== undefined || b.organizationName !== undefined) {
      settings.orgName = normalizeLocalizedText(b.orgName ?? b.organizationName);
    }
    if (b.tagline !== undefined) {
      settings.tagline = normalizeLocalizedText(b.tagline);
    }
    if (b.about !== undefined || b.description !== undefined) {
      settings.about = normalizeLocalizedText(b.about ?? b.description);
    }
    if (b.mission !== undefined) {
      settings.mission = normalizeLocalizedText(b.mission);
    }
    if (b.vision !== undefined) {
      settings.vision = normalizeLocalizedText(b.vision);
    }
    if (b.foundedYear !== undefined) settings.foundedYear = b.foundedYear;
    if (b.heroText !== undefined || b.heroTitle !== undefined) {
      settings.heroText = normalizeLocalizedText(b.heroText ?? b.heroTitle);
    }
    if (b.heroSubtitle !== undefined) {
      settings.heroSubtitle = normalizeLocalizedText(b.heroSubtitle);
    }

    if (b.contact) {
      if (b.contact.phone !== undefined) settings.contact.phone = b.contact.phone;
      if (b.contact.email !== undefined) settings.contact.email = b.contact.email;
      if (b.contact.address !== undefined) {
        settings.contact.address = normalizeLocalizedText(b.contact.address);
      }
      if (b.contact.mapEmbed !== undefined) settings.contact.mapEmbed = b.contact.mapEmbed;
    }
    if (b.phone !== undefined) settings.contact.phone = b.phone;
    if (b.email !== undefined) settings.contact.email = b.email;
    if (b.address !== undefined) {
      settings.contact.address = normalizeLocalizedText(b.address);
    }
    if (b.mapEmbed !== undefined) settings.contact.mapEmbed = b.mapEmbed;

    if (b.social) {
      if (b.social.facebookGroup !== undefined)
        settings.social.facebookGroup = b.social.facebookGroup;
      if (b.social.facebookPage !== undefined)
        settings.social.facebookPage = b.social.facebookPage;
      if (b.social.youtube !== undefined)
        settings.social.youtube = b.social.youtube;
    }
    if (b.facebookGroup !== undefined)
      settings.social.facebookGroup = b.facebookGroup;
    if (b.facebookPage !== undefined)
      settings.social.facebookPage = b.facebookPage;
    if (b.youtube !== undefined) settings.social.youtube = b.youtube;

    if (b.stats) {
      settings.stats = {
        ...settings.stats,
        ...b.stats,
      };
    }

    if (b.developer) {
      const d = b.developer;
      if (!settings.developer) {
        settings.developer = {} as ISiteSettings["developer"];
      }
      if (!settings.developer.avatar) {
        settings.developer.avatar = { url: "", publicId: "" };
      }
      if (d.name !== undefined) settings.developer.name = d.name;
      if (d.title !== undefined)
        settings.developer.title = normalizeLocalizedText(d.title);
      if (d.bio !== undefined)
        settings.developer.bio = normalizeLocalizedText(d.bio);
      if (d.phone !== undefined) settings.developer.phone = d.phone;
      if (d.whatsapp !== undefined) settings.developer.whatsapp = d.whatsapp;
      if (d.email !== undefined) settings.developer.email = d.email;
      if (d.linkedin !== undefined) settings.developer.linkedin = d.linkedin;
      if (d.github !== undefined) settings.developer.github = d.github;
      if (d.portfolio !== undefined) settings.developer.portfolio = d.portfolio;
    }

    await settings.save();
    return sendSuccess(
      res,
      serializeSiteSettings(settings),
      m.site.settingsSaved
    );
  }
);

export const updateSiteStats = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const settings = await getOrCreateSettings();
    const { totalPosts, totalBeneficiaries, years } = req.body;

    // totalMembers ম্যানুয়ালি সেট করা যায় না — সবসময় approved সদস্য থেকে লাইভ হিসাব হয়।
    if (totalPosts !== undefined) settings.stats.totalPosts = Number(totalPosts);
    if (totalBeneficiaries !== undefined)
      settings.stats.totalBeneficiaries = Number(totalBeneficiaries);
    if (years !== undefined) settings.stats.years = Number(years);

    await settings.save();
    return sendSuccess(res, settings.stats, m.site.statsUpdated);
  }
);

export const updateDeveloperAvatar = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    if (!req.file) {
      throw new AppError(m.common.imageRequired, 400, "IMAGE_REQUIRED");
    }
    const settings = await getOrCreateSettings();
    if (!settings.developer) {
      settings.developer = {} as ISiteSettings["developer"];
    }

    // `developer.avatar` একটি nested path — নতুন মান বসালে আগের রেফারেন্সও একই
    // অবজেক্টকেই পয়েন্ট করে থাকে। তাই পুরনো URL/publicId আগে স্ট্রিং হিসেবে
    // আলাদা করে রাখা হচ্ছে, নাহলে সবেমাত্র আপলোড করা ছবিটিই মুছে যেত।
    const previousUrl = settings.developer.avatar?.url || "";
    const previousPublicId = settings.developer.avatar?.publicId || "";

    const asset = await uploadImage(
      req.file,
      "developer",
      req.locale || DEFAULT_LOCALE
    );
    settings.developer.avatar = {
      url: asset.url,
      publicId: asset.publicId || "",
      width: asset.width,
      height: asset.height,
    };
    await settings.save();

    if (previousPublicId || previousUrl) {
      await deleteImage(previousPublicId, previousUrl).catch(() => undefined);
    }

    return sendSuccess(res, serializeSiteSettings(settings), m.site.settingsSaved);
  }
);

export const getTeam = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const members = await User.find({
    status: "approved",
    isPlaceholder: { $ne: true },
  })
    .select("name avatar role occupation bio bloodGroup createdAt")
    .sort({ role: 1, createdAt: 1 })
    .lean();

  const safeTeam = members.map((mem) => ({
    _id: String(mem._id),
    name: mem.name,
    avatar: mem.avatar?.url || "",
    role: mem.role,
    status: "approved",
    profession: mem.occupation || m.common.volunteerFallback,
    bio: mem.bio || "",
    bloodGroup: mem.bloodGroup || "",
    createdAt: mem.createdAt,
  }));

  return sendSuccess(res, safeTeam, m.common.success);
});
