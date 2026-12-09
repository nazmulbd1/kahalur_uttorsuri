import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_PROD: process.env.NODE_ENV === "production",
  MONGODB_URI:
    process.env.MONGODB_URI ||
    process.env.MONGODB_URL ||
    "mongodb://127.0.0.1:27017/kahaluruttorsuri",
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET || "kahalur_access_secret_dev_only",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET || "kahalur_refresh_secret_dev_only",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
  SERVER_URL: process.env.SERVER_URL || "http://localhost:5000",
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "nazmulsheikhnahid@gmail.com",
  ADMIN_PHONE: process.env.ADMIN_PHONE || "01748052136",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "admin@940448",
  ADMIN_NAME: process.env.ADMIN_NAME || "Nazmul Sheikh Nahid",
  MAIL_USER: process.env.MAIL_USER || "",
  MAIL_APP_PASSWORD: process.env.MAIL_APP_PASSWORD || "",
  BREVO_API_KEY: process.env.BREVO_API_KEY || "",
  MAIL_FROM_EMAIL:
    process.env.MAIL_FROM_EMAIL || process.env.MAIL_USER || "",
  MAIL_FROM_NAME: process.env.MAIL_FROM_NAME || "আমরা কাহালুর উত্তরসূরী",
  MAIL_FROM:
    process.env.MAIL_FROM ||
    (process.env.MAIL_USER
      ? `"আমরা কাহালুর উত্তরসূরী" <${process.env.MAIL_USER}>`
      : '"আমরা কাহালুর উত্তরসূরী" <noreply@kahaluruttorsuri.org>'),
  DELETION_REMINDER_DAYS: Number(process.env.DELETION_REMINDER_DAYS) || 30,
};

export const isCloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET
);
