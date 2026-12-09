"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Loader2 } from "lucide-react";
import { PostCard } from "@/components/features/post-card";
import { Button } from "@/components/ui/button";
import { getPosts } from "@/lib/api/posts";
import type { Post } from "@/types";

interface HomePostsFeedProps {
  initialPosts: Post[];
  initialHasMore: boolean;
}

export function HomePostsFeed({
  initialPosts,
  initialHasMore,
}: HomePostsFeedProps) {
  const t = useTranslations("posts");
  const [posts, setPosts] = React.useState<Post[]>(initialPosts);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(initialHasMore);
  const [loading, setLoading] = React.useState(false);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const nextPage = page + 1;
      const res = await getPosts({ page: nextPage, limit: 6 });
      const newItems = res?.data?.items ?? [];
      const totalPages = res?.data?.meta?.totalPages ?? nextPage;
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p._id));
        const unique = newItems.filter((p) => !seen.has(p._id));
        return [...prev, ...unique];
      });
      setPage(nextPage);
      setHasMore(nextPage < totalPages);
    } finally {
      setLoading(false);
    }
  };

  if (posts.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center text-muted-foreground">
        {t("noPostsYet")}
      </div>
    );
  }

  const featuredPost = posts[0];
  const restPosts = posts.slice(1);

  return (
    <>
      <div className="space-y-6">
        {featuredPost && (
          <PostCard post={featuredPost} index={0} variant="featured" />
        )}

        {restPosts.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {restPosts.map((post, i) => (
              <PostCard key={post._id} post={post} index={(i + 1) % 6} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        {hasMore && (
          <Button
            size="lg"
            variant="outline"
            onClick={loadMore}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {t("loading")}
              </>
            ) : (
              t("loadMore")
            )}
          </Button>
        )}
        <Button asChild size="lg">
          <Link href="/posts">
            {t("viewAllAndFilter")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </>
  );
}
