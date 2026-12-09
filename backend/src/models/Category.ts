import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { LocalizedText } from "../utils/localized";

export interface ICategory extends Document {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const localizedSchema = new Schema<LocalizedText>(
  {
    en: { type: String, default: "", trim: true },
    bn: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: localizedSchema,
      required: true,
      default: () => ({ en: "", bn: "" }),
    },
    slug: { type: String, required: true, trim: true, unique: true },
    description: {
      type: localizedSchema,
      default: () => ({ en: "", bn: "" }),
    },
    color: { type: String, default: "#1F2A8A" },
  },
  { timestamps: true }
);

export const Category: Model<ICategory> =
  mongoose.models.Category ||
  mongoose.model<ICategory>("Category", categorySchema);
