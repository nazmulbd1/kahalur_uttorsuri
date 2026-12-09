import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Post, type PostImageAsset } from "../models/Post";
import { Category } from "../models/Category";
import { AuditLog } from "../models/AuditLog";
import { deleteImage, uploadMultipleImages } from "../services/upload.service";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { buildPaginationMeta, parsePagination } from "../utils/pagination";
import { sanitizePostHtml, stripHtmlToExcerpt } from "../utils/sanitize";
import { serializePost } from "../utils/serializers";
import { generateUniqueSlug } from "../utils/slug";
import { normalizeLocalizedText, type LocalizedText } from "../utils/localized";

interface IncomingImageMeta {
  order?: number;
  isNew?: boolean;
  url?: string;
  publicId?: string;
  caption?: { en?: string; bn?: string };
}

function sanitizeBilingualContent(raw: LocalizedText): LocalizedText {
  return {
    en: raw.en ? sanitizePostHtml(raw.en) : "",
    bn: raw.bn ? sanitizePostHtml(raw.bn) : "",
  };
}

function buildBilingualExcerpt(
  cleanContent: LocalizedText,
  provided?: LocalizedText
): LocalizedText {
  return {
    en:
      provided?.en?.trim() ||
      (cleanContent.en ? stripHtmlToExcerpt(cleanContent.en) : ""),
    bn:
      provided?.bn?.trim() ||
      (cleanContent.bn ? stripHtmlToExcerpt(cleanContent.bn) : ""),
  };
}

function toStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === "string" && raw.trim()) return [raw.trim()];
  return [];
}

function parseImageMeta(raw: unknown): IncomingImageMeta[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getPostTitleSnapshot(post: { title?: LocalizedText; slug: string }): string {
  return post.title?.en?.trim() || post.title?.bn?.trim() || post.slug;
}

export const listPublicPosts = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 6, 50);
    const { category, month, year, search } = req.query;

    const filter: Record<string, unknown> = { status: "published" };

    if (category && typeof category === "string") {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = new mongoose.Types.ObjectId(category);
      } else {
        const cat = await Category.findOne({ slug: category }).select("_id");
        if (cat) {
          filter.category = cat._id;
        } else {
          return sendSuccess(
            res,
            [],
            m.common.success,
            200,
            buildPaginationMeta(page, limit, 0)
          );
        }
      }
    }

    if (year) filter.year = Number(year);
    if (month) filter.month = Number(month);

    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        { "title.en": regex },
        { "title.bn": regex },
        { "excerpt.en": regex },
        { "excerpt.bn": regex },
        { title: regex },
        { excerpt: regex },
      ];
    }

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate("category", "name slug color description")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      posts.map((p) => serializePost(p, { summaryOnly: true, publicView: true })),
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const getArchive = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const agg = await Post.aggregate([
    { $match: { status: "published" } },
    {
      $group: {
        _id: { year: "$year", month: "$month" },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
  ]);

  const byYear = new Map<number, { month: number; count: number }[]>();
  for (const row of agg) {
    const y = row._id.year as number;
    const mNum = row._id.month as number;
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push({ month: mNum, count: row.count });
  }

  const archive = Array.from(byYear.entries()).map(([year, months]) => ({
    year,
    months,
  }));

  return sendSuccess(res, archive, m.common.success);
});

export const getSitemapPosts = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const posts = await Post.find({ status: "published" })
      .select("slug updatedAt createdAt")
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, posts, m.common.success);
  }
);

export const getPostDetail = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const slugOrId = decodeURIComponent(String(req.params.slug));
  const query = mongoose.Types.ObjectId.isValid(slugOrId)
    ? { $or: [{ _id: slugOrId }, { slug: slugOrId }] }
    : { slug: slugOrId };

  const post = await Post.findOne(query)
    .populate("category", "name slug color description")
    .populate("author", "name avatar role")
    .populate("updatedBy", "name");

  if (!post) {
    throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
  }

  const isStaff =
    Boolean(req.user) &&
    (req.user!.role === "admin" || req.user!.role === "moderator");

  if (post.status !== "published") {
    const authorId =
      typeof post.author === "object" && post.author?._id
        ? String(post.author._id)
        : String(post.author);
    const isAllowed =
      req.user &&
      (req.user.role === "admin" ||
        (req.user.role === "moderator" &&
          authorId === String(req.user._id)));

    if (!isAllowed) {
      throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
    }
  } else {
    post.views = (post.views || 0) + 1;
    await post.save({ validateBeforeSave: false });
  }

  return sendSuccess(
    res,
    serializePost(post, { publicView: !isStaff }),
    m.common.success
  );
});

