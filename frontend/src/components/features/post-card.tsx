"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { Calendar, ArrowRight, Camera } from "lucide-react";
import type { Post } from "@/types";
import { formatDate, formatNumber } from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import { getPostCoverUrl, getPostImagesCount } from "@/lib/utils/post-images";
import { Badge } from "@/components/ui/badge";
import { PostImage } from "@/components/ui/post-image";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import type { Locale } from "@/i18n/config";

interface PostCardProps {
  post: Post;
  index?: number;
  variant?: "default" | "featured";
}

export function PostCard({
  post,
  index = 0,
  variant = "default",
}: PostCardProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("posts");
  const tCommon = useTranslations("common");
  const category =
    typeof post.category === "object" ? post.category : null;
  const title = getLocalized(post.title, locale);
  const excerpt = getLocalized(post.excerpt, locale);
  const catName = category ? getLocalized(category.name, locale) : "";
  const coverUrl = getPostCoverUrl(post);
  const imagesCount = getPostImagesCount(post);
  const isFeatured = variant === "featured";

  const mediaBlock = (
    <div
      className={cn(
        "relative aspect-video overflow-hidden bg-muted",
        isFeatured && "md:h-full"
      )}
    >
      {coverUrl ? (
        <PostImage
          src={coverUrl}
          alt={title}
          fill
          sizes={
            isFeatured
              ? "(max-width: 768px) 100vw, 50vw"
              : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          }
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/90 via-primary to-[#2d3bb0] p-6 text-white">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow-md">
            <Image
              src="/logo.jpg"
              alt={tCommon("orgName")}
              width={52}
              height={52}
              className="rounded-full object-cover"
            />
          </div>
          <span className="text-xs font-semibold tracking-wide text-white/90">
            {tCommon("orgName")}
          </span>
        </div>
      )}

      {category && (
        <Badge
          className="absolute left-3 top-3 z-10 shadow-sm backdrop-blur"
          style={{ backgroundColor: category.color, color: "#fff" }}
        >
          {catName}
        </Badge>
      )}

      {imagesCount > 1 && (
        <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          <Camera className="h-3.5 w-3.5" />
          <span>{formatNumber(imagesCount, locale)}</span>
        </span>
      )}
    </div>
  );

  const bodyBlock = (
    <div
      className={cn(
        "flex flex-1 flex-col",
        isFeatured ? "justify-center p-6 sm:p-8" : "p-5"
      )}
    >
      <div className="mb-2.5 flex items-center gap-2 whitespace-nowrap text-xs text-muted-foreground">
        {isFeatured && (
          <>
            <Badge variant="secondary" className="text-[11px] font-semibold">
              {t("featuredBadge")}
            </Badge>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <time dateTime={post.eventDate}>
            {formatDate(post.eventDate, locale)}
          </time>
        </span>
      </div>

      <h3
        className={cn(
          "mb-2 line-clamp-2 font-bold leading-snug text-foreground transition-colors group-hover:text-primary",
          isFeatured ? "text-xl sm:text-2xl" : "text-lg"
        )}
      >
        {title}
      </h3>

      <p
        className={cn(
          "mb-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground",
          !isFeatured && "flex-1"
        )}
      >
        {excerpt}
      </p>

      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        {t("readMore")}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </div>
  );

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.4) }}
      className="h-full"
    >
      <Link href={`/posts/${post.slug}`} className="group block h-full">
        <div
          className={cn(
            "h-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
            isFeatured ? "grid md:grid-cols-2" : "flex flex-col"
          )}
        >
          {mediaBlock}
          {bodyBlock}
        </div>
      </Link>
    </motion.article>
  );
}

export function PostCardSkeleton({
  variant = "default",
}: {
  variant?: "default" | "featured";
}) {
  if (variant === "featured") {
    return (
      <div className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-2">
        <Skeleton className="aspect-video w-full rounded-none" />
        <div className="flex flex-col justify-center space-y-3 p-6 sm:p-8">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-7 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
