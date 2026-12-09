"use client";

import * as React from "react";
import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { getPosts } from "@/lib/api/posts";
import { getCategories } from "@/lib/api/categories";
import { PostCard, PostCardSkeleton } from "@/components/features/post-card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatMonthName, formatNumber } from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import type { Locale } from "@/i18n/config";

function PostsContent() {
  const locale = useLocale() as Locale;
  const t = useTranslations("posts");
  const searchParams = useSearchParams();
  const router = useRouter();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const category = searchParams.get("category") || "";
  const month = searchParams.get("month") || "";
  const year = searchParams.get("year") || "";
  const search = searchParams.get("search") || "";

  const [searchInput, setSearchInput] = React.useState(search);
  const debounceRef = React.useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const updateParams = (
    updates: Record<string, string | number>,
    resetPage = true
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v === "" || v === undefined || v === null) params.delete(k);
      else params.set(k, String(v));
    });
    if (resetPage) params.delete("page");
    router.push(`/posts?${params.toString()}`);
  };

  const { data: postsRes, isLoading } = useQuery({
    queryKey: ["posts", page, category, month, year, search],
    queryFn: () =>
      getPosts({
        page,
        limit: 9,
        category: category || undefined,
        month: month ? parseInt(month, 10) : undefined,
        year: year ? parseInt(year, 10) : undefined,
        search: search || undefined,
      }),
  });

  const { data: catRes } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const posts = postsRes?.data?.items ?? [];
  const meta = postsRes?.data?.meta;
  const categories = catRes?.data ?? [];

  const currentYear = new Date().getFullYear();
  const years = React.useMemo(() => {
    const list: number[] = [];
    for (let y = Math.max(currentYear, 2026); y >= 2020; y--) {
      list.push(y);
    }
    return list;
  }, [currentYear]);

  const hasActiveFilters = !!category || !!month || !!year || !!search;

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchInput(e.target.value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateParams({ search: e.target.value });
    }, 400);
  };

  const resetFilters = () => {
    setSearchInput("");
    router.push("/posts");
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <Badge variant="muted" className="mb-3">
          {t("badge")}
        </Badge>
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label
            htmlFor="posts-search"
            className="mb-1.5 block text-xs font-medium text-muted-foreground"
          >
            {t("searchLabel")}
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="posts-search"
              placeholder={t("searchPlaceholder")}
              value={searchInput}
              onChange={handleSearch}
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="posts-category"
            className="mb-1.5 block text-xs font-medium text-muted-foreground"
          >
            {t("categoryLabel")}
          </label>
          <Select
            id="posts-category"
            value={category}
            onChange={(e) => updateParams({ category: e.target.value })}
          >
            <option value="">{t("allCategories")}</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {getLocalized(c.name, locale)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label
            htmlFor="posts-month"
            className="mb-1.5 block text-xs font-medium text-muted-foreground"
          >
            {t("monthLabel")}
          </label>
          <Select
            id="posts-month"
            value={month}
            onChange={(e) => updateParams({ month: e.target.value })}
          >
            <option value="">{t("allMonths")}</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {formatMonthName(m, locale)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label
            htmlFor="posts-year"
            className="mb-1.5 block text-xs font-medium text-muted-foreground"
          >
            {t("yearLabel")}
          </label>
          <Select
            id="posts-year"
            value={year}
            onChange={(e) => updateParams({ year: e.target.value })}
          >
            <option value="">{t("allYears")}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {formatNumber(y, locale)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {meta ? t("foundCount", { count: formatNumber(meta.total, locale) }) : ""}
          </p>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <X className="h-4 w-4" /> {t("clearFilters")}
          </Button>
        </div>
      )}

      {/* Posts grid */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <PostCardSkeleton key={i} />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-16 text-center">
          <SlidersHorizontal className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-xl font-bold">{t("emptyTitle")}</h3>
          <p className="mt-2 text-muted-foreground">
            {t("emptyDesc")}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <PostCard key={post._id} post={post} index={i} />
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="mt-10">
              <Pagination
                currentPage={page}
                totalPages={meta.totalPages}
                onPageChange={(p) => updateParams({ page: p }, false)}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function PostsPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <Skeleton className="mb-8 h-12 w-64" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 w-full rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <PostsContent />
    </Suspense>
  );
}