export const getRelatedPosts = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const slugOrId = decodeURIComponent(String(req.params.slug));
    const current = await Post.findOne(
      mongoose.Types.ObjectId.isValid(slugOrId)
        ? { $or: [{ _id: slugOrId }, { slug: slugOrId }], status: "published" }
        : { slug: slugOrId, status: "published" }
    ).select("_id category");

    const filter: Record<string, unknown> = { status: "published" };
    if (current) {
      filter._id = { $ne: current._id };
    }

    const candidates = await Post.find(filter)
      .populate("category", "name slug color description")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const sorted = current
      ? candidates.sort((a, b) => {
          const aMatch =
            String(a.category?._id || a.category) === String(current.category)
              ? 0
              : 1;
          const bMatch =
            String(b.category?._id || b.category) === String(current.category)
              ? 0
              : 1;
          return aMatch - bMatch;
        })
      : candidates;

    return sendSuccess(
      res,
      sorted
        .slice(0, 3)
        .map((p) => serializePost(p, { summaryOnly: true, publicView: true })),
      m.common.success
    );
  }
);

export const listManagePosts = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const { status, author, category, from, to, dateFrom, dateTo, search } =
      req.query;

    const filter: Record<string, unknown> = {};

    if (req.user!.role !== "admin") {
      filter.author = req.user!._id;
    } else if (
      author &&
      typeof author === "string" &&
      mongoose.Types.ObjectId.isValid(author)
    ) {
      filter.author = new mongoose.Types.ObjectId(author);
    }

    if (
      status &&
      typeof status === "string" &&
      ["draft", "published", "hidden"].includes(status)
    ) {
      filter.status = status;
    }

    if (category && typeof category === "string") {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filter.category = new mongoose.Types.ObjectId(category);
      } else {
        const cat = await Category.findOne({ slug: category }).select("_id");
        if (cat) filter.category = cat._id;
      }
    }

    const fromStr = (from || dateFrom) as string | undefined;
    const toStr = (to || dateTo) as string | undefined;
    if (fromStr || toStr) {
      const range: Record<string, Date> = {};
      if (fromStr) {
        const d = new Date(fromStr);
        if (!isNaN(d.getTime())) range.$gte = d;
      }
      if (toStr) {
        const d = new Date(toStr);
        if (!isNaN(d.getTime())) {
          d.setHours(23, 59, 59, 999);
          range.$lte = d;
        }
      }
      if (Object.keys(range).length > 0) {
        filter.createdAt = range;
      }
    }

    if (search && typeof search === "string" && search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        { "title.en": regex },
        { "title.bn": regex },
        { "excerpt.en": regex },
        { "excerpt.bn": regex },
      ];
    }

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate("category", "name slug color description")
        .populate("author", "name avatar role")
        .populate("updatedBy", "name")
        .populate("hiddenBy", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      posts.map((p) => serializePost(p)),
      m.common.success,
      200,
      buildPaginationMeta(page, limit, total)
    );
  }
);

