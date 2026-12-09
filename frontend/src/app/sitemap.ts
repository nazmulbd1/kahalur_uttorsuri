import type { MetadataRoute } from "next";
import { mockPosts } from "@/lib/mock";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: "", priority: 1, freq: "daily" as const },
    { path: "/posts", priority: 0.9, freq: "daily" as const },
    { path: "/archive", priority: 0.8, freq: "weekly" as const },
    { path: "/about", priority: 0.8, freq: "monthly" as const },
    { path: "/team", priority: 0.7, freq: "weekly" as const },
    { path: "/contact", priority: 0.7, freq: "monthly" as const },
    { path: "/join", priority: 0.8, freq: "monthly" as const },
    { path: "/login", priority: 0.5, freq: "monthly" as const },
  ];

  const staticPages = routes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.freq,
    priority: route.priority,
  }));

  const postPages = mockPosts
    .filter((p) => p.status === "published")
    .map((post) => ({
      url: `${siteUrl}/posts/${post.slug}`,
      lastModified: new Date(post.updatedAt || post.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    }));

  return [...staticPages, ...postPages];
}
