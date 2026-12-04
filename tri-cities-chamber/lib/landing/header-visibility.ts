/*
 * When the landing page header should show or hide while the visitor scrolls.
 * Kept pure (no window) so it is easy to test.
 */

/** Above this many pixels from the top, the header always shows. */
export const HEADER_ALWAYS_SHOW_Y = 80;

/** Scroll moves smaller than this (in pixels) are ignored, so the header does not flicker. */
export const HEADER_SCROLL_JITTER = 6;

type HeaderScrollState = {
  /** Scroll position at the last check. */
  lastY: number;
  /** Scroll position now. */
  y: number;
  /** Whether the header is showing right now. */
  visible: boolean;
};

/**
 * Decides if the header should show: always near the top, hidden when
 * scrolling down, shown again when scrolling up. Tiny moves keep it as it is.
 */
export function nextHeaderVisible({ lastY, y, visible }: HeaderScrollState): boolean {
  if (y <= HEADER_ALWAYS_SHOW_Y) return true;

  const moved = y - lastY;
  if (Math.abs(moved) < HEADER_SCROLL_JITTER) return visible;

  return moved < 0;
}
