import mongoose, { Schema, type Document, type Model } from "mongoose";
import bcrypt from "bcryptjs";

export type UserRole = "admin" | "moderator" | "member";
export type CoreUserStatus = "pending" | "approved" | "rejected" | "suspended";
export type UserStatus = CoreUserStatus | "deletion_requested";
export type ChatAccess = "none" | "pending" | "approved" | "removed";
export type PreferredLang = "en" | "bn";

export interface ImageAsset {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  preferredLang: PreferredLang;
  avatar?: ImageAsset;
  fatherName?: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  gender?: string;
  religion?: string;
  maritalStatus?: string;
  orgPosition?: string;
  occupation?: string;
  education?: string;
  presentAddress?: string;
  permanentAddress?: string;
  reason?: string;
  bio?: string;
  role: UserRole;
  status: UserStatus;
  previousStatus?: CoreUserStatus;
  deletionRequestedAt?: Date;
  deletionReason?: string;
  deletedBy?: mongoose.Types.ObjectId;
  isPlaceholder?: boolean;
  rejectionReason?: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  chatAccess: ChatAccess;
  chatRequestedAt?: Date;
  chatApprovedAt?: Date;
  emailVerified: boolean;
  otpHash?: string;
  otpExpiresAt?: Date;
  otpAttempts: number;
  otpLastSentAt?: Date;
  otpDailyCount: number;
  otpWindowStart?: Date;
  resetOtpHash?: string;
  resetOtpExpiresAt?: Date;
  resetOtpAttempts: number;
  resetOtpLastSentAt?: Date;
  resetOtpDailyCount: number;
  resetOtpWindowStart?: Date;
  refreshTokenHash?: string;
  prevRefreshTokenHash?: string;
  profileChangesViewedAt?: Date;
  lastSeen?: Date;
  lastActiveAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const imageAssetSchema = new Schema<ImageAsset>(
  {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, select: false },
    preferredLang: {
      type: String,
      enum: ["en", "bn"],
      default: "en",
    },
    avatar: { type: imageAssetSchema, default: () => ({ url: "", publicId: "" }) },
    fatherName: { type: String, trim: true, default: "" },
    dateOfBirth: { type: String, default: "" },
    bloodGroup: { type: String, default: "" },
    gender: { type: String, default: "" },
    religion: { type: String, default: "" },
    maritalStatus: { type: String, default: "" },
    orgPosition: { type: String, trim: true, default: "" },
    occupation: { type: String, trim: true, default: "" },
    education: { type: String, trim: true, default: "" },
    presentAddress: { type: String, trim: true, default: "" },
    permanentAddress: { type: String, trim: true, default: "" },
    reason: { type: String, trim: true, default: "" },
    bio: { type: String, trim: true, default: "" },
    role: {
      type: String,
      enum: ["admin", "moderator", "member"],
      default: "member",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended", "deletion_requested"],
      default: "pending",
    },
    previousStatus: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
    },
    deletionRequestedAt: { type: Date },
    deletionReason: { type: String, trim: true, default: "" },
    deletedBy: { type: Schema.Types.ObjectId, ref: "User" },
    isPlaceholder: { type: Boolean, default: false },
    rejectionReason: { type: String, default: "" },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    chatAccess: {
      type: String,
      enum: ["none", "pending", "approved", "removed"],
      default: "none",
    },
    chatRequestedAt: { type: Date },
    chatApprovedAt: { type: Date },
    emailVerified: { type: Boolean, default: false },
    otpHash: { type: String, select: false },
    otpExpiresAt: { type: Date },
    otpAttempts: { type: Number, default: 0 },
    otpLastSentAt: { type: Date },
    otpDailyCount: { type: Number, default: 0 },
    otpWindowStart: { type: Date },
    resetOtpHash: { type: String, select: false },
    resetOtpExpiresAt: { type: Date },
    resetOtpAttempts: { type: Number, default: 0 },
    resetOtpLastSentAt: { type: Date },
    resetOtpDailyCount: { type: Number, default: 0 },
    resetOtpWindowStart: { type: Date },
    refreshTokenHash: { type: String, select: false },
    prevRefreshTokenHash: { type: String, select: false },
    profileChangesViewedAt: { type: Date },
    lastSeen: { type: Date },
    lastActiveAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ status: 1, deletionRequestedAt: -1 });
userSchema.index({ role: 1 });
userSchema.index({ chatAccess: 1 });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
