"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";

import type { ClutterPiece } from "@/lib/landing/story";

/**
 * One piece of desk clutter: a paper, an e-blast envelope or a sticky note.
 * If it has an `enter` window it drops onto the desk from above; during its
 * `exit` window it flies off the edge. Purely decorative, so screen readers skip it.
 */
export function ClutterItem({
  item,
  progress,
  z,
}: {
  item: ClutterPiece;
  progress: MotionValue<number>;
  z: number;
}) {
  const hasEnter = Boolean(item.enter);
  const enterWindow = item.enter ?? [0, 1];

  // Dropping in: from high above the desk down to its resting height.
  const drop = useTransform(progress, enterWindow, [hasEnter ? 420 : 0, 0], { clamp: true });
  const enterOpacity = useTransform(progress, enterWindow, [hasEnter ? 0 : 1, 1], { clamp: true });

  // Flying off: 0 = resting, 1 = gone.
  const out = useTransform(progress, item.exit, [0, 1], { clamp: true });
  const x = useTransform(out, (v) => item.dx * v);
  const y = useTransform(out, (v) => item.dy * v);
  const zz = useTransform([drop, out], ([d, v]: number[]) => z + d + v * 260);
  const rotate = useTransform(out, (v) => item.rot + item.spin * v);
  const opacity = useTransform([enterOpacity, out], ([a, v]: number[]) =>
    a * (v < 0.75 ? 1 : Math.max(0, 1 - (v - 0.75) / 0.15))
  );

  const base =
    "absolute flex flex-col gap-[7px] rounded-[3px] p-3 shadow-[0_6px_14px_rgba(0,0,0,.22)]";
  const look =
    item.kind === "sticky"
      ? "bg-[#FFF3B0] text-[#3A3F4A]"
      : item.kind === "envelope"
        ? "bg-[#F4F6FA] text-[#3A3F4A]"
        : "bg-white text-[#3A3F4A]";

  return (
    <motion.div
      aria-hidden="true"
      className={`${base} ${look}`}
      style={{
        left: item.x,
        top: item.y,
        width: item.w,
        height: item.h,
        x,
        y,
        z: zz,
        rotate,
        opacity,
      }}
    >
      {/* Envelope flap */}
      {item.kind === "envelope" && (
        <span
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 border-b border-black/10"
          style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", background: "rgba(0,0,0,.05)" }}
        />
      )}
      <span
        className={`relative text-[11px] font-semibold leading-tight ${
          item.alert ? "text-[#C2410C]" : ""
        }`}
      >
        {item.label}
      </span>
      {item.kind !== "envelope" &&
        [86, 70, 78, 52].map((w) => (
          <span key={w} className="h-[3px] rounded-sm bg-black/[0.12]" style={{ width: `${w}%` }} />
        ))}
    </motion.div>
  );
}
