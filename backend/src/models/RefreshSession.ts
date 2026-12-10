import mongoose, { Schema, type Document } from "mongoose";

export interface IRefreshSession extends Document {
  user: mongoose.Types.ObjectId;
  tokenHash: string;
  prevTokenHash?: string | null;
  prevTokenGraceUntil?: Date | null;
  userAgent?: string;
  lastUsedAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refreshSessionSchema = new Schema<IRefreshSession>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    prevTokenHash: {
      type: String,
      default: null,
      index: true,
    },
    prevTokenGraceUntil: {
      type: Date,
      default: null,
    },
    userAgent: {
      type: String,
      default: "",
      maxlength: 300,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

export const RefreshSession = mongoose.model<IRefreshSession>(
  "RefreshSession",
  refreshSessionSchema
);
