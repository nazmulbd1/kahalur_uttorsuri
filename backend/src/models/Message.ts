import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ImageAsset } from "./User";

export interface IMessage extends Document {
  sender: mongoose.Types.ObjectId;
  text?: string;
  images: ImageAsset[];
  replyTo?: mongoose.Types.ObjectId | null;
  editedAt?: Date | null;
  isUnsent: boolean;
  unsentAt?: Date | null;
  isRemovedByAdmin: boolean;
  removedByAdminAt?: Date | null;
  removedBy?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const imageSchema = new Schema<ImageAsset>(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, trim: true, maxlength: 2000, default: "" },
    images: { type: [imageSchema], default: [] },
    replyTo: { type: Schema.Types.ObjectId, ref: "Message", default: null },
    editedAt: { type: Date, default: null },
    isUnsent: { type: Boolean, default: false },
    unsentAt: { type: Date, default: null },
    isRemovedByAdmin: { type: Boolean, default: false },
    removedByAdminAt: { type: Date, default: null },
    removedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

messageSchema.index({ createdAt: -1 });
messageSchema.index({ createdAt: 1, sender: 1 });
messageSchema.index({ isRemovedByAdmin: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });

export const Message: Model<IMessage> =
  mongoose.models.Message ||
  mongoose.model<IMessage>("Message", messageSchema);
