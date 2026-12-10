"use client";

import * as React from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Logo } from "./logo";
import { MapPin, Phone, Mail, Heart } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { formatNumber } from "@/lib/utils/format";
import type { Locale } from "@/i18n/config";
import { useAuthStore } from "@/lib/store/auth";

export function SiteFooter() {
  const locale = useLocale() as Locale;
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [year, setYear] = React.useState<string>(() => formatNumber("2025", locale));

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
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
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
          <div>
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
          <div>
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
          <div>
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
