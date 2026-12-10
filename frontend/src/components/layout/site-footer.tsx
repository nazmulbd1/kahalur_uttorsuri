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

  return (
    <footer className="border-t border-border bg-card mt-16">
      <div className="container mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-3">
            <Logo />
            <p className="text-sm text-muted-foreground leading-relaxed">
              {tCommon("footer.description")}
            </p>
            <a
              href="https://www.facebook.com/groups/kahaluruttorsuri"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <FacebookIcon className="h-4 w-4" />
              {tCommon("footer.joinFacebook")}
            </a>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
              {tCommon("footer.quickLinks")}
            </h3>
            <ul className="space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Important */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
              {tCommon("footer.important")}
            </h3>
            <ul className="space-y-2.5">
              {!isAuthenticated && (
                <li>
                  <Link
                    href="/join"
                    className="text-sm text-muted-foreground hover:text-primary"
                  >
                    {tCommon("footer.becomeMember")}
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/login"
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  {tCommon("footer.memberLogin")}
                </Link>
              </li>
              <li>
                <Link
                  href="/chat"
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  {tCommon("footer.groupChat")}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-sm text-muted-foreground hover:text-primary"
                >
                  {tCommon("footer.feedback")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
              {tCommon("footer.contact")}
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{tCommon("footer.address")}</span>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                <span>{tCommon("footer.phone")}</span>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                <span>{tCommon("footer.email")}</span>
              </li>
            </ul>
          </div>

          {/* Developer Profile */}
          {hasDeveloper && dev && (
            <div className="sm:col-span-2 lg:col-span-3">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-foreground">
                {tCommon("footer.developerCard.heading")}
              </h3>
              <div className="rounded-2xl border border-border bg-background p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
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
                  {(devName || devTitle) && (
                    <div className="min-w-0">
                      {devName && (
                        <p className="truncate font-semibold text-foreground">
                          {devName}
                        </p>
                      )}
                      {devTitle && (
                        <span className="mt-1 inline-block rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {devTitle}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {devBio && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {devBio}
                  </p>
                )}

                {(dev.phone || whatsappDigits || dev.email) && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {dev.phone && (
                      <a
                        href={`tel:${dev.phone}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1e3a8a] px-2 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {tCommon("footer.developerCard.call")}
                      </a>
                    )}
                    {whatsappDigits && (
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#16a34a] px-2 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {tCommon("footer.developerCard.whatsapp")}
                      </a>
                    )}
                    {dev.email && (
                      <a
                        href={`mailto:${dev.email}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#1e3a8a] px-2 py-2 text-xs font-semibold text-[#1e3a8a] transition-colors hover:bg-[#1e3a8a]/5"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {tCommon("footer.developerCard.email")}
                      </a>
                    )}
                  </div>
                )}

                {(dev.linkedin || dev.github || dev.portfolio) && (
                  <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#1e3a8a]">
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
          )}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            {tCommon("footer.copyright", { year })}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            {tCommon("footer.madeForLeft")}{" "}
            <Heart className="h-4 w-4 fill-accent text-accent" />{" "}
            {tCommon("footer.madeForRight")}
          </p>
        </div>
      </div>
    </footer>
  );
}
