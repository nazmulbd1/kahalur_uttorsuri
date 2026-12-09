"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { notFound } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  Tag,
  Share2,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  Eye,
} from "lucide-react";
import { getPost, getRelatedPosts } from "@/lib/api/posts";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  isAfterDhakaDay,
} from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import {
  normalizePostImages,
  getPostCoverUrl,
  type NormalizedPostImage,
} from "@/lib/utils/post-images";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PostImage } from "@/components/ui/post-image";
import { PostCard } from "@/components/features/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default function PostDetailPage({ params }: PageProps) {
  const { slug } = React.use(params);
  const locale = useLocale() as Locale;
  const t = useTranslations("posts");
  const tCommon = useTranslations("common");

  const { data: postRes, isLoading, isError } = useQuery({
    queryKey: ["post", slug],
    queryFn: () => getPost(slug),
    retry: false,
  });

  const { data: relatedRes } = useQuery({
    queryKey: ["related", slug],
    queryFn: () => getRelatedPosts(slug),
    enabled: !!slug,
  });

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);
  const touchStartX = React.useRef<number | null>(null);

  const post = postRes?.data;
  const images = React.useMemo<NormalizedPostImage[]>(
    () => normalizePostImages(post),
    [post]
  );

  const closeLightbox = React.useCallback(() => setLightboxIndex(null), []);
  const nextImage = React.useCallback(
    () =>
      setLightboxIndex((i) =>
        i === null || images.length === 0 ? null : (i + 1) % images.length
      ),
    [images.length]
  );
  const prevImage = React.useCallback(
    () =>
      setLightboxIndex((i) =>
        i === null || images.length === 0
          ? null
          : (i - 1 + images.length) % images.length
      ),
    [images.length]
  );

  React.useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowRight") nextImage();
      else if (e.key === "ArrowLeft") prevImage();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, closeLightbox, nextImage, prevImage]);

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <div className="mt-6 space-y-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      </div>
    );
  }

  // Hidden বা Draft পোস্টের slug খুললে পাবলিক পেজে ৪০৪ দেখাবে
  if (isError || !post || post.status !== "published") {
    notFound();
  }

  const category = typeof post.category === "object" ? post.category : null;
  const related = relatedRes?.data ?? [];
  const title = getLocalized(post.title, locale);
  const content = getLocalized(post.content, locale);
  const catName = category ? getLocalized(category.name, locale) : "";
  const coverUrl = getPostCoverUrl(post);
  const coverImageIndex = Math.max(
    0,
    images.findIndex((i) => i.url === coverUrl)
  );
  const postedAt = post.publishedAt || post.createdAt;

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t("linkCopied"));
      }
    } catch {
      /* cancelled */
    }
  };

  const renderGalleryItem = (
    img: NormalizedPostImage,
    idx: number,
    wrapperClass: string,
    sizes: string,
    overlayCount?: number
  ) => {
    const hasDimensions = Boolean(img.width && img.height);
    const captionText = img.caption ? getLocalized(img.caption, locale) : "";

    return (
      <button
        key={`${img.url}-${idx}`}
        type="button"
        onClick={() => setLightboxIndex(idx)}
        className={cn(
          "group relative overflow-hidden rounded-xl bg-muted text-left",
          wrapperClass
        )}
        style={
          hasDimensions && images.length === 1
            ? { aspectRatio: `${img.width} / ${img.height}` }
            : undefined
        }
        aria-label={t("viewImageAria", {
          title,
          index: formatNumber(idx + 1, locale),
        })}
      >
        {hasDimensions && images.length === 1 ? (
          <PostImage
            src={img.url}
            alt={captionText || t("imageAlt", { title, index: formatNumber(idx + 1, locale) })}
            width={img.width}
            height={img.height}
            sizes={sizes}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <PostImage
            src={img.url}
            alt={captionText || t("imageAlt", { title, index: formatNumber(idx + 1, locale) })}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}

        {overlayCount && overlayCount > 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-extrabold text-white backdrop-blur-[1px] transition-colors group-hover:bg-black/65">
            {t("morePhotosOverlay", { count: formatNumber(overlayCount, locale) })}
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/30">
            <ZoomIn className="h-8 w-8 text-white opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        )}
      </button>
    );
  };

  const activeLightboxImg =
    lightboxIndex !== null ? images[lightboxIndex] : null;
  const activeCaption = activeLightboxImg?.caption
    ? getLocalized(activeLightboxImg.caption, locale)
    : "";

  return (
    <article className="container mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/posts"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ChevronLeft className="h-4 w-4" /> {t("backToAll")}
      </Link>

      {/* Hero Cover (16:9, max height bounded) */}
      <button
        type="button"
        onClick={() => images.length > 0 && setLightboxIndex(coverImageIndex)}
        className="group relative mb-8 block aspect-video max-h-[540px] w-full overflow-hidden rounded-2xl bg-muted text-left shadow-sm"
        aria-label={t("viewLargeImage")}
      >
        {coverUrl ? (
          <PostImage
            src={coverUrl}
            alt={title}
            fill
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            priority
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-primary/90 via-primary to-[#2d3bb0] p-6 text-white">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 shadow-lg">
              <Image
                src="/logo.jpg"
                alt={tCommon("orgName")}
                width={60}
                height={60}
                className="rounded-full object-cover"
              />
            </div>
            <span className="text-sm font-semibold text-white/90">
              {tCommon("orgName")}
            </span>
          </div>
        )}
      </button>

      {/* Title */}
      <h1 className="mb-4 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
        {title}
      </h1>

      {/* Meta: 📅 কাজের তারিখ · ক্যাটাগরি · 👁 ভিউ সংখ্যা */}
      <div className="mb-6 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 shrink-0" />
            <time dateTime={post.eventDate}>
              {formatDate(post.eventDate, locale)}
            </time>
          </span>
          {category && (
            <>
              <span aria-hidden="true">·</span>
              <Badge style={{ backgroundColor: category.color, color: "#fff" }}>
                <Tag className="mr-1 h-3 w-3" />
                {catName}
              </Badge>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-4 w-4 shrink-0" />
            <span>
              {t("viewsCount", { count: formatNumber(post.views ?? 0, locale) })}
            </span>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            aria-label={t("shareAria")}
            className="ml-auto"
          >
            <Share2 className="h-4 w-4" /> {t("share")}
          </Button>
        </div>

        {postedAt && (
          <p className="text-xs text-muted-foreground">
            <time dateTime={postedAt}>
              {t("postedAtLabel", {
                author: t("byOrganization"),
                dateTime: formatDateTime(postedAt, locale),
              })}
            </time>
          </p>
        )}
      </div>

      {/* Content */}
      <div
        className={cn(
          "prose max-w-none text-foreground [&>p]:my-4 [&>h2]:mt-8 [&>h2]:mb-4 [&>h2]:text-2xl [&>h2]:font-bold [&>h3]:mt-6 [&>h3]:mb-3 [&>h3]:text-xl [&>h3]:font-semibold [&>ul]:list-disc [&>ul]:pl-6 [&>ol]:list-decimal [&>ol]:pl-6 [&>blockquote]:border-l-4 [&>blockquote]:border-primary/40 [&>blockquote]:pl-4 [&>blockquote]:italic [&>img]:rounded-xl",
          locale === "bn"
            ? "text-[17px] leading-[1.95] [&>p]:leading-[1.95]"
            : "text-[17px] leading-[1.8] [&>p]:leading-[1.8]"
        )}
        dangerouslySetInnerHTML={{ __html: content }}
      />

      {(post.updatedBy ||
        post.editedAt ||
        (post.updatedAt && postedAt && isAfterDhakaDay(post.updatedAt, postedAt))) && (
        <p className="mt-6 text-xs text-muted-foreground">
          {t("updatedAtLabel", {
            date: formatDate(post.editedAt || post.updatedAt, locale),
          })}
        </p>
      )}

      {/* Dynamic Photo Gallery (including cover) */}
      {images.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold">
            {t("galleryTitle", { count: formatNumber(images.length, locale) })}
          </h2>

          {images.length === 1 && (
            <div className="w-full">
              {renderGalleryItem(
                images[0],
                0,
                "w-full aspect-video",
                "(max-width: 1024px) 100vw, 1024px"
              )}
            </div>
          )}

          {images.length === 2 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {images.map((img, i) =>
                renderGalleryItem(
                  img,
                  i,
                  "aspect-video w-full",
                  "(max-width: 640px) 100vw, 50vw"
                )
              )}
            </div>
          )}

          {images.length === 3 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {renderGalleryItem(
                images[0],
                0,
                "aspect-video w-full sm:col-span-2 sm:aspect-auto sm:min-h-[340px]",
                "(max-width: 640px) 100vw, 66vw"
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
                {renderGalleryItem(
                  images[1],
                  1,
                  "aspect-video w-full",
                  "(max-width: 640px) 50vw, 33vw"
                )}
                {renderGalleryItem(
                  images[2],
                  2,
                  "aspect-video w-full",
                  "(max-width: 640px) 50vw, 33vw"
                )}
              </div>
            </div>
          )}

          {images.length >= 4 && (
            <div className="grid grid-cols-2 gap-3">
              {images.slice(0, 4).map((img, i) =>
                renderGalleryItem(
                  img,
                  i,
                  "aspect-video w-full",
                  "(max-width: 768px) 50vw, 450px",
                  i === 3 && images.length > 4 ? images.length - 4 : undefined
                )
              )}
            </div>
          )}
        </section>
      )}

      {/* Lightbox (no download, swipe, keyboard, caption, counter) */}
      {lightboxIndex !== null && activeLightboxImg && (
        <div
          className="fixed inset-0 z-50 flex select-none flex-col items-center justify-center bg-black/92 p-4"
          onClick={closeLightbox}
          onContextMenu={(e) => e.preventDefault()}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) > 45) {
              if (delta < 0) nextImage();
              else prevImage();
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-label={t("lightboxAria")}
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
            onClick={closeLightbox}
            aria-label={t("close")}
          >
            <X className="h-6 w-6" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:left-5"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                aria-label={t("prevImage")}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20 sm:right-5"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                aria-label={t("nextImage")}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="relative h-[75vh] w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            <PostImage
              src={activeLightboxImg.url}
              alt={
                activeCaption ||
                t("imageAlt", {
                  title,
                  index: formatNumber(lightboxIndex + 1, locale),
                })
              }
              fill
              sizes="100vw"
              draggable={false}
              className="pointer-events-none select-none object-contain"
            />
          </div>

          <div className="mt-3 flex flex-col items-center gap-2 text-center">
            {activeCaption && (
              <p className="max-w-2xl rounded-lg bg-black/60 px-4 py-1.5 text-sm text-white">
                {activeCaption}
              </p>
            )}
            <div className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium text-white">
              {formatNumber(lightboxIndex + 1, locale)} /{" "}
              {formatNumber(images.length, locale)}
            </div>
          </div>
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-16 border-t border-border pt-10">
          <h2 className="mb-6 text-2xl font-bold">{t("relatedPosts")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.slice(0, 3).map((p, i) => (
              <PostCard key={p._id} post={p} index={i} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