export const createPost = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);
  const {
    title,
    category,
    eventDate,
    content,
    excerpt,
    status,
    coverIndex,
    coverPublicId,
    imageMeta,
  } = req.body;

  const catExists = await Category.findById(category);
  if (!catExists) {
    throw new AppError(m.posts.invalidCategory, 400, "INVALID_CATEGORY");
  }

  const files = (req.files as Express.Multer.File[]) || [];
  const uploadedRaw =
    files.length > 0 ? await uploadMultipleImages(files, "posts", locale) : [];

  const metaList = parseImageMeta(imageMeta);
  const orderedImages: PostImageAsset[] = uploadedRaw.map((asset, idx) => {
    const newMeta = metaList.filter((item) => item.isNew !== false)[idx] || metaList[idx];
    return {
      url: asset.url,
      publicId: asset.publicId || asset.url,
      width: asset.width,
      height: asset.height,
      caption: normalizeLocalizedText(newMeta?.caption),
      order: typeof newMeta?.order === "number" ? newMeta.order : idx,
    };
  });

  orderedImages.sort((a, b) => a.order - b.order);

  // কভার অবশ্যই images-এর একটি হতে হবে
  let resolvedCoverId = "";
  if (orderedImages.length > 0) {
    if (coverPublicId) {
      const found = orderedImages.find((img) => img.publicId === coverPublicId);
      if (!found) {
        await Promise.allSettled(
          orderedImages.map((img) => deleteImage(img.publicId, img.url))
        );
        throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
      }
      resolvedCoverId = found.publicId;
    } else if (coverIndex !== undefined) {
      const idx = Number(coverIndex);
      if (isNaN(idx) || idx < 0 || idx >= orderedImages.length) {
        await Promise.allSettled(
          orderedImages.map((img) => deleteImage(img.publicId, img.url))
        );
        throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
      }
      resolvedCoverId = orderedImages[idx].publicId;
    } else {
      resolvedCoverId = orderedImages[0].publicId;
    }
  } else if (coverPublicId) {
    throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
  }

  const titleObj = normalizeLocalizedText(title);
  const cleanContent = sanitizeBilingualContent(normalizeLocalizedText(content));
  const finalExcerpt = buildBilingualExcerpt(
    cleanContent,
    excerpt ? normalizeLocalizedText(excerpt) : undefined
  );
  const slug = await generateUniqueSlug(Post, titleObj);
  const finalStatus = status || "draft";

  try {
    const post = await Post.create({
      title: titleObj,
      slug,
      content: cleanContent,
      excerpt: finalExcerpt,
      category: catExists._id,
      images: orderedImages,
      coverImage: resolvedCoverId,
      eventDate: new Date(eventDate),
      status: finalStatus,
      publishedAt: finalStatus === "published" ? new Date() : undefined,
      author: req.user!._id,
      authorRoleAtPost: req.user!.role === "admin" ? "admin" : "moderator",
    });

    await post.populate([
      { path: "category", select: "name slug color description" },
      { path: "author", select: "name avatar role" },
    ]);

    return sendSuccess(res, serializePost(post), m.posts.created, 201);
  } catch (err) {
    if (orderedImages.length > 0) {
      await Promise.allSettled(
        orderedImages.map((img) => deleteImage(img.publicId, img.url))
      );
    }
    throw err;
  }
});

