"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  MoreHorizontal,
  Search,
  X,
  AlertTriangle,
  ExternalLink,
  Images,
} from "lucide-react";
import { getPosts } from "@/lib/api/posts";
import { getCategories } from "@/lib/api/categories";
import { deletePost, hidePost, unhidePost } from "@/lib/api/admin";
import { useAuthStore } from "@/lib/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { CountBadge } from "@/components/ui/count-badge";
import { PostImage } from "@/components/ui/post-image";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils/format";
import { getLocalized } from "@/lib/utils/localize";
import { getPostCoverUrl, getPostImagesCount } from "@/lib/utils/post-images";
import { cn } from "@/lib/utils/cn";
import { toast } from "sonner";
import type { Post, PostStatus, User } from "@/types";
import type { Locale } from "@/i18n/config";

const PAGE_SIZE = 10;

export default function AdminPostsPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("admin.posts");
  const tStatuses = useTranslations("common.statuses");
  const tRoles = useTranslations("common.roles");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const [authorFilter, setAuthorFilter] = React.useState<string>("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("");
  const [dateFrom, setDateFrom] = React.useState<string>("");
  const [dateTo, setDateTo] = React.useState<string>("");
  const [page, setPage] = React.useState(1);

  const [openMenu, setOpenMenu] = React.useState<{
    post: Post;
    top: number;
    bottom: number;
    right: number;
  } | null>(null);
  const [hideTarget, setHideTarget] = React.useState<Post | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Post | null>(null);

  React.useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [openMenu]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-posts"],
    queryFn: () => getPosts({ page: 1, limit: 100, includeDrafts: true }),
  });

  const { data: catData } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const categories = catData?.data ?? [];
  const rawPosts = data?.data?.items ?? [];

  const getAuthorObj = (author: Post["author"]): Partial<User> =>
    typeof author === "object" && author ? author : { _id: String(author || "") };

  const getAuthorId = (author: Post["author"]): string =>
    typeof author === "string" ? author : author?._id || "";

  const canManagePost = (post: Post): boolean =>
    isAdmin || (Boolean(user?._id) && getAuthorId(post.author) === user?._id);

  // মডারেটর শুধু নিজের পোস্ট দেখবে
  const scopedPosts = React.useMemo(() => {
    if (isAdmin) return rawPosts;
    return rawPosts.filter((p) => getAuthorId(p.author) === user?._id);
  }, [rawPosts, isAdmin, user?._id]);

  // লেখক ফিল্টারের তালিকা
  const authors = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of scopedPosts) {
      const a = getAuthorObj(p.author);
      if (a._id && a.name) {
        map.set(a._id, a.name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [scopedPosts]);

  // ফিল্টার ও সার্চ প্রয়োগ
  const filteredPosts = React.useMemo(() => {
    const s = search.trim().toLowerCase();
    const fromTs = dateFrom ? new Date(dateFrom).getTime() : null;
    const toTs = dateTo ? new Date(dateTo).getTime() + 86400000 - 1 : null;

    return scopedPosts.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (authorFilter && getAuthorId(p.author) !== authorFilter) return false;
      if (categoryFilter) {
        const cId = typeof p.category === "string" ? p.category : p.category?._id;
        if (cId !== categoryFilter) return false;
      }
      if (fromTs && !isNaN(fromTs) && new Date(p.eventDate).getTime() < fromTs) {
        return false;
      }
      if (toTs && !isNaN(toTs) && new Date(p.eventDate).getTime() > toTs) {
        return false;
      }
      if (s) {
        const titleEn = typeof p.title === "string" ? p.title : p.title?.en || "";
        const titleBn = typeof p.title === "string" ? "" : p.title?.bn || "";
        const excEn = typeof p.excerpt === "string" ? p.excerpt : p.excerpt?.en || "";
        const excBn = typeof p.excerpt === "string" ? "" : p.excerpt?.bn || "";
        const hay = `${titleEn} ${titleBn} ${excEn} ${excBn}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [scopedPosts, statusFilter, authorFilter, categoryFilter, dateFrom, dateTo, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = filteredPosts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters = Boolean(
    search || statusFilter || authorFilter || categoryFilter || dateFrom || dateTo
  );

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setAuthorFilter("");
    setCategoryFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  // Optimistic status update helper
  const updateCachedPostStatus = (id: string, nextStatus: PostStatus) => {
    const prev = queryClient.getQueryData(["admin-posts"]);
    queryClient.setQueryData(["admin-posts"], (old: any) => {
      if (!old?.data?.items) return old;
      return {
        ...old,
        data: {
          ...old.data,
          items: old.data.items.map((item: Post) =>
            item._id === id ? { ...item, status: nextStatus } : item
          ),
        },
      };
    });
    return prev;
  };

  const hideMut = useMutation({
    mutationFn: ({ id, hide }: { id: string; hide: boolean }) =>
      hide ? hidePost(id) : unhidePost(id),
    onMutate: async ({ id, hide }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-posts"] });
      const prev = updateCachedPostStatus(id, hide ? "hidden" : "published");
      return { prev, hide };
    },
    onSuccess: (_res, vars) => {
      toast.success(vars.hide ? t("hiddenToast") : t("unhiddenToast"));
      setHideTarget(null);
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (err: any, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["admin-posts"], ctx.prev);
      toast.error(err?.response?.data?.message || t("hideErrorToast"));
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => deletePost(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["admin-posts"] });
      const prev = queryClient.getQueryData(["admin-posts"]);
      queryClient.setQueryData(["admin-posts"], (old: any) => {
        if (!old?.data?.items) return old;
        return {
          ...old,
          data: {
            ...old.data,
            items: old.data.items.filter((item: Post) => item._id !== id),
          },
        };
      });
      return { prev };
    },
    onSuccess: () => {
      toast.success(t("deletedToast"));
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (err: any, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["admin-posts"], ctx.prev);
      toast.error(err?.response?.data?.message || t("deleteErrorToast"));
    },
  });

  const statusBadgeClass: Record<string, string> = {
    published:
      "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    hidden:
      "bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    draft:
      "bg-slate-200 text-slate-800 dark:bg-slate-700/60 dark:text-slate-200",
  };

  const roleBadgeClass: Record<string, string> = {
    admin:
      "bg-blue-600/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
    moderator:
      "bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    member:
      "bg-slate-200 text-slate-800 dark:bg-slate-700/60 dark:text-slate-200",
  };

  const renderAuthor = (post: Post) => {
    const a = getAuthorObj(post.author);
    const authorName = a.name || "Former Moderator";
    const displayRole = post.authorRoleAtPost || post.authorRole || a.role;
    const isDeletedAuthor =
      authorName === "Former Moderator" || authorName === "Deleted Member";

    return (
      <div className="flex items-center gap-2.5">
        <Avatar
          src={isDeletedAuthor ? undefined : a.avatar}
          alt={authorName}
          fallback={isDeletedAuthor ? "F" : authorName.charAt(0)}
          className="h-8 w-8 shrink-0"
        />
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-sm font-medium",
              isDeletedAuthor && "italic text-muted-foreground"
            )}
          >
            {authorName}
          </p>
          {displayRole && !isDeletedAuthor && (
            <Badge
              className={cn(
                "mt-0.5 text-[10px]",
                roleBadgeClass[displayRole] || roleBadgeClass.member
              )}
            >
              {tRoles(displayRole as any) || displayRole}
            </Badge>
          )}
        </div>
      </div>
    );
  };

  const renderEditedInfo = (post: Post) => {
    const editor = post.updatedBy || post.editedBy;
    const editedTime = post.editedAt || (post.updatedBy ? post.updatedAt : undefined);
    if (!editor || !editedTime) return null;
    const editorName =
      typeof editor === "object" && editor?.name
        ? editor.name
        : typeof editor === "string" && editor
        ? editor
        : tRoles("admin");
    const dt = formatDateTime(editedTime, locale);
    return (
      <p className="mt-1 text-[11px] text-muted-foreground">
        {t("editedLabel", { name: editorName, dateTime: dt })}
      </p>
    );
  };

  const renderActionsMenu = (post: Post) => {
    const allowed = canManagePost(post);
    const isOpen = openMenu?.post._id === post._id;

    if (!allowed) return null;

    return (
      <div className="relative inline-block text-left">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("actionsAria")}
          aria-expanded={isOpen}
          onClick={(e) => {
            e.stopPropagation();
            if (isOpen) {
              setOpenMenu(null);
              return;
            }
            const rect = e.currentTarget.getBoundingClientRect();
            setOpenMenu({
              post,
              top: rect.top,
              bottom: rect.bottom,
              right: rect.right,
            });
          }}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const renderFloatingMenuPortal = () => {
    if (!openMenu || typeof document === "undefined") return null;
    const { post, top, bottom, right } = openMenu;
    const isHidden = post.status === "hidden";
    const canShowAbove = top >= 190;

    return createPortal(
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          canShowAbove
            ? {
                position: "fixed",
                bottom: `${window.innerHeight - top + 6}px`,
                right: `${Math.max(8, window.innerWidth - right)}px`,
              }
            : {
                position: "fixed",
                top: `${bottom + 6}px`,
                right: `${Math.max(8, window.innerWidth - right)}px`,
              }
        }
        className="z-[60] w-44 rounded-xl border border-border bg-card p-1.5 shadow-xl animate-in fade-in zoom-in-95"
      >
        <Link
          href={`/admin/posts/${post._id}/edit`}
          onClick={() => setOpenMenu(null)}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
        >
          <Edit className="h-4 w-4" />
          <span>{t("actionEdit")}</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setHideTarget(post);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted"
        >
          {isHidden ? (
            <Eye className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          )}
          <span>{isHidden ? t("actionUnhide") : t("actionHide")}</span>
        </button>

        <Link
          href={`/posts/${post.slug}`}
          target="_blank"
          onClick={() => setOpenMenu(null)}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
        >
          <ExternalLink className="h-4 w-4" />
          <span>{t("actionView")}</span>
        </Link>

        <div className="my-1 border-t border-border" />

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setDeleteTarget(post);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-500/10 dark:text-red-400"
        >
          <Trash2 className="h-4 w-4" />
          <span>{t("actionDelete")}</span>
        </button>
      </div>,
      document.body
    );
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium">
          <span className="text-muted-foreground">{t("totalLabel")}</span>
          <CountBadge count={filteredPosts.length} mode="solid" />
        </div>
        <Button asChild>
          <Link href="/admin/posts/new">
            <Plus className="h-4 w-4" /> {t("newBtn")}
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <Select
          aria-label={t("colStatus")}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t("filterStatus")}</option>
          <option value="published">{tStatuses("published")}</option>
          <option value="hidden">{tStatuses("hidden")}</option>
          <option value="draft">{tStatuses("draft")}</option>
        </Select>

        <Select
          aria-label={t("colCategory")}
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{t("filterCategory")}</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {getLocalized(c.name, locale)}
            </option>
          ))}
        </Select>

        {isAdmin ? (
          <Select
            aria-label={t("colAuthor")}
            value={authorFilter}
            onChange={(e) => {
              setAuthorFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("filterAuthor")}</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        ) : (
          <div className="hidden lg:block" />
        )}

        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            aria-label={t("filterDateFrom")}
            title={t("filterDateFrom")}
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
          <Input
            type="date"
            aria-label={t("filterDateTo")}
            title={t("filterDateTo")}
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {hasActiveFilters && (
          <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="h-4 w-4" /> {t("clearFilters")}
            </Button>
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden rounded-2xl border border-border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[88px]">{t("colCover")}</TableHead>
              <TableHead>{t("colTitle")}</TableHead>
              <TableHead>{t("colAuthor")}</TableHead>
              <TableHead>{t("colPostedAt")}</TableHead>
              <TableHead>{t("colDate")}</TableHead>
              <TableHead>{t("colStatus")}</TableHead>
              <TableHead className="text-right">{t("colViews")}</TableHead>
              <TableHead className="text-right">{t("colAction")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-10 w-16 rounded-lg" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="ml-auto h-5 w-10" /></TableCell>
                  <TableCell><Skeleton className="ml-auto h-8 w-8" /></TableCell>
                </TableRow>
              ))
            ) : paginatedPosts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-muted-foreground">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              paginatedPosts.map((post, idx) => {
                const imgsCount = getPostImagesCount(post);
                const coverUrl = getPostCoverUrl(post);
                const catName =
                  typeof post.category === "string"
                    ? post.category
                    : getLocalized(post.category?.name, locale);
                const catColor =
                  typeof post.category === "object" ? post.category?.color : undefined;

                return (
                  <TableRow key={post._id}>
                    <TableCell>
                      <div className="relative h-10 w-16 overflow-hidden rounded-lg border border-border bg-muted">
                        <PostImage
                          src={coverUrl}
                          alt={getLocalized(post.title, locale)}
                          fill
                          sizes="64px"
                          className="object-cover"
                          fallbackIconClassName="h-4 w-4"
                        />
                        {imgsCount > 0 && (
                          <span className="absolute bottom-0.5 right-0.5 inline-flex items-center gap-0.5 rounded bg-black/70 px-1 py-0.2 text-[9px] font-bold text-white">
                            <Images className="h-2.5 w-2.5" />
                            {formatNumber(imgsCount, locale)}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="max-w-xs">
                      <p className="line-clamp-2 font-medium text-foreground">
                        {getLocalized(post.title, locale)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {catName && (
                          <Badge
                            className="text-[10px]"
                            style={
                              catColor
                                ? { backgroundColor: catColor, color: "#fff" }
                                : undefined
                            }
                          >
                            {catName}
                          </Badge>
                        )}
                      </div>
                      {renderEditedInfo(post)}
                    </TableCell>

                    <TableCell>{renderAuthor(post)}</TableCell>

                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(post.createdAt, locale)}
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(post.eventDate, locale)}
                    </TableCell>

                    <TableCell>
                      <Badge
                        className={cn(
                          statusBadgeClass[post.status] || statusBadgeClass.draft
                        )}
                      >
                        {tStatuses(post.status as any) || post.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right font-medium tabular-nums">
                      {formatNumber(post.views ?? 0, locale)}
                    </TableCell>

                    <TableCell className="text-right">
                      {renderActionsMenu(post)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))
        ) : paginatedPosts.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card py-12 text-center text-muted-foreground">
            {t("empty")}
          </div>
        ) : (
          paginatedPosts.map((post, idx) => {
            const imgsCount = getPostImagesCount(post);
            const coverUrl = getPostCoverUrl(post);
            const catName =
              typeof post.category === "string"
                ? post.category
                : getLocalized(post.category?.name, locale);

            return (
              <div
                key={post._id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    <PostImage
                      src={coverUrl}
                      alt={getLocalized(post.title, locale)}
                      fill
                      sizes="80px"
                      className="object-cover"
                      fallbackIconClassName="h-4 w-4"
                    />
                    {imgsCount > 0 && (
                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white">
                        {formatNumber(imgsCount, locale)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-sm font-bold">
                        {getLocalized(post.title, locale)}
                      </h3>
                      {renderActionsMenu(post)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge
                        className={cn(
                          "text-[10px]",
                          statusBadgeClass[post.status] || statusBadgeClass.draft
                        )}
                      >
                        {tStatuses(post.status as any) || post.status}
                      </Badge>
                      {catName && (
                        <Badge variant="outline" className="text-[10px]">
                          {catName}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  {renderAuthor(post)}
                  <div className="space-y-0.5 text-right text-xs text-muted-foreground">
                    <div>
                      {t("workDateMobile", {
                        date: formatDate(post.eventDate, locale),
                      })}
                    </div>
                    <div>
                      {t("postedAtMobile", {
                        dateTime: formatDateTime(post.createdAt, locale),
                      })}
                    </div>
                    <div>
                      {t("colViews")}: {formatNumber(post.views ?? 0, locale)}
                    </div>
                  </div>
                </div>
                {renderEditedInfo(post)}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {t("prev")}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t("pageInfo", {
              page: formatNumber(safePage, locale),
              total: formatNumber(totalPages, locale),
            })}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("next")}
          </Button>
        </div>
      )}

      {/* Floating Portal Menu */}
      {renderFloatingMenuPortal()}

      {/* Hide / Unhide Confirm Dialog */}
      <Dialog
        open={Boolean(hideTarget)}
        onOpenChange={(open) => {
          if (!open) setHideTarget(null);
        }}
      >
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>
              {hideTarget?.status === "hidden"
                ? t("unhideDialogTitle")
                : t("hideDialogTitle")}
            </DialogTitle>
            <DialogDescription>
              {hideTarget?.status === "hidden"
                ? t("unhideDialogDesc")
                : t("hideDialogDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setHideTarget(null)}
              disabled={hideMut.isPending}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              type="button"
              disabled={hideMut.isPending}
              onClick={() => {
                if (!hideTarget) return;
                hideMut.mutate({
                  id: hideTarget._id,
                  hide: hideTarget.status !== "hidden",
                });
              }}
            >
              {hideTarget?.status === "hidden"
                ? t("unhideConfirmBtn")
                : t("hideConfirmBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              {t("deleteDialogTitle")}
            </DialogTitle>
            <DialogDescription>{t("deleteDialogDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMut.isPending || hideMut.isPending}
            >
              {tCommon("cancel")}
            </Button>
            {deleteTarget && deleteTarget.status !== "hidden" && (
              <Button
                type="button"
                variant="secondary"
                disabled={deleteMut.isPending || hideMut.isPending}
                onClick={() =>
                  hideMut.mutate({ id: deleteTarget._id, hide: true })
                }
              >
                <EyeOff className="h-4 w-4" />
                {t("hideInsteadBtn")}
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMut.isPending || hideMut.isPending}
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget._id)}
            >
              <Trash2 className="h-4 w-4" />
              {deleteMut.isPending ? tCommon("deleting") : t("deleteConfirmBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
