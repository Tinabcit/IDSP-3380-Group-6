"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";

import { card, cardTarget, finalCheck, termSlot, type StoryTerm } from "@/lib/landing/story";

/**
 * The task card a highlighted contract line turns into. It folds up off the
 * page during `fold`, then flies to its day on the laptop during `land`.
 * The deposit card also gets a check that draws itself at the end.
 */
export function TaskCard({
  term,
  index,
  progress,
}: {
  term: StoryTerm;
  index: number;
  progress: MotionValue<number>;
}) {
  const start = termSlot(index);
  const target = cardTarget(term);
  const [f0, f1] = term.fold;
  const [l0, l1] = term.land;

  const x = useTransform(progress, [l0, l1], [0, target.x - start.x], { clamp: true });
  const y = useTransform(progress, [l0, l1], [0, target.y - start.y], { clamp: true });
  const z = useTransform(progress, [f0, f1, l0, l1], [24, 110, 110, 8], { clamp: true });
  const rotateX = useTransform(progress, [f0, (f0 + f1) / 2, f1], [0, -70, 0], { clamp: true });
  const scale = useTransform(progress, [f0, f1], [0.9, 1], { clamp: true });
  const opacity = useTransform(progress, [f0, f0 + 0.015], [0, 1], { clamp: true });
  const check = useTransform(progress, finalCheck, [0, 1], { clamp: true });

  const isHeader = term.lands === "header";

  return (
    <motion.div
      aria-hidden="true"
      className={`absolute flex items-center gap-2 rounded-md px-2.5 text-[13px] font-semibold shadow-[0_10px_20px_rgba(0,0,0,.18)] ${
        isHeader
          ? "bg-[#001D3D] text-[#FFFFE8]"
          : "border-l-4 border-[#FFC300] bg-white text-[#001D3D]"
      }`}
      style={{
        left: start.x,
        top: start.y,
        width: card.width,
        height: card.height,
        x,
        y,
        z,
        rotateX,
        scale,
        opacity,
      }}
    >
      {!isHeader && (
        <svg viewBox="0 0 24 24" className="h-4 w-4 flex-none" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="#001D3D" strokeWidth="2" />
          {term.id === "deposit" && (
            <motion.path
              d="M6.5 12.5l3.5 3.5L18 7.5"
              fill="none"
              stroke="#003566"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ pathLength: check }}
            />
          )}
        </svg>
      )}
      <span className="truncate">{term.task}</span>
    </motion.div>
  );
}
