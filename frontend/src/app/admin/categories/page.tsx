"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Edit, Trash2 } from "lucide-react";
import { getCategories } from "@/lib/api/categories";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/lib/api/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { CountBadge } from "@/components/ui/count-badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { getLocalized, toBilingualObject } from "@/lib/utils/localize";
import { toast } from "sonner";
import type { Category } from "@/types";
import type { Locale } from "@/i18n/config";

export default function CategoriesPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.categories");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();

  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [nameEn, setNameEn] = React.useState("");
  const [nameBn, setNameBn] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [descEn, setDescEn] = React.useState("");
  const [descBn, setDescBn] = React.useState("");
  const [color, setColor] = React.useState("#1F2A8A");

  const { data, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const createMut = useMutation({
    mutationFn: (payload: Partial<Category>) => createCategory(payload),
    onSuccess: () => {
      toast.success(t("createdToast"));
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      resetForm();
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data: payload }: { id: string; data: Partial<Category> }) =>
      updateCategory(id, payload),
    onSuccess: () => {
      toast.success(t("updatedToast"));
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      resetForm();
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => {
      toast.success(t("deletedToast"));
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });

  const categories = data?.data ?? [];

  const resetForm = () => {
    setNameEn("");
    setNameBn("");
    setSlug("");
    setDescEn("");
    setDescBn("");
    setColor("#1F2A8A");
    setEditing(null);
    setOpen(false);
  };

  const openCreate = () => {
    resetForm();
    setOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    const n = toBilingualObject(cat.name, "bn");
    const d = toBilingualObject(cat.description, "bn");
    setNameEn(n.en);
    setNameBn(n.bn);
    setSlug(cat.slug);
    setDescEn(d.en);
    setDescBn(d.bn);
    setColor(cat.color || "#1F2A8A");
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!nameEn.trim() && !nameBn.trim()) {
      toast.error(t("nameRequiredToast"));
      return;
    }
    const baseForSlug = nameEn.trim() || nameBn.trim();
    const payload: Partial<Category> = {
      name: { en: nameEn.trim(), bn: nameBn.trim() },
      slug: slug.trim() || baseForSlug.toLowerCase().replace(/\s+/g, "-"),
      description: { en: descEn.trim(), bn: descBn.trim() },
      color,
    };
    if (editing) {
      updateMut.mutate({ id: editing._id, data: payload });
    } else {
      createMut.mutate(payload);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <span>{t("totalLabel")}</span>
          <CountBadge count={categories.length} mode="solid" />
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> {t("newBtn")}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))
        ) : categories.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t("empty")}
            </CardContent>
          </Card>
        ) : (
          categories.map((cat) => {
            const catName = getLocalized(cat.name, locale);
            const catDesc = getLocalized(cat.description, locale);
            return (
              <Card key={cat._id}>
                <CardContent className="flex items-start justify-between p-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color || "#1F2A8A" }}
                      />
                      <h3 className="font-bold">{catName}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground">/{cat.slug}</p>
                    {catDesc && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {catDesc}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(cat)}
                      aria-label={tCommon("edit")}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-accent hover:text-accent"
                      onClick={() => {
                        if (confirm(t("confirmDelete"))) {
                          deleteMut.mutate(cat._id);
                        }
                      }}
                      aria-label={tCommon("delete")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("editTitle") : t("createTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="cat-name-en">{t("nameEnLabel")}</Label>
                <Input
                  id="cat-name-en"
                  className="mt-1"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder={t("nameEnPlaceholder")}
                />
              </div>
              <div>
                <Label htmlFor="cat-name-bn">{t("nameBnLabel")}</Label>
                <Input
                  id="cat-name-bn"
                  className="mt-1"
                  value={nameBn}
                  onChange={(e) => setNameBn(e.target.value)}
                  placeholder={t("nameBnPlaceholder")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cat-slug">{t("slugLabel")}</Label>
                <Input
                  id="cat-slug"
                  className="mt-1"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="madrasa-support"
                />
              </div>
              <div>
                <Label htmlFor="cat-color">{t("colorLabel")}</Label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    id="cat-color"
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-transparent p-1"
                  />
                  <Input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="cat-desc-en">{t("descEnLabel")}</Label>
              <Textarea
                id="cat-desc-en"
                rows={2}
                className="mt-1"
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                placeholder={t("descEnPlaceholder")}
              />
            </div>
            <div>
              <Label htmlFor="cat-desc-bn">{t("descBnLabel")}</Label>
              <Textarea
                id="cat-desc-bn"
                rows={2}
                className="mt-1"
                value={descBn}
                onChange={(e) => setDescBn(e.target.value)}
                placeholder={t("descBnPlaceholder")}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{tCommon("cancel")}</Button>
            </DialogClose>
            <Button onClick={handleSubmit}>{tCommon("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
