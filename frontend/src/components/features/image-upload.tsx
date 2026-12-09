"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Upload, X, GripVertical, Star, Image as ImageIcon, Loader2 } from "lucide-react";
import { PostImage } from "@/components/ui/post-image";
import { Input } from "@/components/ui/input";
import { compressImageFile } from "@/lib/utils/post-images";
import { formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { Locale } from "@/i18n/config";

export interface UploadedImage {
  id: string;
  url: string;
  file?: File;
  width?: number;
  height?: number;
  captionEn?: string;
  captionBn?: string;
  progress?: number;
}

interface ImageUploadProps {
  value: UploadedImage[];
  onChange: React.Dispatch<React.SetStateAction<UploadedImage[]>>;
  coverIndex?: number;
  onCoverChange?: (index: number) => void;
  maxImages?: number;
  uploadProgress?: number | null;
}

interface SortablePhotoCardProps {
  img: UploadedImage;
  index: number;
  isCover: boolean;
  locale: Locale;
  uploadProgress?: number | null;
  onSetCover?: () => void;
  onRemove: () => void;
  onCaptionChange: (field: "captionEn" | "captionBn", val: string) => void;
}

function SortablePhotoCard({
  img,
  index,
  isCover,
  locale,
  uploadProgress,
  onSetCover,
  onRemove,
  onCaptionChange,
}: SortablePhotoCardProps) {
  const t = useTranslations("admin.upload");
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: img.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const activeProgress =
    typeof uploadProgress === "number" && img.file
      ? uploadProgress
      : typeof img.progress === "number" && img.progress < 100
      ? img.progress
      : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow",
        isDragging && "z-20 opacity-60 shadow-xl ring-2 ring-primary",
        isCover && "ring-2 ring-primary"
      )}
    >
      <div className="group relative aspect-video w-full overflow-hidden bg-muted">
        <PostImage
          src={img.url}
          alt={t("alt", { index: formatNumber(index + 1, locale) })}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover"
        />

        {/* Cover Badge */}
        {isCover && (
          <div className="absolute left-2 top-2 z-10 flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground shadow">
            <Star className="h-3 w-3 fill-current" />
            <span>{t("cover")}</span>
          </div>
        )}

        {/* Drag handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="absolute right-2 top-2 z-10 cursor-grab rounded-full bg-black/60 p-1.5 text-white backdrop-blur-sm transition hover:bg-black/80 active:cursor-grabbing"
          aria-label={t("alt", { index: formatNumber(index + 1, locale) })}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        {/* Actions overlay */}
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          {onSetCover && !isCover && (
            <button
              type="button"
              onClick={onSetCover}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-900 shadow transition hover:bg-slate-100"
              title={t("setCover")}
            >
              <Star className="h-3.5 w-3.5" />
              <span>{t("setCover")}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="rounded-full bg-white p-1.5 text-red-600 shadow transition hover:bg-red-50"
            title={t("remove")}
            aria-label={t("remove")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Compression / upload progress overlay */}
        {activeProgress !== null && (
          <div className="absolute inset-x-0 bottom-0 z-10 bg-black/70 px-2.5 py-1.5 text-white backdrop-blur-sm">
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium">
              <span className="flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                {t("compressing")}
              </span>
              <span>{formatNumber(activeProgress, locale)}%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${activeProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Optional Bilingual Captions */}
      <div className="grid gap-1.5 border-t border-border bg-card p-2">
        <Input
          value={img.captionEn || ""}
          onChange={(e) => onCaptionChange("captionEn", e.target.value)}
          placeholder={t("captionEn")}
          className="h-8 text-xs"
        />
        <Input
          value={img.captionBn || ""}
          onChange={(e) => onCaptionChange("captionBn", e.target.value)}
          placeholder={t("captionBn")}
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}

export function ImageUpload({
  value,
  onChange,
  coverIndex = 0,
  onCoverChange,
  maxImages = 10,
  uploadProgress = null,
}: ImageUploadProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.upload");
  const [isDragOver, setIsDragOver] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const candidates = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (candidates.length === 0) return;

    const available = Math.max(0, maxImages - value.length);
    if (available === 0) {
      toast.warning(t("maxReached", { max: formatNumber(maxImages, locale) }));
      return;
    }

    const chosen = candidates.slice(0, available);
    if (candidates.length > available) {
      toast.warning(t("maxReached", { max: formatNumber(maxImages, locale) }));
    }

    const placeholders: UploadedImage[] = chosen.map((file, idx) => ({
      id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      url: URL.createObjectURL(file),
      file,
      progress: 25,
      captionEn: "",
      captionBn: "",
    }));

    onChange((prev) => [...prev, ...placeholders]);

    for (const item of placeholders) {
      if (!item.file) continue;
      const { file: compressed, width, height } = await compressImageFile(
        item.file,
        1920,
        0.8
      );
      const newPreviewUrl = URL.createObjectURL(compressed);
      onChange((prev) =>
        prev.map((entry) => {
          if (entry.id !== item.id) return entry;
          if (entry.url.startsWith("blob:")) {
            URL.revokeObjectURL(entry.url);
          }
          return {
            ...entry,
            url: newPreviewUrl,
            file: compressed,
            width,
            height,
            progress: 100,
          };
        })
      );
    }
  };

  const removeImage = (index: number) => {
    const target = value[index];
    if (target?.url.startsWith("blob:")) {
      URL.revokeObjectURL(target.url);
    }
    const next = value.filter((_, i) => i !== index);
    onChange(next);
    if (onCoverChange) {
      if (coverIndex === index) onCoverChange(0);
      else if (coverIndex > index) onCoverChange(coverIndex - 1);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = value.findIndex((i) => i.id === active.id);
    const newIndex = value.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const coverId = value[coverIndex]?.id;
    const reordered = arrayMove(value, oldIndex, newIndex);
    onChange(reordered);

    if (onCoverChange && coverId) {
      const updatedCoverIdx = reordered.findIndex((i) => i.id === coverId);
      if (updatedCoverIdx !== -1) {
        onCoverChange(updatedCoverIdx);
      }
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (e.dataTransfer.files?.length > 0) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          isDragOver
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/30"
        )}
      >
        <Upload className="mb-2 h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">{t("title")}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("subtitle", { max: formatNumber(maxImages, locale) })}
        </p>
        <p className="mt-1.5 text-xs font-medium text-primary">
          {t("aspectHint")}
        </p>
      </div>

      {/* Sortable Image grid */}
      {value.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={value.map((i) => i.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {value.map((img, index) => (
                <SortablePhotoCard
                  key={img.id}
                  img={img}
                  index={index}
                  isCover={coverIndex === index}
                  locale={locale}
                  uploadProgress={uploadProgress}
                  onSetCover={
                    onCoverChange ? () => onCoverChange(index) : undefined
                  }
                  onRemove={() => removeImage(index)}
                  onCaptionChange={(field, val) => {
                    onChange((prev) =>
                      prev.map((entry) =>
                        entry.id === img.id
                          ? { ...entry, [field]: val }
                          : entry
                      )
                    );
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-5 text-xs text-muted-foreground">
          <ImageIcon className="h-4 w-4" />
          <span>{t("emptyHint")}</span>
        </div>
      )}
    </div>
  );
}
