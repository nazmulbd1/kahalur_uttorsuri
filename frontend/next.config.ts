import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

function flattenKeys(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

function warnMissingTranslationKeys() {
  try {
    const enPath = path.join(process.cwd(), "messages", "en.json");
    const bnPath = path.join(process.cwd(), "messages", "bn.json");
    if (!fs.existsSync(enPath) || !fs.existsSync(bnPath)) {
      console.warn("[i18n warning] Missing messages/en.json or messages/bn.json");
      return;
    }
    const en = JSON.parse(fs.readFileSync(enPath, "utf8"));
    const bn = JSON.parse(fs.readFileSync(bnPath, "utf8"));
    const enKeys = new Set(flattenKeys(en));
    const bnKeys = new Set(flattenKeys(bn));
    const missingInBn = [...enKeys].filter((k) => !bnKeys.has(k));
    const missingInEn = [...bnKeys].filter((k) => !enKeys.has(k));
    if (missingInBn.length > 0) {
      console.warn(
        `[i18n warning] Missing keys in bn.json (${missingInBn.length}): ${missingInBn.join(", ")}`
      );
    }
    if (missingInEn.length > 0) {
      console.warn(
        `[i18n warning] Missing keys in en.json (${missingInEn.length}): ${missingInEn.join(", ")}`
      );
    }
  } catch (err) {
    console.warn("[i18n warning] Failed to verify translation files:", err);
  }
}

warnMissingTranslationKeys();

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");
    if (!backendUrl) return [];
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
      {
        source: "/uploads/:path*",
        destination: `${backendUrl}/uploads/:path*`,
      },
      // Backend /health endpoint — frontend থেকে cold-start ping এর জন্য
      {
        source: "/api/health",
        destination: `${backendUrl}/health`,
      },
    ];
  },
  images: {
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "http", hostname: "localhost", port: "5000" },
      { protocol: "http", hostname: "127.0.0.1", port: "5000" },
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