export const updatePost = catchAsync(async (req: Request, res: Response) => {
  const locale = req.locale || DEFAULT_LOCALE;
  const m = getMessages(locale);
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
  }

  if (
    req.user!.role !== "admin" &&
    String(post.author) !== String(req.user!._id)
  ) {
    throw new AppError(m.posts.editForbidden, 403, "POST_EDIT_FORBIDDEN");
  }

  const {
    title,
    category,
    eventDate,
    content,
    excerpt,
    status,
    coverIndex,
    coverPublicId,
    existingImages,
    removeImageIds,
    imageOrder,
    imageMeta,
  } = req.body;

  if (title) {
    post.title = normalizeLocalizedText(title);
  }

  if (category) {
    const catExists = await Category.findById(category);
    if (!catExists) {
      throw new AppError(m.posts.invalidCategory, 400, "INVALID_CATEGORY");
    }
    post.category = catExists._id;
  }

  if (eventDate) {
    post.eventDate = new Date(eventDate);
  }

  if (content) {
    const cleanContent = sanitizeBilingualContent(normalizeLocalizedText(content));
    post.content = cleanContent;
    post.excerpt = buildBilingualExcerpt(
      cleanContent,
      excerpt ? normalizeLocalizedText(excerpt) : undefined
    );
  } else if (excerpt) {
    post.excerpt = normalizeLocalizedText(excerpt);
  }

  if (status) {
    post.status = status;
    if (status === "published" && !post.publishedAt) {
      post.publishedAt = new Date();
    }
  }

  const files = (req.files as Express.Multer.File[]) || [];
  const uploadedRaw =
    files.length > 0 ? await uploadMultipleImages(files, "posts", locale) : [];

  const rollbackNewUploads = async () => {
    if (uploadedRaw.length > 0) {
      await Promise.allSettled(
        uploadedRaw.map((a) => deleteImage(a.publicId, a.url))
      );
    }
  };

  try {
    const removeSet = new Set(toStringArray(removeImageIds));
    const keptFilterList = toStringArray(existingImages);
    const metaList = parseImageMeta(imageMeta);
    const orderIds = toStringArray(imageOrder);

    const hasImageChanges =
      existingImages !== undefined ||
      removeImageIds !== undefined ||
      uploadedRaw.length > 0 ||
      metaList.length > 0 ||
      orderIds.length > 0;

    let removedAssets: PostImageAsset[] = [];

    if (hasImageChanges) {
      const currentAssets: PostImageAsset[] = post.images.map((img, i) => ({
        url: img.url,
        publicId: img.publicId || img.url,
        width: img.width,
        height: img.height,
        caption: normalizeLocalizedText(img.caption),
        order: typeof img.order === "number" ? img.order : i,
      }));

      // বাদ দেওয়া ছবি নির্ধারণ
      const keptAssets = currentAssets.filter((img) => {
        if (removeSet.has(img.publicId) || removeSet.has(img.url)) {
          return false;
        }
        if (existingImages !== undefined) {
          return (
            keptFilterList.includes(img.url) ||
            keptFilterList.includes(img.publicId)
          );
        }
        return true;
      });

      const keptIdSet = new Set(keptAssets.map((a) => a.publicId));
      removedAssets = currentAssets.filter((a) => !keptIdSet.has(a.publicId));

      const newAssets: PostImageAsset[] = uploadedRaw.map((asset, i) => ({
        url: asset.url,
        publicId: asset.publicId || asset.url,
        width: asset.width,
        height: asset.height,
        caption: { en: "", bn: "" },
        order: keptAssets.length + i,
      }));

      let finalImages: PostImageAsset[] = [];

      if (metaList.length > 0) {
        let newIdx = 0;
        const usedKept = new Set<string>();
        metaList.forEach((entry, idx) => {
          if (entry.isNew) {
            const added = newAssets[newIdx++];
            if (added) {
              finalImages.push({
                ...added,
                caption: normalizeLocalizedText(entry.caption),
                order: idx,
              });
            }
          } else {
            const match = keptAssets.find(
              (a) =>
                (entry.publicId && a.publicId === entry.publicId) ||
                (entry.url && (a.url === entry.url || a.url.split("?")[0] === entry.url.split("?")[0])) ||
                (entry.url && a.url.replace("/upload/f_auto,q_auto/", "/upload/") === entry.url.replace("/upload/f_auto,q_auto/", "/upload/"))
            );
            if (match && !usedKept.has(match.publicId)) {
              usedKept.add(match.publicId);
              finalImages.push({
                ...match,
                caption:
                  entry.caption !== undefined
                    ? normalizeLocalizedText(entry.caption)
                    : match.caption,
                order: idx,
              });
            }
          }
        });
        // অবশিষ্ট কোনো ছবি মিস হলে শেষে যোগ করুন
        keptAssets.forEach((a) => {
          if (!usedKept.has(a.publicId)) {
            finalImages.push({ ...a, order: finalImages.length });
          }
        });
        while (newIdx < newAssets.length) {
          finalImages.push({
            ...newAssets[newIdx++],
            order: finalImages.length,
          });
        }
      } else if (orderIds.length > 0) {
        const pool = [...keptAssets, ...newAssets];
        const byId = new Map(pool.map((a) => [a.publicId, a]));
        const seen = new Set<string>();
        orderIds.forEach((idOrUrl, idx) => {
          const found =
            byId.get(idOrUrl) || pool.find((a) => a.url === idOrUrl);
          if (found && !seen.has(found.publicId)) {
            seen.add(found.publicId);
            finalImages.push({ ...found, order: idx });
          }
        });
        pool.forEach((a) => {
          if (!seen.has(a.publicId)) {
            finalImages.push({ ...a, order: finalImages.length });
          }
        });
      } else {
        finalImages = [...keptAssets, ...newAssets].map((a, idx) => ({
          ...a,
          order: idx,
        }));
      }

      post.images = finalImages;
    }

    // কভার যাচাই ও সেট করা
    if (post.images.length > 0) {
      if (coverPublicId) {
        const found = post.images.find((img) => img.publicId === coverPublicId);
        if (!found) {
          await rollbackNewUploads();
          throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
        }
        post.coverImage = found.publicId;
      } else if (coverIndex !== undefined) {
        const idx = Number(coverIndex);
        if (isNaN(idx) || idx < 0 || idx >= post.images.length) {
          await rollbackNewUploads();
          throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
        }
        post.coverImage = post.images[idx].publicId;
      } else {
        const matchedExisting = post.images.find(
          (img) =>
            img.publicId === post.coverImage || img.url === post.coverImage
        );
        post.coverImage = matchedExisting
          ? matchedExisting.publicId
          : post.images[0].publicId;
      }
    } else {
      if (coverPublicId) {
        await rollbackNewUploads();
        throw new AppError(m.posts.invalidCoverImage, 400, "INVALID_COVER_IMAGE");
      }
      post.coverImage = "";
    }

    post.updatedBy = req.user!._id;
    await post.save();

    if (removedAssets.length > 0) {
      await Promise.allSettled(
        removedAssets.map((a) => deleteImage(a.publicId, a.url))
      );
    }

    await AuditLog.create({
      action: "POST_EDITED",
      actor: req.user!._id,
      targetPost: {
        postId: post._id,
        title: getPostTitleSnapshot(post),
        slug: post.slug,
      },
      meta: { status: post.status },
    });

    await post.populate([
      { path: "category", select: "name slug color description" },
      { path: "author", select: "name avatar role" },
      { path: "updatedBy", select: "name" },
    ]);

    return sendSuccess(res, serializePost(post), m.posts.updated);
  } catch (err) {
    await rollbackNewUploads();
    throw err;
  }
});

