"use client";

import { useEffect, useRef, useState } from "react";

// Next.js rewrite: /api/health → backend /health (next.config.ts এ configured)
const HEALTH_URL = "/api/health";

const SLOW_THRESHOLD_MS = 4_000; // 4 সেকেন্ডের বেশি লাগলে banner দেখাবে
const PING_TIMEOUT_MS = 30_000; // 30 সেকেন্ড পর্যন্ত অপেক্ষা করবে

/**
 * ServerWakeUp — app mount হওয়ার সাথে সাথে backend কে একটা lightweight
 * ping করে। Render free tier এ cold start এর সময় user কে একটা soft
 * banner দেখায় যাতে সে বুঝতে পারে সার্ভার জাগছে।
 *
 * Banner টা নিজে থেকেই সরে যায় যখন backend respond করে।
 */
export function ServerWakeUp() {
  const [showBanner, setShowBanner] = useState(false);
  const didPing = useRef(false);

  useEffect(() => {
    if (didPing.current) return;
    didPing.current = true;

    const controller = new AbortController();
    const slowTimer = setTimeout(() => setShowBanner(true), SLOW_THRESHOLD_MS);

    const timeoutId = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);

    fetch(HEALTH_URL, {
      method: "GET",
      credentials: "include",
      signal: controller.signal,
    })
      .then(() => {
        clearTimeout(slowTimer);
        clearTimeout(timeoutId);
        setShowBanner(false);
      })
      .catch(() => {
        clearTimeout(slowTimer);
        clearTimeout(timeoutId);
        setShowBanner(false);
      });

    return () => {
      clearTimeout(slowTimer);
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  if (!showBanner) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-center gap-3 rounded-xl border border-border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-sm">
        {/* Spinner */}
        <span className="relative flex h-4 w-4 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-4 w-4 rounded-full bg-primary" />
        </span>
        <p className="text-sm font-medium text-foreground">
          সার্ভার চালু হচ্ছে, একটু অপেক্ষা করুন…
        </p>
      </div>
    </div>
  );
}
