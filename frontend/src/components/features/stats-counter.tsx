"use client";

import * as React from "react";
import { motion, useInView, useMotionValue, animate } from "framer-motion";
import { useLocale } from "next-intl";
import { formatNumber } from "@/lib/utils/format";
import type { Locale } from "@/i18n/config";

interface CounterProps {
  value: number;
  label: string;
  icon: React.ReactNode;
  suffix?: string;
  color?: string;
}

function Counter({ value, label, icon, suffix = "", color }: CounterProps) {
  const locale = useLocale() as Locale;
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const motionValue = useMotionValue(0);
  const [rawVal, setRawVal] = React.useState(0);

  React.useEffect(() => {
    if (!inView) return;
    const controls = animate(motionValue, value, {
      duration: 1.8,
      ease: "easeOut",
      onUpdate: (v) => setRawVal(Math.floor(v)),
    });
    return controls.stop;
  }, [inView, value, motionValue]);

  const display = formatNumber(rawVal, locale);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, scale: 0.9 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 text-center shadow-sm"
    >
      <div
        className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}15`, color }}
      >
        {icon}
      </div>
      <div className="text-3xl font-extrabold text-foreground sm:text-4xl">
        {display}
        {suffix && <span className="text-xl">{suffix}</span>}
      </div>
      <div className="mt-1 text-sm font-medium text-muted-foreground">
        {label}
      </div>
    </motion.div>
  );
}

export { Counter };
