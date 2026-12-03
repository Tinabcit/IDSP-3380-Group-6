"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { nextHeaderVisible } from "@/lib/landing/header-visibility";

/**
 * A header that sticks to the top of the screen. It slides away when you
 * scroll down and comes back when you scroll up. It also stays visible while
 * a keyboard user is tabbing through it.
 */
export function HideOnScrollHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [visible, setVisible] = useState(true);
  const [hasFocus, setHasFocus] = useState(false);
  const lastY = useRef(0);
  const visibleRef = useRef(true);

  // Listen to scrolling and update at most once per animation frame.
  useEffect(() => {
    lastY.current = window.scrollY;
    let frame = 0;

    /** Checks the new scroll position and shows or hides the header. */
    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const next = nextHeaderVisible({
          lastY: lastY.current,
          y,
          visible: visibleRef.current,
        });
        lastY.current = y;
        if (next !== visibleRef.current) {
          visibleRef.current = next;
          setVisible(next);
        }
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const shown = visible || hasFocus;

  return (
    <header
      className={`sticky top-0 z-50 bg-background transition-transform duration-300 ease-out motion-reduce:transition-none ${
        shown ? "translate-y-0" : "-translate-y-full"
      } ${className}`}
      onFocus={() => setHasFocus(true)}
      onBlur={(e) => {
        // Only count it as leaving when focus moves outside the header.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHasFocus(false);
        }
      }}
    >
      {children}
    </header>
  );
}
