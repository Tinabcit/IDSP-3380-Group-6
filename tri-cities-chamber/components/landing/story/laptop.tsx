"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";

import { card, laptop, weekDays, weekHeader, weekSlot } from "@/lib/landing/story";

/** Cells for the busy spreadsheet. A few are red, like overdue rows. */
const CELLS = Array.from({ length: 48 }, (_, i) => i);
const RED_CELLS = new Set([5, 14, 22, 31, 39]);

/**
 * The laptop lying open on the desk. Its screen starts as a busy spreadsheet,
 * goes blank once the contract is found, then shows an empty week that the
 * task cards land on.
 */
export function Laptop({ progress }: { progress: MotionValue<number> }) {
  const sheetOpacity = useTransform(progress, laptop.spreadsheetOut, [1, 0], { clamp: true });
  const weekOpacity = useTransform(progress, laptop.weekIn, [0, 1], { clamp: true });
  const s = laptop.screen;
  const k = laptop.keyboard;

  return (
    <div aria-hidden="true">
      {/* Keyboard half */}
      <div
        className="absolute rounded-[14px] bg-[#D9DEE6] shadow-[0_14px_30px_rgba(0,0,0,.2)]"
        style={{
          left: k.x,
          top: k.y,
          width: k.width,
          height: k.height,
          transform: "translateZ(2px)",
        }}
      >
        <div
          className="absolute inset-x-6 top-5 h-[96px] rounded-md"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(0,0,0,.08) 1px, transparent 1px), linear-gradient(rgba(0,0,0,.08) 1px, transparent 1px)",
            backgroundSize: "26px 24px",
          }}
        />
        <div className="absolute bottom-5 left-1/2 h-12 w-32 -translate-x-1/2 rounded-md bg-black/[0.07]" />
      </div>

      {/* Screen half */}
      <div
        className="absolute overflow-hidden rounded-[14px] border-[10px] border-[#1F2430] bg-white shadow-[0_14px_30px_rgba(0,0,0,.25)]"
        style={{
          left: s.x,
          top: s.y,
          width: s.width,
          height: s.height,
          transform: "translateZ(2px)",
        }}
      >
        {/* Busy spreadsheet */}
        <motion.div
          className="absolute inset-0 grid grid-cols-6 gap-px bg-black/10 p-px"
          style={{ opacity: sheetOpacity }}
        >
          {CELLS.map((i) => (
            <span
              key={i}
              className={RED_CELLS.has(i) ? "bg-[#FDE2E1]" : i < 6 ? "bg-[#E8EDF5]" : "bg-white"}
            />
          ))}
        </motion.div>

        {/* Empty week, waiting for the cards */}
        <motion.div className="absolute inset-0" style={{ opacity: weekOpacity }}>
          <div
            className="absolute rounded-md border border-dashed border-[#001D3D]/30"
            style={{
              left: weekHeader.x - s.x - 10,
              top: weekHeader.y - s.y - 10,
              width: card.width,
              height: card.height,
            }}
          />
          {weekDays.map((day) => {
            const slot = weekSlot(day);
            return (
              <div key={day}>
                <span
                  className="absolute text-[11px] font-semibold text-[#6B7280]"
                  style={{ left: 10, top: slot.y - s.y - 10 + 9 }}
                >
                  {day}
                </span>
                <span
                  className="absolute rounded-md bg-[#F1F4F9]"
                  style={{
                    left: slot.x - s.x - 10,
                    top: slot.y - s.y - 10,
                    width: card.width,
                    height: card.height,
                  }}
                />
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
