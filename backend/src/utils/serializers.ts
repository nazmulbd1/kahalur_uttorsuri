import type { IUser } from "../models/User";
import type { IPost } from "../models/Post";
import type { ICategory } from "../models/Category";
import type { IMessage } from "../models/Message";
import type { ISiteSettings } from "../models/SiteSettings";
import { normalizeLocalizedText } from "./localized";
import { withCloudinaryTransform } from "../services/upload.service";

export function serializeUser(u: IUser | Record<string, any>) {
  if (!u) return null;
  const avatarUrl =
    typeof u.avatar === "string" ? u.avatar : u.avatar?.url || "";
  return {
    _id: String(u._id),
    name: u.name,
    fatherName: u.fatherName || "",
    email: u.email,
    phone: u.phone,
    avatar: avatarUrl,
    role: u.role,
    status: u.status,
    previousStatus: u.previousStatus,
    deletionRequestedAt: u.deletionRequestedAt,
    deletionReason: u.deletionReason || "",
    deletedBy: u.deletedBy ? String(u.deletedBy) : undefined,
    preferredLang: u.preferredLang === "bn" ? "bn" : "en",
    emailVerified: Boolean(u.emailVerified),
    rejectReason: u.rejectionReason || "",
    rejectionReason: u.rejectionReason || "",
    chatAccess: u.chatAccess,
    dateOfBirth: u.dateOfBirth || "",
    bloodGroup: u.bloodGroup || "",
    gender: u.gender || "",
    religion: u.religion || "",
    maritalStatus: u.maritalStatus || "",
    orgPosition: u.orgPosition || "",
    profession: u.occupation || "",
    occupation: u.occupation || "",
    presentAddress: u.presentAddress || "",
    permanentAddress: u.permanentAddress || "",
    education: u.education || "",
    bio: u.bio || u.reason || "",
    reason: u.reason || "",
    createdAt: u.createdAt,
  };
}

export function serializeApplication(u: IUser | Record<string, any>) {
  const avatarUrl =
    typeof u.avatar === "string" ? u.avatar : u.avatar?.url || "";
  return {
    _id: String(u._id),
    name: u.name,
    fatherName: u.fatherName || "",
    phone: u.phone,
    email: u.email,
    avatar: avatarUrl,
    preferredLang: u.preferredLang === "bn" ? "bn" : "en",
    dateOfBirth: u.dateOfBirth || "",
    bloodGroup: u.bloodGroup || "",
    gender: u.gender || "",
    religion: u.religion || "",
    maritalStatus: u.maritalStatus || "",
    orgPosition: u.orgPosition || "",
    profession: u.occupation || "",
    presentAddress: u.presentAddress || "",
    permanentAddress: u.permanentAddress || "",
    education: u.education || "",
    motivation: u.reason || "",
    status: u.status,
    emailVerified: Boolean(u.emailVerified),
    rejectReason: u.rejectionReason || "",
    createdAt: u.createdAt,
  };
}

