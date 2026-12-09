"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Save, Eye } from "lucide-react";
import { getCategories } from "@/lib/api/categories";
import { createPost, updatePost } from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TiptapEditor } from "@/components/features/tiptap-editor";
import { ImageUpload, type UploadedImage } from "@/components/features/image-upload";
import { getLocalized, toBilingualObject } from "@/lib/utils/localize";
import { getPostCoverUrl, normalizePostImages } from "@/lib/utils/post-images";
import { formatNumber } from "@/lib/utils/format";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import type { Post } from "@/types";
import type { Locale } from "@/i18n/config";

interface PostFormProps {
  post?: Post;
  mode: "create" | "edit";
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function PostForm({ post, mode }: PostFormProps) {
  const router = useRouter();
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.posts.form");
  const tCommon = useTranslations("common");

  const initialTitle = toBilingualObject(post?.title, "bn");
  const initialExcerpt = toBilingualObject(post?.excerpt, "bn");
  const initialContent = toBilingualObject(post?.content, "bn");

  const formSchema = React.useMemo(
    () =>
      z
        .object({
          titleEn: z.string(),
          titleBn: z.string(),
          excerptEn: z.string(),
          excerptBn: z.string(),
          category: z.string().min(1, t("categoryRequired")),
          eventDate: z.string().min(1, t("dateRequired")),
          contentEn: z.string(),
          contentBn: z.string(),
        })
        .refine(
          (d) => d.titleEn.trim().length >= 3 || d.titleBn.trim().length >= 3,
          {
            message: t("titleRequired"),
            path: ["titleEn"],
          }
        )
        .refine(
          (d) =>
            stripHtml(d.contentEn).length >= 20 ||
            stripHtml(d.contentBn).length >= 20,
          {
            message: t("contentRequired"),
            path: ["contentEn"],
          }
        ),
    [t]
  );

  type FormValues = z.infer<typeof formSchema>;

  const initialImages = React.useMemo<UploadedImage[]>(() => {
    const normalized = normalizePostImages(post);
    return normalized.map((img, idx) => {
      const cap = toBilingualObject(img.caption, "bn");
      return {
        id: `existing-${idx}-${img.url.slice(-12)}`,
        url: img.url,
        width: img.width,
        height: img.height,
        captionEn: cap.en,
        captionBn: cap.bn,
        progress: 100,
      };
    });
  }, [post]);

  const [images, setImages] = React.useState<UploadedImage[]>(initialImages);
  const [coverIndex, setCoverIndex] = React.useState(() => {
    const coverUrl = getPostCoverUrl(post);
    if (!coverUrl || initialImages.length === 0) return 0;
    const idx = initialImages.findIndex((i) => i.url === coverUrl);
    return Math.max(0, idx);
  });
  const [status, setStatus] = React.useState<"draft" | "published">(
    post?.status === "draft" ? "draft" : "published"
  );
  const [uploadProgress, setUploadProgress] = React.useState<number | null>(null);

  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });
  const categories = categoriesData?.data ?? [];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      titleEn: initialTitle.en,
      titleBn: initialTitle.bn,
      excerptEn: initialExcerpt.en,
      excerptBn: initialExcerpt.bn,
      category:
        typeof post?.category === "string"
          ? post.category
          : post?.category?._id ?? "",
      eventDate: post?.eventDate ? post.eventDate.split("T")[0] : "",
      contentEn: initialContent.en,
      contentBn: initialContent.bn,
    },
  });

  const contentEn = watch("contentEn");
  const contentBn = watch("contentBn");

  const onSubmit = async (values: FormValues) => {
    try {
      const formData = new FormData();
      formData.append(
        "title",
        JSON.stringify({ en: values.titleEn.trim(), bn: values.titleBn.trim() })
      );
      formData.append(
        "excerpt",
        JSON.stringify({ en: values.excerptEn.trim(), bn: values.excerptBn.trim() })
      );
      formData.append(
        "content",
        JSON.stringify({ en: values.contentEn, bn: values.contentBn })
      );
      formData.append("category", values.category);
      formData.append("eventDate", values.eventDate);
      formData.append("status", status);
      formData.append("coverIndex", String(coverIndex));

      images.forEach((img) => {
        if (img.file) {
          formData.append("images", img.file);
        } else {
          formData.append("existingImages", img.url);
        }
      });

      formData.append(
        "imageMeta",
        JSON.stringify(
          images.map((img, idx) => ({
            order: idx,
            isNew: Boolean(img.file),
            url: img.file ? undefined : img.url,
            width: img.width,
            height: img.height,
            caption: {
              en: img.captionEn?.trim() || "",
              bn: img.captionBn?.trim() || "",
            },
          }))
        )
      );

      const hasFiles = images.some((i) => Boolean(i.file));
      if (hasFiles) setUploadProgress(0);

      if (mode === "create") {
        await createPost(formData, (p) => hasFiles && setUploadProgress(p));
        toast.success(t("createdToast"));
      } else {
        await updatePost(post!._id, formData, (p) => hasFiles && setUploadProgress(p));
        toast.success(t("updatedToast"));
      }
      router.push("/admin/posts");
    } catch {
      toast.error(t("saveErrorToast"));
    } finally {
      setUploadProgress(null);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Bilingual Tabs */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="mb-3 text-xs text-muted-foreground">{t("langHint")}</p>
        <Tabs defaultValue={locale === "bn" ? "bn" : "en"}>
          <TabsList className="mb-4">
            <TabsTrigger value="en">{t("langTabEn")}</TabsTrigger>
            <TabsTrigger value="bn">{t("langTabBn")}</TabsTrigger>
          </TabsList>

          <TabsContent value="en" className="space-y-4">
            <div>
              <Label htmlFor="titleEn">{t("titleEnLabel")}</Label>
              <Input
                id="titleEn"
                placeholder={t("titleEnPlaceholder")}
                className="mt-1.5"
                {...register("titleEn")}
              />
            </div>
            <div>
              <Label htmlFor="excerptEn">{t("excerptEnLabel")}</Label>
              <Textarea
                id="excerptEn"
                rows={2}
                placeholder={t("excerptEnPlaceholder")}
                className="mt-1.5"
                {...register("excerptEn")}
              />
            </div>
            <div>
              <Label>{t("contentEnLabel")}</Label>
              <div className="mt-1.5">
                <TiptapEditor
                  value={contentEn}
                  placeholder={t("contentEnPlaceholder")}
                  onChange={(v) => setValue("contentEn", v, { shouldValidate: true })}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="bn" className="space-y-4">
            <div>
              <Label htmlFor="titleBn">{t("titleBnLabel")}</Label>
              <Input
                id="titleBn"
                placeholder={t("titleBnPlaceholder")}
                className="mt-1.5"
                {...register("titleBn")}
              />
            </div>
            <div>
              <Label htmlFor="excerptBn">{t("excerptBnLabel")}</Label>
              <Textarea
                id="excerptBn"
                rows={2}
                placeholder={t("excerptBnPlaceholder")}
                className="mt-1.5"
                {...register("excerptBn")}
              />
            </div>
            <div>
              <Label>{t("contentBnLabel")}</Label>
              <div className="mt-1.5">
                <TiptapEditor
                  value={contentBn}
                  placeholder={t("contentBnPlaceholder")}
                  onChange={(v) => setValue("contentBn", v, { shouldValidate: true })}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {errors.titleEn && (
          <p className="mt-2 text-xs text-accent">{errors.titleEn.message}</p>
        )}
        {errors.contentEn && (
          <p className="mt-1 text-xs text-accent">{errors.contentEn.message}</p>
        )}
      </div>

      {/* Category + Date */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">{t("categoryLabel")}</Label>
          <Select id="category" className="mt-1.5" {...register("category")}>
            <option value="">{t("categorySelect")}</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {getLocalized(c.name, locale)}
              </option>
            ))}
          </Select>
          {errors.category && (
            <p className="mt-1 text-xs text-accent">{errors.category.message}</p>
          )}
        </div>
        <div>
          <Label htmlFor="eventDate">{t("eventDateLabel")}</Label>
          <Input
            id="eventDate"
            type="date"
            className="mt-1.5"
            {...register("eventDate")}
          />
          {errors.eventDate && (
            <p className="mt-1 text-xs text-accent">{errors.eventDate.message}</p>
          )}
        </div>
      </div>

      {/* Images */}
      <div>
        <Label>{t("imagesLabel")}</Label>
        <p className="mb-2 text-xs text-muted-foreground">{t("imagesHint")}</p>
        <ImageUpload
          value={images}
          onChange={setImages}
          coverIndex={coverIndex}
          onCoverChange={setCoverIndex}
          maxImages={10}
          uploadProgress={uploadProgress}
        />
        {uploadProgress !== null && (
          <p className="mt-2 text-xs font-medium text-primary">
            {t("uploadingProgress", {
              percent: formatNumber(uploadProgress, locale),
            })}
          </p>
        )}
      </div>

      {/* Status + Submit */}
      <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={status === "published" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatus("published")}
          >
            <Eye className="mr-1 h-4 w-4" /> {t("publishBtn")}
          </Button>
          <Button
            type="button"
            variant={status === "draft" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatus("draft")}
          >
            <Save className="mr-1 h-4 w-4" /> {t("draftBtn")}
          </Button>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            {tCommon("cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? tCommon("saving") : tCommon("save")}
          </Button>
        </div>
      </div>
    </form>
  );
}
