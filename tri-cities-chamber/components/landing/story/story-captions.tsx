"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

import type { StoryChapter } from "@/lib/landing/story";

/**
 * The caption for the current chapter, cross-fading as chapters change.
 * The last chapter also shows the call-to-action button.
 */
export function StoryCaptions({
  chapter,
  index,
  isLast,
  cta,
}: {
  chapter: StoryChapter;
  index: number;
  isLast: boolean;
  cta: ReactNode;
}) {
  return (
    <div
      className="pointer-events-none absolute inset-x-4 bottom-6 z-[6] sm:inset-x-auto sm:bottom-14 sm:left-[clamp(20px,4vw,64px)] sm:w-[min(440px,calc(100vw-40px))]"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
          className="rounded-2xl border bg-card/90 px-5 py-4 text-card-foreground shadow-lg backdrop-blur-md sm:px-6 sm:py-5"
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-landing-login">
            {String(index + 1).padStart(2, "0")} · {chapter.kicker}
          </span>
          <h2 className="mt-2 text-[clamp(1.35rem,2.6vw,2.2rem)] font-bold leading-tight tracking-tight">
            {chapter.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {chapter.body}
          </p>
          {isLast && <div className="pointer-events-auto mt-4">{cta}</div>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
