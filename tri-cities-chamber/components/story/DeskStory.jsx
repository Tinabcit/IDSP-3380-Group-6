import { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  STORY_LENGTH_VH,
  camera,
  chapters,
  clutter,
  desk,
  headline,
  headlineOut,
  tasks,
} from '../../data/story.js';
import useFitScale from '../../hooks/useFitScale.js';
import usePointerTilt from '../../hooks/usePointerTilt.js';
import useThresholdIndex from '../../hooks/useThresholdIndex.js';
import Captions from './Captions.jsx';
import ClutterItem from './ClutterItem.jsx';
import Notebook from './Notebook.jsx';

const easeInOut = (t) => t * t * (3 - 2 * t);

/**
 * Scroll-driven product story.
 *
 * How it works:
 * 1. The <section> is tall (STORY_LENGTH_VH). Inside it, the stage is `position: sticky`,
 *    so it stays on screen while the section scrolls past.
 * 2. useScroll turns that scroll distance into `progress`, a motion value from 0 to 1.
 * 3. Every animation is a useTransform of `progress`, so scrolling back plays it in reverse
 *    and nothing re-renders React on each frame.
 */
export default function DeskStory() {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();
  const fit = useFitScale();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  // Reduced motion: freeze the scene on the "notebook open, tasks done" frame.
  const frozen = useMotionValue(0.72);
  const progress = reduced ? frozen : scrollYProgress;

  // Camera: interpolate between keyframes.
  const stops = camera.map((k) => k.at);
  const ease = Array(stops.length - 1).fill(easeInOut);
  const rotateX = useTransform(progress, stops, camera.map((k) => k.rotX), { ease });
  const rotateZ = useTransform(progress, stops, camera.map((k) => k.rotZ), { ease });
  const baseScale = useTransform(progress, stops, camera.map((k) => k.scale), { ease });
  const scale = useTransform(baseScale, (v) => v * fit);
  const y = useTransform(progress, stops, camera.map((k) => k.y), { ease });

  const tilt = usePointerTilt({ enabled: !reduced });

  const headlineOpacity = useTransform(progress, headlineOut, [1, 0]);
  const headlineY = useTransform(progress, headlineOut, [0, -30]);
  const barScale = useTransform(progress, [0, 1], [0, 1]);

  // Discrete steps: only these cause React renders, and only when they change.
  const chapterIndex = Math.max(0, useThresholdIndex(progress, chapters.map((c) => c.from)) - 1);
  const ticksReached = useThresholdIndex(progress, tasks.map((t) => t.at));

  // User interaction overrides the scroll-driven defaults.
  const [tossed, setTossed] = useState(() => new Set());
  const [taskOverrides, setTaskOverrides] = useState({});
  const doneFlags = tasks.map((_, i) => taskOverrides[i] ?? i < ticksReached);

  const reset = () => {
    setTossed(new Set());
    setTaskOverrides({});
    sectionRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      aria-label="How it works"
      className="relative"
      style={{ height: reduced ? 'auto' : `${STORY_LENGTH_VH}vh` }}
    >
      <div
        className={`${reduced ? 'relative' : 'sticky top-0'} h-[100svh] min-h-[640px] overflow-hidden`}
        style={{ perspective: 1700, perspectiveOrigin: '50% 35%' }}
      >
        <motion.h1
          style={{ opacity: headlineOpacity, y: headlineY }}
          className="pointer-events-none absolute inset-x-0 top-24 z-[5] px-6 text-center text-[clamp(2.6rem,6.4vw,6rem)] font-bold leading-[0.92] tracking-[-0.05em]"
        >
          {headline[0]}<br />{headline[1]}
        </motion.h1>

        {/* Mouse tilt wrapper */}
        <motion.div className="preserve-3d absolute left-1/2 top-[54%] h-0 w-0" style={tilt}>
          {/* Desk plane: the "camera" moves by transforming this */}
          <motion.div
            className="preserve-3d absolute"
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
            <div className="absolute inset-0 rounded-[28px] bg-mat shadow-[0_60px_120px_rgba(0,0,0,.25)]" />
            <div className="absolute inset-3.5 rounded-[20px] border border-dashed border-white/[0.08]" />

            {clutter.map((item, i) => (
              <ClutterItem
                key={item.id}
                item={item}
                z={8 + i * 0.6}
                progress={progress}
                tossed={tossed.has(item.id)}
                onToss={() => setTossed((s) => new Set(s).add(item.id))}
              />
            ))}

            {/* Pen */}
            <div
              aria-hidden="true"
              className="absolute left-[770px] top-[230px] h-[210px] w-3.5 rounded-[7px] bg-gradient-to-r from-[#111] via-[#3a3a3a] to-[#111] shadow-[6px_10px_14px_rgba(0,0,0,.35)]"
              style={{ transform: 'rotate(18deg) translateZ(6px)' }}
            />

            <Notebook
              progress={progress}
              tasks={tasks}
              doneFlags={doneFlags}
              onToggleTask={(i) => setTaskOverrides((o) => ({ ...o, [i]: !doneFlags[i] }))}
            />
          </motion.div>
        </motion.div>

        <Captions chapter={chapters[chapterIndex]} index={chapterIndex} />

        <div className="absolute bottom-16 right-[clamp(20px,4vw,64px)] z-[6] hidden flex-col items-end gap-3 rounded-2xl bg-stone/80 p-4 backdrop-blur-md md:flex">
          <span className="font-mono text-xs text-[#6B6862]">Click papers to toss · tick tasks yourself</span>
          <button type="button" onClick={reset} className="min-h-10 rounded-full border border-ink px-4 font-mono text-xs transition-transform hover:-translate-y-0.5">
            [ Make a mess again ]
          </button>
          <div className="h-[3px] w-[180px] overflow-hidden rounded bg-ink/10">
            <motion.div className="h-full origin-left bg-signal" style={{ scaleX: barScale }} />
          </div>
        </div>
      </div>
    </section>
  );
}
