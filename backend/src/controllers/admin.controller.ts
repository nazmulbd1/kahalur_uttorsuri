import type { Request, Response } from "express";
import { User } from "../models/User";
import { RefreshSession } from "../models/RefreshSession";
import { Post } from "../models/Post";
import { ContactMessage } from "../models/ContactMessage";
import { SiteSettings } from "../models/SiteSettings";
import { AuditLog } from "../models/AuditLog";
import { disconnectRemovedUser } from "../services/chat.service";
import { permanentlyDeleteUser } from "../services/accountDeletion.service";
import {
  applyProfileFields,
  diffProfile,
  recordProfileChanges,
  snapshotProfile,
} from "../services/profileChange.service";
import { sendApprovedEmail, sendRejectedEmail } from "../services/email";
import { DEFAULT_LOCALE, getMessages, type SupportedLocale } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { buildPaginationMeta, parsePagination } from "../utils/pagination";
import { normalizeBdPhone } from "../validators/auth.validator";
import { serializeApplication, serializeUser } from "../utils/serializers";

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];

function getRecentMonthsWindow(locale: SupportedLocale, count = 6) {
  const now = new Date();
  const labels = locale === "bn" ? BN_MONTHS : EN_MONTHS;
  const months: { year: number; month: number; label: string }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth() + 1,
      label: labels[d.getMonth()],
    });
  }
  return months;
}

export const getDashboard = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);

  const [
    totalPosts,
    totalMembers,
    pendingApplications,
    chatMembers,
    deletionRequests,
    profileChanges,
    unreadMessages,
    settings,
  ] = await Promise.all([
    Post.countDocuments({ status: "published" }),
    User.countDocuments({ status: "approved", isPlaceholder: { $ne: true } }),
    User.countDocuments({
      status: "pending",
      emailVerified: true,
      isPlaceholder: { $ne: true },
    }),
    User.countDocuments({
      status: "approved",
      chatAccess: "approved",
      isPlaceholder: { $ne: true },
    }),
    User.countDocuments({
      status: "deletion_requested",
      isPlaceholder: { $ne: true },
    }),
    AuditLog.countDocuments({
      action: "PROFILE_UPDATED",
      actor: { $ne: req.user!._id },
      createdAt: { $gt: (req.user as any).profileChangesViewedAt || new Date(0) },
    }),
    ContactMessage.countDocuments({ isRead: false }),
    SiteSettings.findOne({ key: "default" }).lean(),
  ]);

  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [postAgg, memberAgg] = await Promise.all([
    Post.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    User.aggregate([
      {
        $match: {
          status: "approved",
          isPlaceholder: { $ne: true },
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const windowMonths = getRecentMonthsWindow(locale, 6);
  const monthlyPosts = windowMonths.map((w) => {
    const found = postAgg.find(
      (a) => a._id.year === w.year && a._id.month === w.month
    );
    return { month: w.label, count: found?.count || 0 };
  });

  const monthlyMembers = windowMonths.map((w) => {
    const found = memberAgg.find(
      (a) => a._id.year === w.year && a._id.month === w.month
    );
    return { month: w.label, count: found?.count || 0 };
  });

  const foundedYearNum = 2020;
  const computedYears = Math.max(1, now.getFullYear() - foundedYearNum);

  return sendSuccess(
    res,
    {
      stats: {
        totalPosts: settings?.stats?.totalPosts ?? totalPosts,
        // সবসময় লাইভ হিসাব — admin/moderator সহ সব approved সদস্য
        totalMembers,
        totalBeneficiaries: settings?.stats?.totalBeneficiaries ?? 5200,
        years: settings?.stats?.years ?? computedYears,
      },
      pendingApplications,
      chatMembers,
      deletionRequests,
      profileChanges,
      unreadMessages,
      monthlyPosts,
      monthlyMembers,
    },
    m.common.success
  );
});

export const getApplications = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 10, 100);
    const { status, search } = req.query;

    const filter: Record<string, unknown> = {
      role: { $ne: "admin" },
      emailVerified: true,
      isPlaceholder: { $ne: true },
    };
    if (status && typeof status === "string") {
      filter.status = status;
    }
    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
    }

    const [apps, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      apps.map(serializeApplication),
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const getApplicationById = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      throw new AppError(m.admin.applicationNotFound, 404, "APPLICATION_NOT_FOUND");
    }
    return sendSuccess(res, serializeApplication(user), m.common.success);
  }
);