export const hidePost = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
  }

  if (
    req.user!.role !== "admin" &&
    String(post.author) !== String(req.user!._id)
  ) {
    throw new AppError(m.posts.hideForbidden, 403, "POST_HIDE_FORBIDDEN");
  }

  if (post.status !== "published") {
    throw new AppError(
      m.posts.onlyPublishedCanHide,
      400,
      "ONLY_PUBLISHED_CAN_HIDE"
    );
  }

  post.status = "hidden";
  post.hiddenAt = new Date();
  post.hiddenBy = req.user!._id;
  post.updatedBy = req.user!._id;
  await post.save();

  await AuditLog.create({
    action: "POST_HIDDEN",
    actor: req.user!._id,
    targetPost: {
      postId: post._id,
      title: getPostTitleSnapshot(post),
      slug: post.slug,
    },
  });

  await post.populate([
    { path: "category", select: "name slug color description" },
    { path: "author", select: "name avatar role" },
    { path: "updatedBy", select: "name" },
    { path: "hiddenBy", select: "name" },
  ]);

  return sendSuccess(res, serializePost(post), m.posts.hidden);
});

export const unhidePost = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
  }

  if (
    req.user!.role !== "admin" &&
    String(post.author) !== String(req.user!._id)
  ) {
    throw new AppError(m.posts.hideForbidden, 403, "POST_HIDE_FORBIDDEN");
  }

  if (post.status !== "hidden") {
    throw new AppError(
      m.posts.onlyHiddenCanUnhide,
      400,
      "ONLY_HIDDEN_CAN_UNHIDE"
    );
  }

  post.status = "published";
  if (!post.publishedAt) post.publishedAt = new Date();
  post.hiddenAt = undefined;
  post.hiddenBy = undefined;
  post.updatedBy = req.user!._id;
  await post.save();

  await AuditLog.create({
    action: "POST_UNHIDDEN",
    actor: req.user!._id,
    targetPost: {
      postId: post._id,
      title: getPostTitleSnapshot(post),
      slug: post.slug,
    },
  });

  await post.populate([
    { path: "category", select: "name slug color description" },
    { path: "author", select: "name avatar role" },
    { path: "updatedBy", select: "name" },
  ]);

  return sendSuccess(res, serializePost(post), m.posts.unhidden);
});

export const deletePost = catchAsync(async (req: Request, res: Response) => {
  const m = getMessages(req.locale || DEFAULT_LOCALE);
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError(m.posts.notFound, 404, "POST_NOT_FOUND");
  }

  if (
    req.user!.role !== "admin" &&
    String(post.author) !== String(req.user!._id)
  ) {
    throw new AppError(m.posts.deleteForbidden, 403, "POST_DELETE_FORBIDDEN");
  }

  const snapshot = {
    postId: post._id,
    title: getPostTitleSnapshot(post),
    slug: post.slug,
  };

  await Promise.allSettled(
    post.images.map((img) => deleteImage(img.publicId, img.url))
  );
  await post.deleteOne();

  await AuditLog.create({
    action: "POST_DELETED",
    actor: req.user!._id,
    targetPost: snapshot,
  });

  return sendSuccess(res, null, m.posts.deleted);
});
