"use client";

import { useEffect } from "react";

import { followSystemTheme } from "@/lib/theme";

/**
 * Renders nothing. While the theme is set to "default", it keeps the page in
 * step when the computer switches between light and dark mode.
 */
export function ThemeSync() {
  useEffect(() => followSystemTheme(), []);
  return null;
}
