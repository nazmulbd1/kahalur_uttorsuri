import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { LocalizedText } from "../utils/localized";

export type PostStatus = "draft" | "published" | "hidden";
export type PostAuthorRole = "admin" | "moderator";

export interface PostImageAsset {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  caption?: LocalizedText;
  order: number;
}

export interface IPost extends Document {
  title: LocalizedText;
  slug: string;
  content: LocalizedText;
  excerpt: LocalizedText;
  category: mongoose.Types.ObjectId;
  images: PostImageAsset[];
  coverImage: string; // publicId of one of the images
  eventDate: Date;
  month: number;
  year: number;
  status: PostStatus;
  publishedAt?: Date;
  hiddenAt?: Date;
  hiddenBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  authorRoleAtPost: PostAuthorRole;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const captionSchema = new Schema<LocalizedText>(
  {
    en: { type: String, default: "", trim: true },
    bn: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const postImageSchema = new Schema<PostImageAsset>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    width: { type: Number },
    height: { type: Number },
    caption: { type: captionSchema, default: () => ({ en: "", bn: "" }) },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const localizedSchema = new Schema<LocalizedText>(
  {
    en: { type: String, default: "", trim: true },
    bn: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const localizedHtmlSchema = new Schema<LocalizedText>(
  {
    en: { type: String, default: "" },
    bn: { type: String, default: "" },
  },
  { _id: false }
);

const postSchema = new Schema<IPost>(
  {
    title: { type: localizedSchema, required: true, default: () => ({ en: "", bn: "" }) },
    slug: { type: String, required: true, unique: true, trim: true },
    content: { type: localizedHtmlSchema, required: true, default: () => ({ en: "", bn: "" }) },
    excerpt: { type: localizedSchema, default: () => ({ en: "", bn: "" }) },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    images: { type: [postImageSchema], default: [] },
    coverImage: { type: String, default: "" },
    eventDate: { type: Date, required: true, default: Date.now },
    month: { type: Number, required: true },
    year: { type: Number, required: true },
    status: {
      type: String,
      enum: ["draft", "published", "hidden"],
      default: "draft",
    },
    publishedAt: { type: Date },
    hiddenAt: { type: Date },
    hiddenBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorRoleAtPost: {
      type: String,
      enum: ["admin", "moderator"],
      default: "moderator",
    },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ year: -1, month: -1 });
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({
  "title.en": "text",
  "title.bn": "text",
  "excerpt.en": "text",
  "excerpt.bn": "text",
});

postSchema.pre("validate", function () {
  const d = this.eventDate ? new Date(this.eventDate) : new Date();
  if (!isNaN(d.getTime())) {
    this.month = d.getMonth() + 1;
    this.year = d.getFullYear();
  }

  if (Array.isArray(this.images) && this.images.length > 0) {
    const sorted = [...this.images].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
    if (!this.coverImage) {
      this.coverImage = sorted[0].publicId;
    } else {
      const matched = sorted.some((img) => img.publicId === this.coverImage);
      if (!matched) {
        this.invalidate(
          "coverImage",
          "Cover image must be one of the uploaded post images"
        );
      }
    }
  } else {
    this.coverImage = "";
  }
});

export const Post: Model<IPost> =
  mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);
