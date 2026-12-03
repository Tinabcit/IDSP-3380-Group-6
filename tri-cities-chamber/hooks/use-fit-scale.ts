"use client";

import { useSyncExternalStore } from "react";

/** Starts listening for window resizes and returns a function that stops. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/**
 * How much to shrink a scene of the given size so it fits the window, leaving
 * a 16px gutter at the sides and room for captions. Never grows past 1.
 * On the server (no window) it returns 1.
 */
export function useFitScale(width: number, height: number): number {
  return useSyncExternalStore(
    subscribe,
    () => Math.min(1, (window.innerWidth - 32) / width, (window.innerHeight * 0.9) / height),
    () => 1
  );
}
