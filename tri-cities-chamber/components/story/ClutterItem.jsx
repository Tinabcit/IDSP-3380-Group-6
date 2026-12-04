import { useEffect } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';

/**
 * One sheet or sticky note. It leaves the desk when either
 *  - scroll progress passes through its `window`, or
 *  - the user clicks it (`tossed`).
 * Whichever is further along wins, so a tossed paper stays gone while scrolling.
 */
export default function ClutterItem({ item, progress, tossed, onToss, z }) {
  const scrolled = useTransform(progress, item.window, [0, 1], { clamp: true });
  const manual = useMotionValue(tossed ? 1 : 0);

  useEffect(() => {
    const controls = animate(manual, tossed ? 1 : 0, { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] });
    return () => controls.stop();
  }, [tossed, manual]);

  const e = useTransform([scrolled, manual], ([a, b]) => Math.max(a, b));
  const x = useTransform(e, (v) => item.dx * v);
  const y = useTransform(e, (v) => item.dy * v);
  const zz = useTransform(e, (v) => z + v * 260);
  const rotate = useTransform(e, (v) => item.rot + item.spin * v);
  const opacity = useTransform(e, [0.75, 0.9], [1, 0]);
  const pointerEvents = useTransform(e, (v) => (v > 0.5 ? 'none' : 'auto'));

  const sticky = item.kind === 'sticky';
  return (
    <motion.button
      type="button"
      onClick={onToss}
      aria-label={`Toss "${item.label}" off the desk`}
      style={{ left: item.x, top: item.y, width: item.w, height: item.h, x, y, z: zz, rotate, opacity, pointerEvents }}
      whileHover={{ boxShadow: '0 18px 30px rgba(0,0,0,.22)' }}
      className={`absolute flex flex-col gap-[7px] rounded-[3px] p-3 text-left shadow-[0_6px_14px_rgba(0,0,0,.25)] ${sticky ? 'bg-sticky' : 'bg-white'}`}
    >
      <span className={`font-mono text-[10px] font-medium ${item.alert ? 'text-[#D93B0B]' : 'text-[#3A3F4A]'}`}>{item.label}</span>
      {[86, 70, 78, 52].map((w) => (
        <span key={w} className="h-[3px] rounded-sm bg-black/[0.12]" style={{ width: `${w}%` }} />
      ))}
    </motion.button>
  );
}
