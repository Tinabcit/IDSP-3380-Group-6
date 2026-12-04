"use client";

import {
  AnimatePresence,
  motion,
  useTransform,
  type MotionValue,
} from "framer-motion";

import { card, contract, terms, type StoryTerm } from "@/lib/landing/story";

/** Says which day (or the summary) a highlighted line turns into. */
function landsLabel(term: StoryTerm): string {
  return term.lands === "header"
    ? "This becomes the summary at the top."
    : `This becomes a task on ${term.lands === "Mon" ? "Monday" : term.lands === "Thu" ? "Thursday" : "Friday"}.`;
}

/**
 * One line on the contract. A cyan highlight sweeps across it during its
 * `highlight` window. Clicking it shows where the line ends up.
 */
function TermLine({
  term,
  index,
  progress,
  active,
  onPick,
}: {
  term: StoryTerm;
  index: number;
  progress: MotionValue<number>;
  active: boolean;
  onPick: () => void;
}) {
  const sweep = useTransform(progress, term.highlight, [0, 1], { clamp: true });

  return (
    <div
      className="absolute"
      style={{
        left: 28,
        top: 150 + index * 50,
        width: card.width,
        height: card.height,
      }}
    >
      <button
        type="button"
        onClick={onPick}
        className="relative flex h-full w-full items-center rounded-[3px] px-2 text-left text-[15px] font-medium text-[#001D3D] focus-visible:outline-2 focus-visible:outline-[#FFC300]"
        aria-describedby={active ? `term-tip-${term.id}` : undefined}
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 origin-left rounded-[3px] bg-[#FFC300]/40"
          style={{ scaleX: sweep }}
        />
        <span className="relative">{term.text}</span>
      </button>

      <AnimatePresence>
        {active && (
          <motion.span
            id={`term-tip-${term.id}`}
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute left-0 top-full z-10 mt-1 whitespace-nowrap rounded-md bg-[#001D3D] px-2.5 py-1.5 text-xs font-medium text-[#FFFFE8] shadow-lg"
          >
            {landsLabel(term)}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * The focal object: the signed sponsorship contract. It starts pushed under the
 * pile, slides free and lies flat, then fades back once its tasks have left.
 */
export function ContractSheet({
  progress,
  activeTerm,
  onPickTerm,
}: {
  progress: MotionValue<number>;
  activeTerm: string | null;
  onPickTerm: (id: string) => void;
}) {
  const x = useTransform(progress, contract.slide, [contract.start.dx, 0], {
    clamp: true,
  });
  const y = useTransform(progress, contract.slide, [contract.start.dy, 0], {
    clamp: true,
  });
  const rotate = useTransform(
    progress,
    contract.slide,
    [contract.start.rot, 0],
    { clamp: true },
  );
  const z = useTransform(progress, contract.slide, [1, 24], { clamp: true });
  const opacity = useTransform(progress, contract.fade, [1, 0.35], {
    clamp: true,
  });
  const scale = useTransform(progress, contract.fade, [1, 0.9], {
    clamp: true,
  });

  return (
    <motion.article
      aria-label="Sample sponsorship contract"
      className="absolute rounded-[3px] bg-white px-7 py-6 text-[#001D3D] shadow-[0_18px_34px_rgba(0,0,0,.22)] ring-1 ring-black/5"
      style={{
        left: contract.x,
        top: contract.y,
        width: contract.width,
        height: contract.height,
        x,
        y,
        z,
        rotate,
        opacity,
        scale,
      }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#003566]">
        Signed
      </p>
      <h3 className="mt-1 text-lg font-bold leading-tight">{contract.title}</h3>
      <p className="mt-2 text-xs text-[#4B5563]">Partner: {contract.partner}</p>
      <p className="text-xs text-[#4B5563]">Event: {contract.event}</p>
      <div className="mt-3 h-px bg-black/10" />

      {terms.map((term, i) => (
        <TermLine
          key={term.id}
          term={term}
          index={i}
          progress={progress}
          active={activeTerm === term.id}
          onPick={() => onPickTerm(term.id)}
        />
      ))}

      {/* Signature line */}
      <div className="absolute bottom-6 left-7 right-7">
        <div className="h-px bg-black/20" />
        <p className="mt-1 text-[10px] text-[#6B7280]">Signature</p>
      </div>
    </motion.article>
  );
}
