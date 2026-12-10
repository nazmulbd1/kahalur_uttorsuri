import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  Target,
  Eye,
  Heart,
  ArrowRight,
  BookOpen,
  HandHeart,
  AlertTriangle,
  GraduationCap,
  ScrollText,
  Snowflake,
  Megaphone,
  Sprout,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountJoinLink } from "@/components/auth/account-join-link";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.about");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function AboutPage() {
  const t = await getTranslations("common.about");
  const tCommon = await getTranslations("common");

  const timeline = [
    {
      year: t("timeline.y2020Year"),
      title: t("timeline.y2020Title"),
      desc: t("timeline.y2020Desc"),
    },
    {
      year: t("timeline.y2021Year"),
      title: t("timeline.y2021Title"),
      desc: t("timeline.y2021Desc"),
    },
    {
      year: t("timeline.y2022Year"),
      title: t("timeline.y2022Title"),
      desc: t("timeline.y2022Desc"),
    },
    {
      year: t("timeline.y2023Year"),
      title: t("timeline.y2023Title"),
      desc: t("timeline.y2023Desc"),
    },
    {
      year: t("timeline.y2024Year"),
      title: t("timeline.y2024Title"),
      desc: t("timeline.y2024Desc"),
    },
    {
      year: t("timeline.y2025Year"),
      title: t("timeline.y2025Title"),
      desc: t("timeline.y2025Desc"),
    },
  ];

  const workTypes = [
    {
      icon: BookOpen,
      title: t("workItems.madrasaTitle"),
      desc: t("workItems.madrasaDesc"),
      color: "#1F2A8A",
    },
    {
      icon: HandHeart,
      title: t("workItems.poorTitle"),
      desc: t("workItems.poorDesc"),
      color: "#E11D1D",
    },
    {
      icon: AlertTriangle,
      title: t("workItems.distressTitle"),
      desc: t("workItems.distressDesc"),
      color: "#0E9F5A",
    },
    {
      icon: GraduationCap,
      title: t("workItems.educationTitle"),
      desc: t("workItems.educationDesc"),
      color: "#7C3AED",
    },
    {
      icon: ScrollText,
      title: t("workItems.quranTitle"),
      desc: t("workItems.quranDesc"),
      color: "#F59E0B",
    },
    {
      icon: Megaphone,
      title: t("workItems.awarenessTitle"),
      desc: t("workItems.awarenessDesc"),
      color: "#EC4899",
    },
    {
      icon: Sprout,
      title: t("workItems.ramadanTitle"),
      desc: t("workItems.ramadanDesc"),
      color: "#16A34A",
    },
    {
      icon: Snowflake,
      title: t("workItems.winterTitle"),
      desc: t("workItems.winterDesc"),
      color: "#0EA5E9",
    },
    {
      icon: Trophy,
      title: t("workItems.quizTitle"),
      desc: t("workItems.quizDesc"),
      color: "#1877F2",
    },
  ];

  return (
    <div className="flex flex-col gap-20 pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 to-transparent">
        <div className="container mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <Badge variant="muted" className="mb-4">{t("badge")}</Badge>
              <h1 className="text-4xl font-extrabold leading-tight text-foreground sm:text-5xl">
                {t("heroTitlePrefix")} <br />
                <span className="text-primary">{t("heroTitleHighlight")}</span>
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                {t("heroDesc")}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <AccountJoinLink className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-base font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent/90">
                  {t("joinBtn")} <ArrowRight className="h-5 w-5" />
                </AccountJoinLink>
                <Button asChild size="lg" variant="outline">
                  <Link href="/contact">{t("contactBtn")}</Link>
                </Button>
              </div>
            </div>
            <div className="flex justify-center">
              <div className="overflow-hidden rounded-full bg-white p-5 shadow-2xl ring-1 ring-border">
                <Image
                  src="/logo.jpg"
                  alt={tCommon("orgName")}
                  width={280}
                  height={280}
                  priority
                  className="h-60 w-60 rounded-full object-contain sm:h-64 sm:w-64"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Target className="h-6 w-6" />
            </div>
            <h2 className="mb-3 text-2xl font-bold">{t("missionTitle")}</h2>
            <p className="leading-relaxed text-muted-foreground">
              {t("missionDesc")}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <Eye className="h-6 w-6" />
            </div>
            <h2 className="mb-3 text-2xl font-bold">{t("visionTitle")}</h2>
            <p className="leading-relaxed text-muted-foreground">
              {t("visionDesc")}
            </p>
          </div>
        </div>
      </section>

      {/* Work Types */}
      <section className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="muted" className="mb-3">{t("workBadge")}</Badge>
          <h2 className="text-3xl font-bold sm:text-4xl">{t("workTitle")}</h2>
          <p className="mt-2 text-muted-foreground">
            {t("workSubtitle")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workTypes.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${item.color}15`, color: item.color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Timeline */}
      <section className="container mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="muted" className="mb-3">{t("timelineBadge")}</Badge>
          <h2 className="text-3xl font-bold sm:text-4xl">
            {t("timelineTitle")}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {t("timelineSubtitle")}
          </p>
        </div>

        <div className="relative">
          <div className="absolute left-4 top-0 h-full w-0.5 bg-border sm:left-1/2 sm:-translate-x-1/2" />
          <div className="space-y-8">
            {timeline.map((item, i) => (
              <div
                key={item.year}
                className={`relative flex items-start gap-6 sm:gap-0 ${
                  i % 2 === 0 ? "sm:flex-row" : "sm:flex-row-reverse"
                }`}
              >
                <div className="absolute left-4 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-xs font-bold text-white sm:left-1/2">
                  <Heart className="h-4 w-4" />
                </div>
                <div
                  className={`ml-12 sm:ml-0 sm:w-1/2 ${
                    i % 2 === 0 ? "sm:pr-12 sm:text-right" : "sm:pl-12"
                  }`}
                >
                  <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                    <span className="text-sm font-bold text-primary">{item.year}</span>
                    <h3 className="mt-1 text-lg font-bold">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
