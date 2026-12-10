import mongoose, { Schema, type Document, type Model } from "mongoose";

export type AuditAction =
  | "ACCOUNT_DELETION_REQUESTED"
  | "ACCOUNT_RESTORED_BY_USER"
  | "ACCOUNT_RESTORED_BY_ADMIN"
  | "ACCOUNT_PERMANENTLY_DELETED"
  | "DELETION_REMINDER_SENT"
  | "POST_EDITED"
  | "POST_HIDDEN"
  | "POST_UNHIDDEN"
  | "POST_DELETED"
  | "PROFILE_UPDATED";

export interface IAuditLog extends Document {
  action: AuditAction;
  actor: mongoose.Types.ObjectId;
  targetUser?: {
    userId?: mongoose.Types.ObjectId;
    name?: string;
  };
  targetPost?: {
    postId?: mongoose.Types.ObjectId;
    title?: string;
    slug?: string;
  };
  meta?: Record<string, unknown>;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    action: {
      type: String,
      required: true,
      enum: [
        "ACCOUNT_DELETION_REQUESTED",
        "ACCOUNT_RESTORED_BY_USER",
        "ACCOUNT_RESTORED_BY_ADMIN",
        "ACCOUNT_PERMANENTLY_DELETED",
        "DELETION_REMINDER_SENT",
        "POST_EDITED",
        "POST_HIDDEN",
        "POST_UNHIDDEN",
        "POST_DELETED",
        "PROFILE_UPDATED",
      ],
    },
    actor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetUser: {
      userId: { type: Schema.Types.ObjectId },
      name: { type: String, trim: true },
    },
    targetPost: {
      postId: { type: Schema.Types.ObjectId },
      title: { type: String, trim: true },
      slug: { type: String, trim: true },
    },
    meta: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

export const AuditLog: Model<IAuditLog> =
  mongoose.models.AuditLog ||
  mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
