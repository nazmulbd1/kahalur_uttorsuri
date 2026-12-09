import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PostForm } from "@/components/features/post-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin.posts");
  return {
    title: t("newMetaTitle"),
  };
}

export default async function NewPostPage() {
  const t = await getTranslations("admin.posts");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("newHeading")}</h1>
      <PostForm mode="create" />
    </div>
  );
}
