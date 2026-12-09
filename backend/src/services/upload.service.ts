import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import cloudinary from "../config/cloudinary";
import { env, isCloudinaryConfigured } from "../config/env";
import { DEFAULT_LOCALE, getMessages, type SupportedLocale } from "../locales";
import { AppError } from "../utils/AppError";
import type { ImageAsset } from "../models/User";

const UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");

function getExtensionFromMime(mime: string): string {
  if (mime === "image/png") return ".png";
  if (mime === "image/webp") return ".webp";
  return ".jpg";
}

function resolveCloudinaryFolder(folder: string): string {
  if (folder === "posts") return "kahalur-uttorshuri/posts";
  return `kahalur-uttorsuri/${folder}`;
}

export function withCloudinaryTransform(url?: string): string {
  if (!url) return "";
  if (
    url.includes("res.cloudinary.com") &&
    url.includes("/upload/") &&
    !url.includes("/upload/f_auto,q_auto")
  ) {
    return url.replace("/upload/", "/upload/f_auto,q_auto/");
  }
  return url;
}

export async function uploadImage(
  file: Express.Multer.File,
  folder = "general",
  locale: SupportedLocale = DEFAULT_LOCALE
): Promise<ImageAsset> {
  const m = getMessages(locale);

  if (file.size > 5 * 1024 * 1024) {
    throw new AppError(
      m.common.imageTooLargeNamed(file.originalname || "file"),
      400,
      "FILE_TOO_LARGE"
    );
  }

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: resolveCloudinaryFolder(folder),
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            const reason = error?.message || "Cloudinary upload error";
            return reject(
              new AppError(
                m.common.imageUploadFailedNamed(
                  file.originalname || "file",
                  reason
                ),
                502,
                "IMAGE_UPLOAD_FAILED"
              )
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
          });
        }
      );
      stream.end(file.buffer);
    });
  }

  // লোকাল ফোল্ডারে ফলব্যাক সংরক্ষণ (Cloudinary কনফিগার না থাকলে)
  try {
    const dir = path.join(UPLOAD_ROOT, folder);
    await fs.mkdir(dir, { recursive: true });
    const ext = getExtensionFromMime(file.mimetype);
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    const fullPath = path.join(dir, filename);
    await fs.writeFile(fullPath, file.buffer);

    return {
      url: `${env.SERVER_URL}/uploads/${folder}/${filename}`,
      publicId: `local:${folder}/${filename}`,
    };
  } catch (err: any) {
    throw new AppError(
      m.common.imageUploadFailedNamed(
        file.originalname || "file",
        err?.message || "Disk write failed"
      ),
      500,
      "IMAGE_UPLOAD_FAILED"
    );
  }
}

export async function uploadMultipleImages(
  files: Express.Multer.File[],
  folder = "general",
  locale: SupportedLocale = DEFAULT_LOCALE
): Promise<ImageAsset[]> {
  const uploaded: ImageAsset[] = [];
  try {
    for (const file of files) {
      const asset = await uploadImage(file, folder, locale);
      uploaded.push(asset);
    }
    return uploaded;
  } catch (err) {
    // আংশিক আপলোড হলে আগের আপলোডকৃত সব ছবি রোলব্যাক (মুছে ফেলা)
    if (uploaded.length > 0) {
      await Promise.allSettled(
        uploaded.map((asset) => deleteImage(asset.publicId, asset.url))
      );
    }
    throw err;
  }
}

export function extractPublicIdFromUrl(url?: string): string {
  if (!url) return "";
  try {
    const u = new URL(url);
    if (u.pathname.startsWith("/uploads/")) {
      return `local:${u.pathname.replace(/^\/uploads\//, "")}`;
    }
    for (const marker of ["/kahalur-uttorshuri/", "/kahalur-uttorsuri/"]) {
      const idx = u.pathname.indexOf(marker);
      if (idx !== -1) {
        const withExt = u.pathname.slice(idx + 1);
        return withExt.replace(/\.[^/.]+$/, "");
      }
    }
  } catch {
    // ignore malformed URL
  }
  return "";
}

export async function deleteImage(publicId?: string, url?: string): Promise<void> {
  const resolvedId = publicId || extractPublicIdFromUrl(url);
  if (!resolvedId) return;
  try {
    if (resolvedId.startsWith("local:")) {
      const rel = resolvedId.replace(/^local:/, "");
      const target = path.join(UPLOAD_ROOT, rel);
      await fs.unlink(target).catch(() => undefined);
      return;
    }
    if (isCloudinaryConfigured) {
      await cloudinary.uploader.destroy(resolvedId);
    }
  } catch {
    // Cleanup failure shouldn't crash request
  }
}
