import { motion } from 'framer-motion';

/** A handwritten task with an animated tick and strike-through. */
export default function TaskLine({ text, done, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={done}
      className="flex h-8 items-center gap-2.5 text-left text-[#22262E]"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <motion.path
          d="M6 12.5l4 4L19 6"
          fill="none"
          stroke="#FF5A1F"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: done ? 1 : 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </svg>
      <span className="relative whitespace-nowrap font-hand text-[23px] leading-none" style={{ color: done ? '#8A8780' : undefined }}>
        {text}
        <motion.span
          aria-hidden="true"
          className="absolute -left-0.5 top-[54%] h-0.5 rounded-sm bg-signal"
          initial={false}
          animate={{ width: done ? 'calc(100% + 4px)' : '0%' }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </span>
    </button>
  );
}