export const approveApplication = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(m.admin.applicationNotFound, 404, "APPLICATION_NOT_FOUND");
    }

    user.status = "approved";
    user.rejectionReason = "";
    user.approvedBy = req.user!._id;
    user.approvedAt = new Date();
    await user.save();

    void sendApprovedEmail(
      user.email,
      user.name,
      user.preferredLang === "bn" ? "bn" : "en"
    );

    return sendSuccess(
      res,
      serializeApplication(user),
      m.admin.applicationApproved
    );
  }
);

export const rejectApplication = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError(m.admin.applicationNotFound, 404, "APPLICATION_NOT_FOUND");
    }

    user.status = "rejected";
    user.rejectionReason = req.body.reason;
    await user.save();

    void sendRejectedEmail(
      user.email,
      user.name,
      req.body.reason,
      user.preferredLang === "bn" ? "bn" : "en"
    );

    return sendSuccess(
      res,
      serializeApplication(user),
      m.admin.applicationRejected
    );
  }
);

export const getMembers = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const members = await User.find({
    status: { $in: ["approved", "suspended"] },
    isPlaceholder: { $ne: true },
  })
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, members.map(serializeUser), m.common.success);
});

export const toggleSuspendMember = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const target = await User.findById(req.params.id);
    if (!target) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }
    if (String(target._id) === String(req.user!._id)) {
      throw new AppError(m.admin.cannotSuspendSelf, 400, "SELF_ACTION_FORBIDDEN");
    }
    if (target.role === "admin") {
      throw new AppError(m.admin.cannotSuspendAdmin, 400, "ADMIN_PROTECTED");
    }

    if (target.status === "suspended") {
      target.status = "approved";
      await target.save();
      return sendSuccess(
        res,
        serializeUser(target),
        m.admin.memberReactivated
      );
    }

    target.status = "suspended";
    target.refreshTokenHash = undefined;
    target.prevRefreshTokenHash = undefined;
    await target.save();
    await RefreshSession.deleteMany({ user: target._id });
    disconnectRemovedUser(String(target._id));

    return sendSuccess(res, serializeUser(target), m.admin.memberSuspended);
  }
);

export const deleteMember = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);

  await permanentlyDeleteUser({
    targetId: String(req.params.id),
    actorUser: req.user!,
    deleteMessages: req.query.deleteMessages === "true",
    locale,
  });

  return sendSuccess(res, null, m.admin.memberPermanentlyDeleted);
});

export const permanentDeleteMember = catchAsync(
  async (req: Request, res: Response) => {
    const locale = req.locale || DEFAULT_LOCALE;
    const m = getMessages(locale);

    const snapshot = await permanentlyDeleteUser({
      targetId: String(req.params.id),
      actorUser: req.user!,
      deleteMessages: req.query.deleteMessages === "true",
      locale,
    });

    return sendSuccess(res, snapshot, m.admin.memberPermanentlyDeleted);
  }
);

export const getDeletionRequests = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 10, 100);
    const { search } = req.query;

    const filter: Record<string, unknown> = {
      status: "deletion_requested",
      isPlaceholder: { $ne: true },
    };

    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [{ name: regex }, { phone: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ deletionRequestedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      users.map(serializeUser),
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const restoreMemberDeletion = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const target = await User.findById(req.params.id);
    if (!target || target.isPlaceholder) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }
    if (target.status !== "deletion_requested") {
      throw new AppError(m.auth.notDeletionPending, 400, "NOT_DELETION_PENDING");
    }

    target.status = target.previousStatus || "approved";
    target.chatAccess = "none";
    target.previousStatus = undefined;
    target.deletionRequestedAt = undefined;
    target.deletionReason = "";
    target.deletedBy = undefined;
    await target.save({ validateBeforeSave: false });

    await AuditLog.create({
      action: "ACCOUNT_RESTORED_BY_ADMIN",
      actor: req.user!._id,
      targetUser: { userId: target._id, name: target.name },
      meta: { restoredStatus: target.status },
    });

    return sendSuccess(res, serializeUser(target), m.admin.memberRestored);
  }
);

export const getAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const { action } = req.query;

  const filter: Record<string, unknown> = {};
  if (action && typeof action === "string" && action.trim()) {
    filter.action = action.trim();
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actor", "name role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    logs,
    m.common.success,
    200,
    buildPaginationMeta(page, limit, total)
  );
});

