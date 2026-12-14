import type { Metadata } from "next";
import { Suspense } from "react";
import { Hind_Siliguri, Inter, Anek_Bangla } from "next/font/google";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import "./globals.css";
import { Providers } from "@/components/providers";
import {
  AuthInitializer,
  ChromeHeader,
  ChromeFooter,
} from "@/components/layout/site-chrome";
import type { Locale } from "@/i18n/config";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const anekBangla = Anek_Bangla({
  variable: "--font-anek",
  subsets: ["bengali"],
  weight: ["700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("common");

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: t("meta.titleDefault"),
      template: t("meta.titleTemplate"),
    },
    description: t("meta.description"),
    keywords:
      locale === "bn"
        ? [
            "কাহালুর উত্তরসূরী",
            "আমরা কাহালুর উত্তরসূরী",
            "কাহালু",
            "বগুড়া",
            "স্বেচ্ছাসেবী সংগঠন",
            "সেবা",
            "মাদ্রাসা সহায়তা",
            "এতিমখানা",
            "গরীব সহায়তা",
          ]
        : [
            "Kahalur Uttorshuri",
            "Kahalur Uttorsuri",
            "Kahalu",
            "Bogura",
            "Voluntary organization",
            "Charity",
            "Madrasa support",
            "Orphanage",
          ],
    authors: [{ name: t("orgName") }],
    openGraph: {
      type: "website",
      locale: locale === "bn" ? "bn_BD" : "en_US",
      url: siteUrl,
      title: t("meta.ogTitle"),
      description: t("meta.ogDescription"),
      siteName: t("orgName"),
      images: [
        {
          url: "/logo.jpg",
          width: 1024,
          height: 1024,
          alt: t("logoAlt"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t("meta.ogTitle"),
      description: t("meta.description"),
      images: ["/logo.jpg"],
    },
    icons: {
      icon: "/logo.jpg",
      shortcut: "/logo.jpg",
      apple: "/logo.jpg",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${hindSiliguri.variable} ${anekBangla.variable} h-full`}
    >
      <body
        suppressHydrationWarning
        className="flex min-h-dvh flex-col bg-background text-foreground antialiased"
      >
        <Providers locale={locale} messages={messages}>
          <AuthInitializer />
          <div className="flex min-h-dvh flex-col">
            <Suspense fallback={null}>
              <ChromeHeader />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Suspense fallback={null}>
              <ChromeFooter />
            </Suspense>
          </div>
        </Providers>
      </body>
    </html>
  );
}
