"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type PanInfo,
} from "framer-motion";

import { useFitScale } from "@/hooks/use-fit-scale";
import { useThresholdIndex } from "@/hooks/use-threshold-index";
import {
  STORY_LENGTH_VH,
  camera,
  chapters,
  clutter,
  desk,
  headline,
  headlineOut,
  highlighter,
  terms,
} from "@/lib/landing/story";

import { ClutterItem } from "./clutter-item";
import { ContractSheet } from "./contract-sheet";
import { Laptop } from "./laptop";
import { StoryCaptions } from "./story-captions";
import { TaskCard } from "./task-card";

/** Smooth start and stop between camera keyframes. */
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** Camera zoom while the highlighter is in use (used to turn drag distance into progress). */
const HIGHLIGHT_ZOOM = camera.find((k) => k.at === 0.4)?.scale ?? 1;

/**
 * The landing page hero: a scroll-driven story about one contract on a desk.
 *
 * How it works:
 * 1. The section is tall (STORY_LENGTH_VH). Inside it the stage is sticky, so it
 *    stays on screen while the section scrolls past.
 * 2. useScroll turns that scroll distance into `progress`, from 0 to 1.
 * 3. Every animation is a useTransform of `progress`, so scrolling back plays it
 *    in reverse and React does not re-render on every frame.
 * All timings and words live in lib/landing/story.ts.
 */
