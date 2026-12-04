"use client";

import { useState } from "react";
import { useMotionValueEvent, type MotionValue } from "framer-motion";

/** Counts how many thresholds the value has reached. */
function countReached(value: number, thresholds: number[]): number {
  return thresholds.filter((t) => value >= t).length;
}

/**
 * Turns a smooth motion value (like scroll progress) into a step number: how
 * many of the thresholds it has passed. React only re-renders when that number
 * changes, not on every frame.
 */
export function useThresholdIndex(value: MotionValue<number>, thresholds: number[]): number {
  const [count, setCount] = useState(() => countReached(value.get(), thresholds));

  useMotionValueEvent(value, "change", (latest) => {
    const next = countReached(latest, thresholds);
    setCount((prev) => (prev === next ? prev : next));
  });

  return count;
}
