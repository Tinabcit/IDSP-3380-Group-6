import { AnimatePresence, motion, useTransform } from 'framer-motion';
import { coverOpen, handled, notebook } from '../../data/story.js';
import TaskLine from './TaskLine.jsx';

/**
 * The focal object. The cover is two faces glued back to back
 * (backface-visibility: hidden). Rotating it -180° around its left edge
 * hides the brand face and reveals the task list on its back.
 */
export default function Notebook({ progress, tasks, doneFlags, onToggleTask }) {
  const rotateY = useTransform(progress, coverOpen, [0, -180], { clamp: true });
  const doneCount = doneFlags.filter(Boolean).length;
  const allDone = doneCount === tasks.length;

  return (
    <div className="preserve-3d absolute left-[238px] top-[140px] h-[360px] w-[524px]" style={{ transform: 'translateZ(4px)' }}>
      {/* Right page: what was handled for you */}
      <div className="ruled absolute left-[262px] top-0 flex h-[360px] w-[262px] flex-col rounded-[2px_8px_8px_2px] bg-paper px-6 py-[22px] shadow-[0_14px_28px_rgba(0,0,0,.3)]">
        <span className="font-mono text-[10px] text-[#8A8780]">{handled.heading}</span>
        <div className="mt-3.5 font-hand text-2xl leading-8 text-[#3A3F4A]">
          {handled.lines.map((l) => <p key={l} className="m-0 whitespace-nowrap">{l}</p>)}
        </div>
        <AnimatePresence>
          {allDone && (
            <motion.div
              key="stamp"
              initial={{ scale: 2.2, rotate: -24, opacity: 0 }}
              animate={{ scale: 1, rotate: -14, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 18 }}
              className="mt-auto flex h-[104px] w-[104px] items-center justify-center self-end rounded-full border-[3px] border-signal text-center text-[15px] font-bold leading-tight tracking-[0.06em] text-signal"
            >
              {handled.stamp[0]}<br />{handled.stamp[1]}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Cover: rotates around its left edge (the spine) */}
      <motion.div
        className="preserve-3d absolute left-[262px] top-0 h-[360px] w-[262px]"
        style={{ rotateY, z: 2, transformOrigin: '0% 50%' }}
      >
        {/* Front face */}
        <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-[3px_10px_10px_3px] bg-signal px-6 py-[26px] text-ink shadow-[0_18px_30px_rgba(0,0,0,.35),inset_6px_0_0_rgba(0,0,0,.15)]">
          <span className="text-[22px] font-bold tracking-tight">{notebook.brand}</span>
          <span className="font-mono text-[10px] opacity-70">{notebook.subtitle}</span>
          <span className="absolute bottom-0 right-[18px] top-0 w-2.5 bg-ink/85" />
        </div>
        {/* Back face (becomes the left page once open) */}
        <div
          className="backface-hidden ruled absolute inset-0 flex flex-col rounded-[8px_2px_2px_8px] bg-paper px-[22px] py-[22px] shadow-[inset_-10px_0_18px_rgba(0,0,0,.08)]"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <span className="font-mono text-[10px] text-[#8A8780]">
            {notebook.tasksHeading} · {doneCount}/{tasks.length}
          </span>
          <div className="mt-2.5 flex flex-col">
            {tasks.map((t, i) => (
              <TaskLine key={t.text} text={t.text} done={doneFlags[i]} onToggle={() => onToggleTask(i)} />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
