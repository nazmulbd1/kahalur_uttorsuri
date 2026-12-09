import type { Request, Response } from "express";
import { Category } from "../models/Category";
import { Post } from "../models/Post";
import { DEFAULT_LOCALE, getMessages } from "../locales";
import { AppError } from "../utils/AppError";
import { sendSuccess } from "../utils/apiResponse";
import { catchAsync } from "../utils/catchAsync";
import { generateUniqueSlug } from "../utils/slug";
import { normalizeLocalizedText } from "../utils/localized";
import { serializeCategory } from "../utils/serializers";

export const listCategories = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const categories = await Category.find().sort({ createdAt: 1 }).lean();
    return sendSuccess(
      res,
      categories.map(serializeCategory),
      m.common.success
    );
  }
);

export const createCategory = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const { name, slug, description, color } = req.body;
    const nameObj = normalizeLocalizedText(name);
    const descObj = normalizeLocalizedText(description);

    const dupChecks: Record<string, unknown>[] = [];
    if (nameObj.en) dupChecks.push({ "name.en": nameObj.en });
    if (nameObj.bn) dupChecks.push({ "name.bn": nameObj.bn });
    if (dupChecks.length > 0) {
      const existing = await Category.findOne({ $or: dupChecks }).lean();
      if (existing) {
        throw new AppError(m.categories.duplicateName, 409, "DUPLICATE_CATEGORY");
      }
    }

    const finalSlug = slug?.trim()
      ? await generateUniqueSlug(Category, slug.trim())
      : await generateUniqueSlug(Category, nameObj);

    const category = await Category.create({
      name: nameObj,
      slug: finalSlug,
      description: descObj,
      color: color || "#1F2A8A",
    });

    return sendSuccess(
      res,
      serializeCategory(category),
      m.categories.created,
      201
    );
  }
);

export const updateCategory = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const category = await Category.findById(req.params.id);
    if (!category) {
      throw new AppError(m.categories.notFound, 404, "CATEGORY_NOT_FOUND");
    }

    const { name, slug, description, color } = req.body;
    if (name !== undefined) {
      const nameObj = normalizeLocalizedText(name);
      const dupChecks: Record<string, unknown>[] = [];
      if (nameObj.en) dupChecks.push({ "name.en": nameObj.en });
      if (nameObj.bn) dupChecks.push({ "name.bn": nameObj.bn });
      if (dupChecks.length > 0) {
        const existing = await Category.findOne({
          $or: dupChecks,
          _id: { $ne: category._id },
        }).lean();
        if (existing) {
          throw new AppError(m.categories.duplicateName, 409, "DUPLICATE_CATEGORY");
        }
      }
      category.name = nameObj;
    }
    if (slug !== undefined && slug.trim()) {
      category.slug = await generateUniqueSlug(
        Category,
        slug.trim(),
        String(category._id)
      );
    }
    if (description !== undefined) {
      category.description = normalizeLocalizedText(description);
    }
    if (color !== undefined) category.color = color;

    await category.save();
    return sendSuccess(res, serializeCategory(category), m.categories.updated);
  }
);

export const deleteCategory = catchAsync(
  async (req: Request, res: Response) => {
    const m = getMessages(req.locale || DEFAULT_LOCALE);
    const category = await Category.findById(req.params.id);
    if (!category) {
      throw new AppError(m.categories.notFound, 404, "CATEGORY_NOT_FOUND");
    }

    const postCount = await Post.countDocuments({ category: category._id });
    if (postCount > 0) {
      throw new AppError(m.categories.inUse, 400, "CATEGORY_IN_USE");
    }

    await category.deleteOne();
    return sendSuccess(res, null, m.categories.deleted);
  }
);
