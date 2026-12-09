"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils/cn";

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: number;
}

export function Logo({ className, showText = true, size = 44 }: LogoProps) {
  const t = useTranslations("common");

  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2.5", className)}
      aria-label={t("homeAriaLabel")}
    >
      <div className="relative shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-primary/20">
        <Image
          src="/logo.jpg"
          alt={t("logoAlt")}
          width={size}
          height={size}
          priority
          className="object-cover"
        />
      </div>
      {showText && (
        <div className="flex flex-col leading-tight">
          <span className="text-base font-bold text-primary sm:text-lg">
            {t("orgName")}
          </span>
          <span className="text-[10px] font-semibold text-success">
            {t("established")}
          </span>
        </div>
      )}
    </Link>
  );
}