export function ContractStory({ cta }: { cta: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const fit = useFitScale(desk.width, desk.height);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  // Passing scroll through a plain function stops Framer Motion from handing
  // opacity to the browser's native scroll timeline, which maps our windows
  // wrongly (fades ran backwards). Everything then animates from this value.
  const scrollProgress = useTransform(scrollYProgress, (v) => v);
  // Reduced motion: no scrolling story, just the finished frame.
  const frozen = useMotionValue(0.97);
  const progress = reduced ? frozen : scrollProgress;

  // Camera: blend between keyframes.
  const stops = camera.map((k) => k.at);
  const ease = Array(stops.length - 1).fill(easeInOut);
  const rotateX = useTransform(progress, stops, camera.map((k) => k.rotX), { ease });
  const rotateZ = useTransform(progress, stops, camera.map((k) => k.rotZ), { ease });
  const baseScale = useTransform(progress, stops, camera.map((k) => k.scale), { ease });
  const scale = useTransform(baseScale, (v) => v * fit);
  const y = useTransform(progress, stops, camera.map((k) => k.y), { ease });

  const headlineOpacity = useTransform(progress, headlineOut, [1, 0]);
  const headlineY = useTransform(progress, headlineOut, [0, -30]);
  const barScale = useTransform(progress, [0, 1], [0, 1]);

  // Highlighter: sweeps down the contract, then slides away.
  const penY = useTransform(progress, highlighter.sweep, [highlighter.fromY, highlighter.toY], {
    clamp: true,
  });
  const penOpacity = useTransform(
    progress,
    [highlighter.sweep[0] - 0.04, highlighter.sweep[0], highlighter.out[0], highlighter.out[1]],
    [0, 1, 1, 0],
    { clamp: true }
  );
  const penPointer = useTransform(progress, (v) =>
    v >= highlighter.sweep[0] - 0.02 && v <= highlighter.out[0] ? "auto" : "none"
  );

  // Only the chapter number causes React renders, and only when it changes.
  const chapterIndex = Math.max(0, useThresholdIndex(progress, chapters.map((c) => c.from)) - 1);

  // Clicking a highlighted line shows where it ends up, for a couple of seconds.
  const [activeTerm, setActiveTerm] = useState<string | null>(null);
  const tipTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(tipTimer.current), []);

  /** Shows the "this becomes a task on..." tip for one line. */
  function pickTerm(id: string) {
    setActiveTerm(id);
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => setActiveTerm(null), 2200);
  }

  /**
   * Moves the story forward or back by `delta` progress by scrolling the page,
   * so dragging the highlighter and scrolling never fight each other.
   */
  function scrub(delta: number) {
    const section = sectionRef.current;
    if (!section || reduced) return;
    const range = section.offsetHeight - window.innerHeight;
    window.scrollBy({ top: delta * range });
  }

  /** Dragging the highlighter down the page plays the highlight step. */
  function dragPen(_: PointerEvent, info: PanInfo) {
    const deskPx = info.delta.y / (fit * HIGHLIGHT_ZOOM);
    const perPx = (highlighter.sweep[1] - highlighter.sweep[0]) / (highlighter.toY - highlighter.fromY);
    scrub(deskPx * perPx);
  }

  /** Arrow keys move the highlighter when it has focus. */
  function penKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      scrub(0.02);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      scrub(-0.02);
    }
  }

  return (
    <section
      ref={sectionRef}
      aria-label="How Tu-Do works"
      className="relative bg-background"
      style={{ height: reduced ? "auto" : `${STORY_LENGTH_VH}vh` }}
    >
      {/* The whole story as plain text, for screen readers */}
      <ol className="sr-only">
        {chapters.map((c) => (
          <li key={c.from}>
            {c.title} {c.body}
          </li>
        ))}
      </ol>

      <div
        className={`${reduced ? "relative" : "sticky top-0"} h-[100svh] min-h-[560px] overflow-hidden`}
        style={{ perspective: 1700, perspectiveOrigin: "50% 35%" }}
      >
        <motion.h1
          style={{ opacity: headlineOpacity, y: headlineY }}
          className="pointer-events-none absolute inset-x-0 top-[8%] z-[5] px-4 text-center text-[clamp(2.4rem,6vw,5.5rem)] font-bold leading-[0.95] tracking-tight text-[#001D3D] dark:text-[#FFFFE8]"
        >
          {headline[0]}
          <br />
          <span className="text-landing-login">{headline[1]}</span>
        </motion.h1>

        {/* Centre point of the scene */}
        <div className="absolute left-1/2 top-[40%] h-0 w-0 [transform-style:preserve-3d] sm:top-[52%]">
          {/* Desk plane: the "camera" moves by transforming this */}
          <motion.div
            className="absolute [transform-style:preserve-3d]"
            style={{
              left: -desk.width / 2,
              top: -desk.height / 2,
              width: desk.width,
              height: desk.height,
              y,
              scale,
              rotateX,
              rotateZ,
            }}
          >
            <div className="absolute inset-0 rounded-[28px] border bg-card shadow-[0_60px_120px_rgba(15,23,42,.18)]" />

            <Laptop progress={progress} />

            {/* Coffee mug */}
            <div
              aria-hidden="true"
              className="absolute h-16 w-16 rounded-full border-[6px] border-[#E5E7EB] bg-[#6B4F3A] shadow-[0_8px_16px_rgba(0,0,0,.2)]"
              style={{ left: 488, top: 196, transform: "translateZ(3px)" }}
            >
              <span className="absolute -right-5 top-3 h-7 w-4 rounded-r-full border-[5px] border-l-0 border-[#E5E7EB]" />
            </div>

            <ContractSheet progress={progress} activeTerm={activeTerm} onPickTerm={pickTerm} />

            {clutter.map((item, i) => (
              <ClutterItem key={item.id} item={item} progress={progress} z={30 + i * 0.8} />
            ))}

            {terms.map((term, i) => (
              <TaskCard key={term.id} term={term} index={i} progress={progress} />
            ))}

            {/* Highlighter: drag it (or use the arrow keys) to play the highlight step */}
            <motion.button
              type="button"
              aria-label="Highlighter. Drag down, or use the arrow keys, to highlight the contract"
              onPan={dragPen}
              onKeyDown={penKey}
              className="absolute cursor-grab touch-none rounded-full focus-visible:outline-2 focus-visible:outline-[#FFC300] active:cursor-grabbing"
              style={{
                left: highlighter.x,
                top: 0,
                width: 22,
                height: 120,
                y: penY,
                z: 60,
                rotate: 24,
                opacity: penOpacity,
                pointerEvents: penPointer,
              }}
            >
              <span className="absolute inset-x-0 top-0 h-[78%] rounded-t-full rounded-b-md bg-[#FFC300] shadow-[6px_10px_14px_rgba(0,0,0,.25)]" />
              <span className="absolute bottom-0 left-1/2 h-[24%] w-3 -translate-x-1/2 rounded-b-sm bg-[#CC9C00]" />
            </motion.button>
          </motion.div>
        </div>

        <StoryCaptions
          chapter={chapters[chapterIndex]}
          index={chapterIndex}
          isLast={chapterIndex === chapters.length - 1}
          cta={cta}
        />

        {!reduced && (
          <div className="absolute bottom-14 right-[clamp(20px,4vw,64px)] z-[6] hidden flex-col items-end gap-3 rounded-2xl border bg-card/80 p-4 backdrop-blur-md md:flex">
            <span className="text-xs text-muted-foreground">
              Drag the highlighter · click a highlighted line
            </span>
            <div className="h-[3px] w-[180px] overflow-hidden rounded bg-foreground/10">
              <motion.div
                className="h-full origin-left bg-landing-login"
                style={{ scaleX: barScale }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
