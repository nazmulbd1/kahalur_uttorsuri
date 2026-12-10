import crypto from "crypto";
import { User, type IUser } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { Message } from "../models/Message";
import { Post } from "../models/Post";
import { AuditLog } from "../models/AuditLog";
import { deleteImage } from "./upload.service";
import { disconnectRemovedUser } from "./chat.service";
import { sendDeletionReminderEmail } from "./email";
import { env } from "../config/env";
import { DEFAULT_LOCALE, getMessages, type SupportedLocale } from "../locales";
import { AppError } from "../utils/AppError";

async function getOrCreatePlaceholder(options: {
  email: string;
  phone: string;
  name: string;
}): Promise<IUser> {
  let doc = await User.findOne({ email: options.email });
  if (doc) return doc;

  const randomPassword = crypto.randomBytes(24).toString("hex");
  doc = await User.create({
    name: options.name,
    email: options.email,
    phone: options.phone,
    password: randomPassword,
    role: "member",
    status: "rejected",
    isPlaceholder: true,
    emailVerified: true,
    chatAccess: "none",
  });
  return doc;
}

export async function getOrCreateDeletedMemberPlaceholder(): Promise<IUser> {
  return getOrCreatePlaceholder({
    email: "deleted-member@system.local",
    phone: "00000000001",
    name: "Deleted Member",
  });
}

export async function getOrCreateFormerModeratorPlaceholder(): Promise<IUser> {
  return getOrCreatePlaceholder({
    email: "former-moderator@system.local",
    phone: "00000000002",
    name: "Former Moderator",
  });
}

export async function permanentlyDeleteUser(params: {
  targetId: string;
  actorUser: IUser;
  deleteMessages?: boolean;
  locale?: SupportedLocale;
}) {
  const { targetId, actorUser, deleteMessages = false, locale = DEFAULT_LOCALE } = params;
  const m = getMessages(locale);

  const target = await User.findById(targetId);
  if (!target || target.isPlaceholder) {
    throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
  }

  if (String(target._id) === String(actorUser._id)) {
    throw new AppError(m.admin.cannotDeleteSelf, 400, "SELF_ACTION_FORBIDDEN");
  }

  if (target.role === "admin") {
    const adminCount = await User.countDocuments({
      role: "admin",
      isPlaceholder: { $ne: true },
    });
    if (adminCount <= 1) {
      throw new AppError(m.admin.lastAdminProtected, 400, "LAST_ADMIN_PROTECTED");
    }
    throw new AppError(m.admin.cannotDeleteAdmin, 400, "ADMIN_PROTECTED");
  }

  const targetSnapshot = {
    userId: target._id,
    name: target.name,
  };

  // ১. রিয়েলটাইম চ্যাট সকেট বিচ্ছিন্ন করা
  disconnectRemovedUser(String(target._id));

  // ২. Cloudinary/লোকাল থেকে অ্যাভাটার মুছে ফেলা
  if (target.avatar?.publicId || target.avatar?.url) {
    await deleteImage(target.avatar.publicId, target.avatar.url);
  }

  // ৩. চ্যাট মেসেজ: deleteMessages=true হলে সম্পূর্ণ মুছবে, নইলে "Deleted Member" প্লেসহোল্ডারে রিপয়েন্ট করবে
  if (deleteMessages) {
    const userMessages = await Message.find({ sender: target._id })
      .select("images")
      .lean();
    const imgDeletions: Promise<void>[] = [];
    for (const msg of userMessages) {
      if (Array.isArray(msg.images)) {
        for (const img of msg.images) {
          if (img?.publicId || img?.url) {
            imgDeletions.push(deleteImage(img.publicId, img.url));
          }
        }
      }
    }
    if (imgDeletions.length > 0) {
      await Promise.all(imgDeletions);
    }
    await Message.deleteMany({ sender: target._id });
  } else {
    const deletedPlaceholder = await getOrCreateDeletedMemberPlaceholder();
    await Message.updateMany(
      { sender: target._id },
      { $set: { sender: deletedPlaceholder._id } }
    );
  }

  // ৪. পোস্ট: মুছবে না, author "Former Moderator" প্লেসহোল্ডারে বদলাবে
  const formerModerator = await getOrCreateFormerModeratorPlaceholder();
  await Post.updateMany(
    { author: target._id },
    { $set: { author: formerModerator._id } }
  );

  // ৫. ইউজারের সব রিফ্রেশ সেশন ও User ডকুমেন্ট স্থায়ীভাবে মুছে ফেলা (hard delete)
  await RefreshSession.deleteMany({ user: target._id });
  await target.deleteOne();

  // ৬. AuditLog-এ শুধু ID ও নামের snapshot লেখা (ইমেইল/ফোন ইত্যাদি PII রাখা হবে না)
  await AuditLog.create({
    action: "ACCOUNT_PERMANENTLY_DELETED",
    actor: actorUser._id,
    targetUser: targetSnapshot,
    meta: { deleteMessages: Boolean(deleteMessages) },
  });

  return targetSnapshot;
}

/** কনফিগারযোগ্য রিমাইন্ডার: DELETION_REMINDER_DAYS দিনের বেশি পুরনো ডিলিট অনুরোধ অ্যাডমিনকে ইমেইলে জানানো */
export async function sendPendingDeletionRemindersIfDue() {
  const days = env.DELETION_REMINDER_DAYS;
  if (!days || days <= 0) return;

  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const staleCount = await User.countDocuments({
    status: "deletion_requested",
    deletionRequestedAt: { $lte: cutoff },
    isPlaceholder: { $ne: true },
  });

  if (staleCount === 0) return;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentReminder = await AuditLog.findOne({
    action: "DELETION_REMINDER_SENT",
    createdAt: { $gte: sevenDaysAgo },
  }).lean();

  if (recentReminder) return;

  const admins = await User.find({
    role: "admin",
    status: "approved",
    isPlaceholder: { $ne: true },
  })
    .select("name email preferredLang")
    .lean();

  if (admins.length === 0) return;

  await Promise.all(
    admins.map((admin) =>
      sendDeletionReminderEmail(
        admin.email,
        admin.name,
        staleCount,
        days,
        admin.preferredLang === "bn" ? "bn" : "en"
      )
    )
  );

  await AuditLog.create({
    action: "DELETION_REMINDER_SENT",
    actor: admins[0]._id,
    targetUser: { name: `${staleCount} pending account(s)` },
    meta: { days, pendingCount: staleCount },
  });
}
