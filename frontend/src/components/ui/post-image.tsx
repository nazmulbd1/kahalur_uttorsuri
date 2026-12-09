"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iOSIgdmVyc2lvbj0iMS4xIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxNiIgaGVpZ2h0PSI5IiBmaWxsPSIjZTI4ZTAiIGZpbGwtb3BhY2l0eT0iMC4xOCIvPjwvc3ZnPg==";

export interface PostImageProps extends Omit<ImageProps, "src" | "alt"> {
  src?: string | null;
  alt: string;
  fallbackClassName?: string;
  fallbackIconClassName?: string;
}

export function PostImage({
  src,
  alt,
  className,
  fallbackClassName,
  fallbackIconClassName,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  ...props
}: PostImageProps) {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted text-muted-foreground",
          props.fill && "absolute inset-0",
          fallbackClassName
        )}
      >
        <ImageIcon className={cn("h-8 w-8 opacity-50", fallbackIconClassName)} />
      </div>
    );
  }

  const isLocalPreview =
    src.startsWith("blob:") || src.startsWith("data:");
  const isLocalServerUrl =
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(src);

  return (
    <Image
      src={src}
      alt={alt}
      sizes={sizes}
      placeholder={isLocalPreview ? "empty" : "blur"}
      blurDataURL={isLocalPreview ? undefined : BLUR_DATA_URL}
      unoptimized={isLocalPreview || isLocalServerUrl || props.unoptimized}
      className={className}
      onError={() => setHasError(true)}
      {...props}
    />
  );
}
