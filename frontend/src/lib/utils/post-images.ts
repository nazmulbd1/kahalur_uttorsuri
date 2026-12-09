import type { LocalizedString, Post, PostImageAsset } from "@/types";

export interface NormalizedPostImage {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  caption?: LocalizedString;
}

export function normalizePostImages(
  post?: Pick<Post, "images" | "coverImage"> | null
): NormalizedPostImage[] {
  if (!post) return [];
  const rawList = Array.isArray(post.images) ? post.images : [];
  const list: NormalizedPostImage[] = rawList
    .map((item: string | PostImageAsset): NormalizedPostImage | null => {
      if (typeof item === "string") {
        return item ? { url: item } : null;
      }
      if (item && typeof item === "object" && item.url) {
        return {
          url: item.url,
          publicId: item.publicId,
          width: item.width,
          height: item.height,
          caption: item.caption,
        };
      }
      return null;
    })
    .filter((x): x is NormalizedPostImage => Boolean(x));

  if (list.length === 0 && post.coverImage) {
    if (typeof post.coverImage === "string") {
      return [{ url: post.coverImage }];
    }
    if (post.coverImage.url) {
      return [
        {
          url: post.coverImage.url,
          publicId: post.coverImage.publicId,
          width: post.coverImage.width,
          height: post.coverImage.height,
        },
      ];
    }
  }
  return list;
}

export function getPostCoverUrl(
  post?: Pick<Post, "images" | "coverImage"> | null
): string {
  if (!post) return "";
  if (typeof post.coverImage === "string" && post.coverImage) {
    return post.coverImage;
  }
  if (post.coverImage && typeof post.coverImage === "object" && post.coverImage.url) {
    return post.coverImage.url;
  }
  const normalized = normalizePostImages(post);
  return normalized[0]?.url || "";
}

export function getPostImagesCount(
  post?: Pick<Post, "images" | "coverImage" | "imagesCount"> | null
): number {
  if (!post) return 0;
  if (typeof post.imagesCount === "number") return post.imagesCount;
  return normalizePostImages(post).length;
}

export async function compressImageFile(
  file: File,
  maxWidth = 1920,
  quality = 0.8
): Promise<{ file: File; width: number; height: number }> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return { file, width: 1200, height: 675 };
  }
  // SVG / GIF সরাসরি রাখা হয় যাতে অ্যানিমেশন বা ভেক্টর নষ্ট না হয়
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return { file, width: 1200, height: 675 };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = objectUrl;
    });

    const origW = img.naturalWidth || 1200;
    const origH = img.naturalHeight || 675;
    const scale = origW > maxWidth ? maxWidth / origW : 1;
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { file, width: targetW, height: targetH };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime =
      file.type === "image/png" ? "image/png" : "image/webp";

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, quality)
    );

    if (!blob) {
      return { file, width: targetW, height: targetH };
    }

    // সাইজ না কমলে ও প্রস্থ ইতিমধ্যে ছোট থাকলে মূল ফাইল রাখুন
    if (blob.size >= file.size && origW <= maxWidth) {
      return { file, width: origW, height: origH };
    }

    const ext = outputMime === "image/png" ? ".png" : ".webp";
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    const compressedFile = new File([blob], `${baseName}${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });

    return { file: compressedFile, width: targetW, height: targetH };
  } catch {
    return { file, width: 1200, height: 675 };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