/** সদস্যদের প্রোফাইল পরিবর্তনের ইতিহাস (field-wise diff সহ) */
export const getProfileChanges = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const { search } = req.query;

    const filter: Record<string, unknown> = { action: "PROFILE_UPDATED" };
    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter["targetUser.name"] = regex;
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate("actor", "name role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      logs,
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

/** প্রোফাইল-পরিবর্তন পেজ খোলার সময় admin-এর unread count রিসেট করে */
export const markProfileChangesViewed = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    await User.findByIdAndUpdate(req.user!._id, {
      profileChangesViewedAt: new Date(),
    });
    return sendSuccess(res, null, m.common.success);
  }
);

/** Admin কর্তৃক কোনো সদস্যের প্রোফাইল সম্পাদনা (actor = admin হিসেবে ইতিহাসে লিপিবদ্ধ) */
export const updateMemberProfile = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const target = await User.findById(req.params.id);
    if (!target || target.isPlaceholder) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }

    const before = snapshotProfile(target);
    const { email, phone } = req.body;

    if (email && email.toLowerCase() !== target.email) {
      const dup = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: target._id },
      });
      if (dup) {
        throw new AppError(m.auth.profileEmailInUse, 409, "DUPLICATE_EMAIL");
      }
      target.email = email.toLowerCase();
    }

    if (phone) {
      const normalized = normalizeBdPhone(phone);
      if (normalized !== target.phone) {
        const dup = await User.findOne({
          phone: normalized,
          _id: { $ne: target._id },
        });
        if (dup) {
          throw new AppError(m.auth.profilePhoneInUse, 409, "DUPLICATE_PHONE");
        }
        target.phone = normalized;
      }
    }

    applyProfileFields(target, req.body);
    await target.save();

    const changes = diffProfile(before, snapshotProfile(target));
    await recordProfileChanges({
      targetUserId: String(target._id),
      targetName: target.name,
      actorId: String(req.user!._id),
      actorIsAdmin: true,
      changes,
    });

    return sendSuccess(res, serializeUser(target), m.auth.profileUpdated);
  }
);

export const makeModerator = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const target = await User.findById(req.params.id);
  if (!target) {
    throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
  }
  if (target.status !== "approved") {
    throw new AppError(m.admin.onlyApprovedModerator, 400, "ACCOUNT_NOT_APPROVED");
  }
  if (target.role === "admin") {
    throw new AppError(m.admin.cannotChangeAdminRole, 400, "ADMIN_PROTECTED");
  }

  target.role = "moderator";
  await target.save();

  return sendSuccess(res, serializeUser(target), m.admin.moderatorAppointed);
});

export const removeModerator = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const target = await User.findById(req.params.id);
    if (!target) {
      throw new AppError(m.admin.memberNotFound, 404, "MEMBER_NOT_FOUND");
    }
    if (target.role === "admin") {
      throw new AppError(m.admin.cannotChangeAdminRole, 400, "ADMIN_PROTECTED");
    }

    target.role = "member";
    await target.save();

    return sendSuccess(res, serializeUser(target), m.admin.moderatorRemoved);
  }
);

export const getContactMessages = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const { status, search } = req.query;

    const filter: Record<string, unknown> = {};
    if (status === "read") filter.isRead = true;
    else if (status === "unread") filter.isRead = false;
    if (search && String(search).trim()) {
      const safe = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(safe, "i");
      filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { message: rx }];
    }

    // ইনবক্স-স্টাইল: unread আগে, তারপর নতুনগুলো
    const [messages, total, unread] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ isRead: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
      ContactMessage.countDocuments({ isRead: false }),
    ]);

    const meta = { ...buildPaginationMeta(page, limit, total), unread };

    return sendSuccess(res, messages, m.common.success, 200, meta);
  }
);

/** একটি contact message read/unread হিসেবে টগল করে */
export const markContactMessageRead = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const isRead = req.body?.isRead === false ? false : true;
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { isRead },
      { new: true }
    ).lean();
    if (!updated) {
      throw new AppError(m.contact.notFound, 404, "MESSAGE_NOT_FOUND");
    }
    return sendSuccess(res, updated, m.common.success);
  }
);

/** সব contact message read হিসেবে চিহ্নিত করে */
export const markAllContactMessagesRead = catchAsync(
  async (_req: Request, res: Response) => {
    const m = getMessages(_req.locale || DEFAULT_LOCALE);
    await ContactMessage.updateMany({ isRead: false }, { isRead: true });
    return sendSuccess(res, null, m.common.success);
  }
);

/** একটি contact message মুছে ফেলে */
export const deleteContactMessage = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id).lean();
    if (!deleted) {
      throw new AppError(m.contact.notFound, 404, "MESSAGE_NOT_FOUND");
    }
    return sendSuccess(res, null, m.common.success);
  }
);
