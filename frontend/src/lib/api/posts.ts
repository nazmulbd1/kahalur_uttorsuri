import apiClient, { USE_MOCK, successResponse } from "./axios";
import type { ApiResponse, Post, PostsQuery, PaginatedResult, ArchiveItem } from "@/types";
import { mockPosts, computeMockArchive } from "@/lib/mock";

/** পোস্ট তালিকা (পাবলিক ও অ্যাডমিন) */
export async function getPosts(
  query: PostsQuery = {}
): Promise<ApiResponse<PaginatedResult<Post>>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    let filtered = [...mockPosts].sort(
      (a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
    );

    if (!query.includeDrafts) {
      filtered = filtered.filter((p) => p.status === "published");
    } else if (query.status) {
      filtered = filtered.filter((p) => p.status === query.status);
    }
    if (query.author) {
      filtered = filtered.filter((p) => {
        const aId = typeof p.author === "string" ? p.author : p.author?._id;
        return aId === query.author;
      });
    }
    if (query.dateFrom) {
      const fromTs = new Date(query.dateFrom).getTime();
      if (!isNaN(fromTs)) {
        filtered = filtered.filter((p) => new Date(p.eventDate).getTime() >= fromTs);
      }
    }
    if (query.dateTo) {
      const toTs = new Date(query.dateTo).getTime() + 86400000 - 1;
      if (!isNaN(toTs)) {
        filtered = filtered.filter((p) => new Date(p.eventDate).getTime() <= toTs);
      }
    }
    if (query.category) {
      filtered = filtered.filter((p) =>
        typeof p.category === "object"
          ? p.category._id === query.category || p.category.slug === query.category
          : p.category === query.category
      );
    }
    if (query.year) {
      filtered = filtered.filter(
        (p) => new Date(p.eventDate).getFullYear() === query.year
      );
    }
    if (query.month) {
      filtered = filtered.filter(
        (p) => new Date(p.eventDate).getMonth() + 1 === query.month
      );
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      const matchLoc = (f: Post["title"]) =>
        typeof f === "string"
          ? f.toLowerCase().includes(s)
          : (f?.en || "").toLowerCase().includes(s) ||
            (f?.bn || "").toLowerCase().includes(s);
      filtered = filtered.filter(
        (p) => matchLoc(p.title) || matchLoc(p.excerpt) || matchLoc(p.content)
      );
    }
    const page = query.page || 1;
    const limit = query.limit || 6;
    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);
    return successResponse(
      {
        items,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      "সফল"
    );
  }
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && k !== "includeDrafts") {
      params.set(k, String(v));
    }
  });
  const endpoint = query.includeDrafts ? "/posts/manage/list" : "/posts";
  const res = await apiClient.get(`${endpoint}?${params.toString()}`);
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return {
      ...payload,
      data: {
        items: payload.data,
        meta: payload.meta || {
          page: query.page || 1,
          limit: query.limit || 6,
          total: payload.data.length,
          totalPages: 1,
        },
      },
    };
  }
  return payload;
}

/** পোস্ট বিস্তারিত (slug বা _id দিয়ে) */
export async function getPost(slugOrId: string): Promise<ApiResponse<Post>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const post = mockPosts.find(
      (p) => p.slug === slugOrId || p._id === slugOrId
    );
    if (!post) throw new Error("পোস্ট পাওয়া যায়নি");
    post.views = (post.views || 0) + 1;
    return successResponse(post);
  }
  const res = await apiClient.get(`/posts/${slugOrId}`);
  return res.data;
}

/** আর্কাইভ */
export async function getArchive(): Promise<ApiResponse<ArchiveItem[]>> {
  if (USE_MOCK) {
    return successResponse(computeMockArchive(mockPosts));
  }
  const res = await apiClient.get("/posts/archive");
  return res.data;
}

/** সম্পর্কিত পোস্ট */
export async function getRelatedPosts(slug: string): Promise<ApiResponse<Post[]>> {
  if (USE_MOCK) {
    const current = mockPosts.find((p) => p.slug === slug);
    const currentCatId =
      current && typeof current.category === "object" ? current.category._id : current?.category;
    const related = mockPosts
      .filter((p) => p.slug !== slug && p.status === "published")
      .sort((a, b) => {
        const aCat = typeof a.category === "object" ? a.category._id : a.category;
        const bCat = typeof b.category === "object" ? b.category._id : b.category;
        return (aCat === currentCatId ? -1 : 0) - (bCat === currentCatId ? -1 : 0);
      })
      .slice(0, 3);
    return successResponse(related);
  }
  const res = await apiClient.get(`/posts/${slug}/related`);
  return res.data;
}
