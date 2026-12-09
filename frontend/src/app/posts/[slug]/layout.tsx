import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getPost } from "@/lib/api/posts";
import { getLocalized } from "@/lib/utils/localize";
import { getPostCoverUrl } from "@/lib/utils/post-images";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("posts");

  try {
    const res = await getPost(slug);
    const post = res?.data;
    if (!post) {
      return { title: t("detailFallbackTitle") };
    }
    const title = getLocalized(post.title, locale) || t("detailFallbackTitle");
    const description = getLocalized(post.excerpt, locale);
    const coverUrl = getPostCoverUrl(post);
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        images: coverUrl ? [{ url: coverUrl }] : [{ url: "/logo.jpg" }],
      },
    };
  } catch {
    return { title: t("detailFallbackTitle") };
  }
}

export default function PostSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
