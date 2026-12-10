import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import {
  BookOpen,
  Heart,
  Users,
  Calendar,
  ArrowRight,
  Sprout,
  GraduationCap,
  HandHeart,
  Snowflake,
  Megaphone,
  AlertTriangle,
  ScrollText,
  Trophy,
  User,
} from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { Button } from "@/components/ui/button";
import { Counter } from "@/components/features/stats-counter";
import { HomePostsFeed } from "@/components/features/home-posts-feed";
import { getPosts } from "@/lib/api/posts";
import { getStats, getSettings } from "@/lib/api/site";
import { getLocalized } from "@/lib/utils/localize";
import { Badge } from "@/components/ui/badge";
import type { Locale } from "@/i18n/config";
import { AccountJoinLink } from "@/components/auth/account-join-link";

/**
 * হিরো সেকশনের "Developed by <নাম>" পিল। ছবি ও নাম আসে ফুটারের
 * Developer Profile সেটিংস থেকে; পোর্টফোলিও থাকলে ক্লিকযোগ্য লিংক হয়।
 */
function DeveloperCredit({
  name,
  avatarUrl,
  portfolio,
  label,
}: {
  name: string;
  avatarUrl?: string;
  portfolio?: string;
  label: string;
}) {
  const className =
    "inline-flex max-w-full items-center gap-2.5 rounded-full border border-border bg-background py-1.5 pl-1.5 pr-5 shadow-sm";
  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <User className="h-5 w-5" />
        )}
      </span>
      <span className="truncate text-sm text-foreground">
        {label}{" "}
        <span className="font-bold text-primary">{name}</span>
      </span>
    </>
  );

  if (!portfolio) {
    return <span className={className}>{content}</span>;
  }

  return (
    <a
      href={portfolio}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40`}
    >
      {content}
    </a>
  );
}

export default async function HomePage() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("home");
  const tCommon = await getTranslations("common");

  const activities = [
    {
      icon: BookOpen,
      title: t("areas.items.madrasaTitle"),
      desc: t("areas.items.madrasaDesc"),
      color: "#1F2A8A",
    },
    {
      icon: HandHeart,
      title: t("areas.items.poorTitle"),
      desc: t("areas.items.poorDesc"),
      color: "#E11D1D",
    },
    {
      icon: AlertTriangle,
      title: t("areas.items.distressTitle"),
      desc: t("areas.items.distressDesc"),
      color: "#0E9F5A",
    },
    {
      icon: GraduationCap,
      title: t("areas.items.educationTitle"),
      desc: t("areas.items.educationDesc"),
      color: "#7C3AED",
    },
    {
      icon: ScrollText,
      title: t("areas.items.quranTitle"),
      desc: t("areas.items.quranDesc"),
      color: "#F59E0B",
    },
    {
      icon: Snowflake,
      title: t("areas.items.winterTitle"),
      desc: t("areas.items.winterDesc"),
      color: "#0EA5E9",
    },
    {
      icon: Megaphone,
      title: t("areas.items.socialTitle"),
      desc: t("areas.items.socialDesc"),
      color: "#EC4899",
    },
    {
      icon: Sprout,
      title: t("areas.items.ramadanTitle"),
      desc: t("areas.items.ramadanDesc"),
      color: "#16A34A",
    },
  ];

  let postsRes: any = null;
  let statsRes: any = null;
  let settingsRes: any = null;

  try {
    [postsRes, statsRes, settingsRes] = await Promise.all([
      getPosts({ page: 1, limit: 6 }),
      getStats(),
      getSettings(),
    ]);
  } catch {
    // Keep SSR resilient if backend is offline
  }

  const posts = postsRes?.data?.items ?? [];
  const totalPages = postsRes?.data?.meta?.totalPages ?? 1;
  const stats = statsRes?.data ?? {
    totalPosts: 0,
    totalMembers: 0,
    totalBeneficiaries: 0,
    years: 6,
  };
  const settings = settingsRes?.data ?? {
    heroTitle: "",
    heroSubtitle: "",
    facebookGroup: "",
  };

  const heroTitleText = getLocalized(settings.heroTitle, locale);
  const heroSubtitleText = getLocalized(settings.heroSubtitle, locale);

  const dev = settings.developer;
  const devName = dev?.name?.trim() || "";

  return (
    <div className="flex flex-col gap-20 pb-20 sm:gap-24 sm:pb-24">
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-0 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        </div>

        <div className="container mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 sm:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="text-center lg:text-left">
              {devName && (
                <div className="mb-5">
                  <DeveloperCredit
                    name={devName}
                    avatarUrl={dev?.avatarUrl}
                    portfolio={dev?.portfolio}
                    label={tCommon("developedBy")}
                  />
                </div>
              )}

              <Badge variant="secondary" className="mb-5 px-4 py-1.5 text-sm">
                {t("heroBadge")}
              </Badge>

              <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                {heroTitleText ? (
                  heroTitleText
                ) : (
                  <>
                    {t("heroTitleLine1")}{" "}
                    <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                      {t("heroTitleHighlight")}
                    </span>
                  </>
                )}
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground lg:mx-0">
                {heroSubtitleText || t("heroSubtitleFallback")}
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
                <AccountJoinLink className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-6 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent/90 sm:w-auto">
                  {t("joinCta")}
                  <ArrowRight className="h-5 w-5" />
                </AccountJoinLink>
                <AccountJoinLink
                  href="/login"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-transparent px-6 text-base font-semibold text-foreground shadow-sm transition-colors hover:bg-muted sm:w-auto"
                >
                  {t("loginCta")}
                </AccountJoinLink>
                <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto">
                  <Link href="/posts">{t("exploreWork")}</Link>
                </Button>
              </div>
            </div>

            <div className="relative mx-auto">
              <div className="relative h-72 w-72 sm:h-96 sm:w-96">
                <div className="absolute inset-0 animate-pulse rounded-full bg-primary/10 blur-2xl" />
                <div className="relative flex h-full w-full items-center justify-center">
                  <div className="overflow-hidden rounded-full bg-white p-4 shadow-2xl ring-1 ring-border">
                    <Image
                      src="/logo.jpg"
                      alt={tCommon("orgName")}
                      width={320}
                      height={320}
                      priority
                      className="h-60 w-60 rounded-full object-contain sm:h-80 sm:w-80"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ STATS ============ */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          <Counter
            value={stats.totalPosts}
            label={t("stats.totalPosts")}
            suffix="+"
            icon={<ScrollText className="h-6 w-6" />}
            color="#1F2A8A"
          />
          <Counter
            value={stats.totalMembers}
            label={t("stats.totalMembers")}
            suffix="+"
            icon={<Users className="h-6 w-6" />}
            color="#0E9F5A"
          />
          <Counter
            value={stats.totalBeneficiaries}
            label={t("stats.totalBeneficiaries")}
            suffix="+"
            icon={<Heart className="h-6 w-6" />}
            color="#E11D1D"
          />
          <Counter
            value={stats.years}
            label={t("stats.years")}
            icon={<Calendar className="h-6 w-6" />}
            color="#7C3AED"
          />
        </div>
      </section>

      {/* ============ LATEST POSTS ============ */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="muted" className="mb-3">
              {t("latest.badge")}
            </Badge>
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
              {t("latest.title")}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {t("latest.subtitle")}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/posts">
              {t("latest.viewAll")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <HomePostsFeed
          initialPosts={posts}
          initialHasMore={totalPages > 1}
        />
      </section>

      {/* ============ ACTIVITY AREAS ============ */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="muted" className="mb-3">
            {t("areas.badge")}
          </Badge>
          <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
            {t("areas.title")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            {t("areas.subtitle")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {activities.map((activity) => {
            const Icon = activity.icon;
            return (
              <div
                key={activity.title}
                className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform group-hover:scale-110"
                  style={{
                    backgroundColor: `${activity.color}15`,
                    color: activity.color,
                  }}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-bold text-foreground">
                  {activity.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {activity.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============ JOIN CTA ============ */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-[#2d3bb0] px-6 py-16 text-center text-white sm:px-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              {t("cta.title")}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/85">
              {t("cta.subtitle")}
            </p>
            <AccountJoinLink className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent/90">
              {t("cta.button")}
              <ArrowRight className="h-5 w-5" />
            </AccountJoinLink>
          </div>
        </div>
      </section>

      {/* ============ FACEBOOK GROUP ============ */}
      <section className="container mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-8 rounded-3xl border border-border bg-card p-8 shadow-sm sm:p-12 lg:grid-cols-2">
          <div>
            <Badge variant="muted" className="mb-3">
              {t("facebook.badge")}
            </Badge>
            <h2 className="text-3xl font-bold text-foreground">
              {t("facebook.title")}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              {t("facebook.desc")}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
              <Trophy className="h-4 w-4" />
              <span>{t("facebook.perk")}</span>
            </div>
            <Button
              asChild
              size="lg"
              className="mt-6 text-white"
              style={{ backgroundColor: "#1877F2" }}
            >
              <a
                href={
                  settings.facebookGroup ||
                  "https://www.facebook.com/groups/2590667441193538"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                <FacebookIcon className="h-5 w-5" />
                {t("facebook.button")}
              </a>
            </Button>
          </div>
          <div className="flex justify-center">
            <div className="flex h-48 w-48 items-center justify-center rounded-full bg-[#1877F2]/10">
              <FacebookIcon className="h-24 w-24 text-[#1877F2]" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
