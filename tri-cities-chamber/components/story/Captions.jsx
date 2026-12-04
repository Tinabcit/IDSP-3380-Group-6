import { AnimatePresence, motion } from 'framer-motion';

/** The side caption for the current chapter, cross-fading as chapters change. */
export default function Captions({ chapter, index }) {
  return (
    <div className="pointer-events-none absolute bottom-16 left-[clamp(20px,4vw,64px)] z-[6] w-[min(420px,calc(100vw-40px))]" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="rounded-[18px] bg-stone/80 px-6 py-[22px] backdrop-blur-md"
        >
          <span className="font-mono text-xs text-signal">[ 0{index + 1} ] {chapter.kicker}</span>
          <h2 className="mt-3 text-[clamp(1.8rem,2.8vw,2.6rem)] font-bold leading-none tracking-[-0.04em]">{chapter.title}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted">{chapter.body}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
