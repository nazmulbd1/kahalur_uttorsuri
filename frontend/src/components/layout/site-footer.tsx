"use client";

import * as React from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "./logo";
import { MapPin, Phone, Mail, Heart, MessageCircle, User } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { formatNumber } from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import { getSettings } from "@/lib/api/site";
import type { Locale } from "@/i18n/config";
import { useAuthStore } from "@/lib/store/auth";

const linkClass =
  "inline-block text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:text-primary focus-visible:underline";

const headingClass = "mb-4 text-base font-semibold text-foreground";

export function SiteFooter() {
  const locale = useLocale() as Locale;
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [year, setYear] = React.useState<string>(() => formatNumber("2025", locale));

  const { data: settingsData } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });

  const dev = settingsData?.data?.developer;
  const devName = dev?.name?.trim() || "";
  const devTitle = getLocalized(dev?.title, locale);
  const devBio = getLocalized(dev?.bio, locale);
  const whatsappDigits = (dev?.whatsapp || "").replace(/\D/g, "");
  const hasDeveloper = Boolean(
    devName ||
      dev?.avatarUrl ||
      devTitle ||
      devBio ||
      dev?.phone ||
      whatsappDigits ||
      dev?.email ||
      dev?.linkedin ||
      dev?.github ||
      dev?.portfolio
  );

  React.useEffect(() => {
    setYear(formatNumber(new Date().getFullYear(), locale));
  }, [locale]);

  const quickLinks = [
    { href: "/", label: tNav("home") },
    { href: "/posts", label: tNav("posts") },
    { href: "/archive", label: tNav("archive") },
    { href: "/about", label: tNav("about") },
    { href: "/team", label: tNav("team") },
    { href: "/contact", label: tNav("contact") },
  ];

  const importantLinks = [
    ...(!isAuthenticated
      ? [{ href: "/join", label: tCommon("footer.becomeMember") }]
      : []),
    { href: "/login", label: tCommon("footer.memberLogin") },
    { href: "/chat", label: tCommon("footer.groupChat") },
    { href: "/contact", label: tCommon("footer.feedback") },
  ];

  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Main grid: 2 cols (mobile/tablet) → 12 cols (desktop) */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-12">
          {/* Brand (mobile: full width) */}
          <div className="col-span-2 space-y-4 lg:col-span-4">
            <Logo />
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              {tCommon("footer.description")}
            </p>
            <a
              href="https://www.facebook.com/groups/2590667441193538"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/5"
            >
              <FacebookIcon className="h-4 w-4" />
              {tCommon("footer.joinFacebook")}
            </a>
          </div>

          {/* Quick Links */}
          <nav aria-label={tCommon("footer.quickLinks")} className="lg:col-span-2">
            <h3 className={headingClass}>{tCommon("footer.quickLinks")}</h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Important */}
          <nav aria-label={tCommon("footer.important")} className="lg:col-span-2">
            <h3 className={headingClass}>{tCommon("footer.important")}</h3>
            <ul className="space-y-2.5">
              {importantLinks.map((link) => (
                <li key={`${link.href}-${link.label}`}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact (mobile: full width) */}
          <div className="col-span-2 lg:col-span-4">
            <h3 className={headingClass}>{tCommon("footer.contact")}</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="pt-1.5 leading-snug">{tCommon("footer.address")}</span>
              </li>
              <li className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Phone className="h-4 w-4" />
                </span>
                <span className="pt-1.5 leading-snug">{tCommon("footer.phone")}</span>
              </li>
              <li className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Mail className="h-4 w-4" />
                </span>
                <span className="break-all pt-1.5 leading-snug">{tCommon("footer.email")}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Developer card: full width, stacks on mobile, side-by-side on larger screens */}
        {hasDeveloper && dev && (
          <section
            aria-label={tCommon("footer.developerCard.heading")}
            className="mt-10 rounded-2xl border border-border bg-background p-5 sm:p-6"
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              {/* Identity */}
              <div className="flex min-w-0 items-start gap-4 md:max-w-xl">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary sm:h-16 sm:w-16">
                  {dev.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dev.avatarUrl}
                      alt={devName || "developer"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-7 w-7" />
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    {tCommon("footer.developerCard.heading")}
                  </p>
                  {devName && (
                    <p className="mt-0.5 truncate text-base font-semibold text-foreground">
                      {devName}
                    </p>
                  )}
                  {devTitle && (
                    <span className="mt-1 inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {devTitle}
                    </span>
                  )}
                  {devBio && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {devBio}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3 md:items-end">
                {(dev.phone || whatsappDigits || dev.email) && (
                  <div className="flex flex-wrap gap-2">
                    {dev.phone && (
                      <a
                        href={`tel:${dev.phone}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1e3a8a] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:flex-none"
                      >
                        <Phone className="h-4 w-4" />
                        {tCommon("footer.developerCard.call")}
                      </a>
                    )}
                    {whatsappDigits && (
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:flex-none"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {tCommon("footer.developerCard.whatsapp")}
                      </a>
                    )}
                    {dev.email && (
                      <a
                        href={`mailto:${dev.email}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#1e3a8a] px-4 py-2 text-sm font-semibold text-[#1e3a8a] transition-colors hover:bg-[#1e3a8a]/5 sm:flex-none"
                      >
                        <Mail className="h-4 w-4" />
                        {tCommon("footer.developerCard.email")}
                      </a>
                    )}
                  </div>
                )}

                {(dev.linkedin || dev.github || dev.portfolio) && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-[#1e3a8a]">
                    {dev.linkedin && (
                      <a
                        href={dev.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        {tCommon("footer.developerCard.linkedin")}
                      </a>
                    )}
                    {dev.github && (
                      <a
                        href={dev.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        {tCommon("footer.developerCard.github")}
                      </a>
                    )}
                    {dev.portfolio && (
                      <a
                        href={dev.portfolio}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline"
                      >
                        {tCommon("footer.developerCard.portfolio")}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-center sm:flex-row sm:text-left">
          <p className="text-sm text-muted-foreground">
            {tCommon("footer.copyright", { year })}
          </p>
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
            {tCommon("footer.madeForLeft")}
            <Heart className="h-4 w-4 fill-accent text-accent" aria-hidden="true" />
            {tCommon("footer.madeForRight")}
          </p>
        </div>
      </div>
    </footer>
  );
}