export function serializeCategory(c: ICategory | Record<string, any> | string) {
  if (!c || typeof c === "string") return c;
  return {
    _id: String(c._id),
    name: normalizeLocalizedText(c.name),
    slug: c.slug,
    description: normalizeLocalizedText(c.description),
    color: c.color || "#1F2A8A",
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export function serializePost(
  p: IPost | Record<string, any>,
  options?: { summaryOnly?: boolean; publicView?: boolean }
) {
  const rawImages = Array.isArray(p.images) ? p.images : [];
  const images = rawImages
    .map((img: any, idx: number) => {
      if (typeof img === "string") {
        return img
          ? {
              url: withCloudinaryTransform(img),
              publicId: img,
              order: idx,
              caption: { en: "", bn: "" },
            }
          : null;
      }
      if (img && typeof img === "object" && img.url) {
        return {
          url: withCloudinaryTransform(img.url),
          publicId: img.publicId || img.url,
          width: img.width,
          height: img.height,
          caption: normalizeLocalizedText(img.caption),
          order: typeof img.order === "number" ? img.order : idx,
        };
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .sort((a, b) => a.order - b.order);

  const coverMatch =
    images.find(
      (img) =>
        p.coverImage &&
        (img.publicId === p.coverImage || img.url === p.coverImage)
    ) || images[0];

  const coverImage = coverMatch
    ? {
        url: coverMatch.url,
        publicId: coverMatch.publicId,
        width: coverMatch.width,
        height: coverMatch.height,
      }
    : null;

  const author =
    p.author && typeof p.author === "object" && p.author.name
      ? {
          _id: String(p.author._id),
          name: p.author.name,
          avatar: withCloudinaryTransform(
            typeof p.author.avatar === "string"
              ? p.author.avatar
              : p.author.avatar?.url || ""
          ),
          role: p.author.role,
        }
      : String(p.author || "");

  const updatedBy =
    p.updatedBy && typeof p.updatedBy === "object" && p.updatedBy.name
      ? { _id: String(p.updatedBy._id), name: p.updatedBy.name }
      : p.updatedBy
      ? String(p.updatedBy)
      : undefined;

  const hiddenBy =
    p.hiddenBy && typeof p.hiddenBy === "object" && p.hiddenBy.name
      ? { _id: String(p.hiddenBy._id), name: p.hiddenBy.name }
      : p.hiddenBy
      ? String(p.hiddenBy)
      : undefined;

  const category =
    p.category && typeof p.category === "object" && p.category._id
      ? serializeCategory(p.category)
      : String(p.category || "");

  const resolvedRole =
    p.authorRoleAtPost ||
    (typeof author === "object" && author.role ? author.role : "moderator");

  const base = {
    _id: String(p._id),
    title: normalizeLocalizedText(p.title),
    slug: p.slug,
    excerpt: normalizeLocalizedText(p.excerpt),
    category,
    coverImage,
    imagesCount: images.length,
    eventDate: p.eventDate,
    month: p.month,
    year: p.year,
    status: p.status,
    publishedAt: p.publishedAt || p.createdAt,
    views: p.views || 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    ...(options?.publicView
      ? {}
      : {
          hiddenAt: p.hiddenAt,
          hiddenBy,
          updatedBy,
          editedBy: updatedBy,
          editedAt: updatedBy ? p.updatedAt : undefined,
          author,
          authorRoleAtPost: resolvedRole,
          authorRole: resolvedRole,
        }),
  };

  if (options?.summaryOnly) {
    return base;
  }

  return {
    ...base,
    content: normalizeLocalizedText(p.content),
    images,
  };
}

export function extractFirstName(fullName?: string): string {
  if (!fullName) return "Member";
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || "Member";
}

export interface MessageMetaExtra {
  seenCount?: number;
  seenBy?: { _id: string; name: string; avatar: string }[];
  reactionSummary?: Record<string, number>;
  totalReactions?: number;
  myReaction?: string | null;
}

/** replyTo ফিল্ডের হালকা প্রিভিউ (Facebook Messenger-স্টাইল quoted reply) */
function serializeReplyPreview(reply: any) {
  if (reply === null || reply === undefined) return null;
  if (typeof reply !== "object") {
    return {
      _id: String(reply),
      text: "",
      hasImages: false,
      isUnsent: false,
      senderId: "",
      senderName: "",
    };
  }
  const isUnsent = Boolean(reply.isUnsent);
  const hasImages = Array.isArray(reply.images) && reply.images.length > 0;
  const senderObj =
    reply.sender && typeof reply.sender === "object" && reply.sender.name
      ? { _id: String(reply.sender._id), name: reply.sender.name as string }
      : null;
  return {
    _id: String(reply._id),
    text: isUnsent ? "" : reply.text || "",
    hasImages: !isUnsent && hasImages,
    isUnsent,
    senderId: senderObj ? senderObj._id : String(reply.sender || ""),
    senderName: senderObj?.name || "",
  };
}

export function serializeMessage(
  m: IMessage | Record<string, any>,
  meta?: MessageMetaExtra
) {
  const isUnsent = Boolean(m.isUnsent);
  const senderObj =
    m.sender && typeof m.sender === "object" && m.sender.name
      ? {
          _id: String(m.sender._id),
          name: m.sender.name,
          avatar:
            typeof m.sender.avatar === "string"
              ? m.sender.avatar
              : m.sender.avatar?.url || "",
          role: m.sender.role,
        }
      : String(m.sender || "");

  // অ্যাডমিন কর্তৃক সদস্য যোগ/সরানোর সিস্টেম নোটিফিকেশন (Messenger-স্টাইল)
  if (m.messageType === "system") {
    const targetSource = m.systemTarget;
    const systemTarget =
      targetSource && typeof targetSource === "object" && targetSource.name
        ? {
            _id: String(targetSource._id),
            name: targetSource.name as string,
            avatar:
              typeof targetSource.avatar === "string"
                ? targetSource.avatar
                : targetSource.avatar?.url || "",
          }
        : targetSource
        ? { _id: String(targetSource), name: "", avatar: "" }
        : null;

    return {
      _id: String(m._id),
      sender: senderObj,
      isSystem: true,
      systemAction: m.systemAction || null,
      systemTarget,
      text: "",
      images: [],
      replyTo: null,
      editedAt: null,
      isEdited: false,
      isUnsent: false,
      seenCount: 0,
      seenBy: [],
      reactionSummary: {},
      totalReactions: 0,
      myReaction: null,
      createdAt: m.createdAt,
    };
  }

  if (isUnsent) {
    return {
      _id: String(m._id),
      sender: senderObj,
      isUnsent: true,
      replyTo: null,
      editedAt: null,
      isEdited: false,
      seenCount: 0,
      seenBy: [],
      reactionSummary: {},
      totalReactions: 0,
      myReaction: null,
      createdAt: m.createdAt,
    };
  }

  const images = Array.isArray(m.images)
    ? m.images
        .map((img: any) => (typeof img === "string" ? img : img?.url || ""))
        .filter(Boolean)
    : [];

  return {
    _id: String(m._id),
    sender: senderObj,
    text: m.text || "",
    images,
    replyTo: serializeReplyPreview(m.replyTo),
    editedAt: m.editedAt || null,
    isEdited: Boolean(m.editedAt),
    isUnsent: false,
    seenCount: meta?.seenCount ?? 0,
    seenBy: meta?.seenBy ?? [],
    reactionSummary: meta?.reactionSummary ?? {},
    totalReactions: meta?.totalReactions ?? 0,
    myReaction: meta?.myReaction ?? null,
    createdAt: m.createdAt,
  };
}

export function serializeSiteSettings(s: ISiteSettings | Record<string, any>) {
  const orgName = normalizeLocalizedText(s.orgName);
  const tagline = normalizeLocalizedText(s.tagline);
  const heroText = normalizeLocalizedText(s.heroText);
  const heroSubtitle = normalizeLocalizedText(s.heroSubtitle);
  const about = normalizeLocalizedText(s.about);
  const mission = normalizeLocalizedText(s.mission);
  const vision = normalizeLocalizedText(s.vision);
  const address = normalizeLocalizedText(s.contact?.address);
  const dev = s.developer || {};
  const devTitle = normalizeLocalizedText(dev.title);
  const devBio = normalizeLocalizedText(dev.bio);

  return {
    organizationName: orgName,
    orgName,
    tagline,
    heroTitle: heroText,
    heroText,
    heroSubtitle,
    description: about,
    about,
    mission,
    vision,
    foundedYear: s.foundedYear || "2020",
    address,
    phone: s.contact?.phone || "",
    email: s.contact?.email || "",
    mapEmbed: s.contact?.mapEmbed || "",
    contact: {
      phone: s.contact?.phone || "",
      email: s.contact?.email || "",
      address,
      mapEmbed: s.contact?.mapEmbed || "",
    },
    facebookGroup: s.social?.facebookGroup || "",
    facebookPage: s.social?.facebookPage || "",
    youtube: s.social?.youtube || "",
    social: s.social,
    stats: s.stats,
    developer: {
      name: dev.name || "",
      title: devTitle,
      bio: devBio,
      avatarUrl: dev.avatar?.url || "",
      phone: dev.phone || "",
      whatsapp: dev.whatsapp || "",
      email: dev.email || "",
      linkedin: dev.linkedin || "",
      github: dev.github || "",
      portfolio: dev.portfolio || "",
    },
  };
}
