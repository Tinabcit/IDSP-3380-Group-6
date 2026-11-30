// ─────────────────────────────────────────────────────────────────────────────
// Everything that defines the story lives here. To rebrand, edit this file and
// the colors in tailwind.config.js. Components should not need changes.
//
// All timings are in "progress" units: 0 = story section reaches the top of the
// screen, 1 = the user has scrolled to the end of the pinned section.
// ─────────────────────────────────────────────────────────────────────────────

/** How long the pinned story lasts, in viewport heights. Higher = slower story. */
export const STORY_LENGTH_VH = 420;

/**
 * Camera keyframes for the desk plane.
 * at: progress, rotX/rotZ: degrees, scale: zoom, y: px offset.
 * Framer Motion interpolates between neighbours with an ease-in-out curve.
 */
export const camera = [
  { at: 0.0, rotX: 58, rotZ: -12, scale: 0.86, y: 70 }, // cluttered overview
  { at: 0.2, rotX: 54, rotZ: -8, scale: 0.9, y: 50 },
  { at: 0.4, rotX: 32, rotZ: -3, scale: 1.0, y: 20 },
  { at: 0.5, rotX: 12, rotZ: 0, scale: 1.28, y: 0 }, // looking down at the notebook
  { at: 0.76, rotX: 12, rotZ: 0, scale: 1.28, y: 0 }, // hold while tasks tick
  { at: 0.9, rotX: 44, rotZ: 6, scale: 0.92, y: 40 },
  { at: 1.0, rotX: 50, rotZ: 8, scale: 0.86, y: 60 }, // pulled back, clear desk
];

/** When the notebook cover swings open [start, end]. */
export const coverOpen = [0.22, 0.4];

/** Fade the opening headline out by this progress. */
export const headlineOut = [0.06, 0.12];

/** Desk size in px (the scene is scaled down to fit narrow screens). */
export const desk = { width: 1000, height: 640 };

/**
 * The clutter. Each item flies off the desk during its own window of progress.
 * kind: 'sheet' (white paper) or 'sticky' (yellow note)
 * x/y: position on the desk in px. rot: resting angle.
 */
const clutterBase = [
  { label: 'URGENT??', kind: 'sheet', x: 40, y: 40, alert: true },
  { label: 'INVOICE #2291', kind: 'sheet', x: 170, y: 30 },
  { label: 'PROMO — 30% OFF', kind: 'sheet', x: 820, y: 40 },
  { label: 'RE: RE: RE: Q4', kind: 'sheet', x: 690, y: 20 },
  { label: 'NEWSLETTER', kind: 'sheet', x: 40, y: 420 },
  { label: 'CALENDAR UPDATE', kind: 'sheet', x: 180, y: 460 },
  { label: 'RECEIPT', kind: 'sheet', x: 820, y: 430 },
  { label: 'FWD: FWD:', kind: 'sheet', x: 650, y: 470 },
  { label: 'call back?', kind: 'sticky', x: 300, y: 300 },
  { label: 'SHIPPING NOTICE', kind: 'sheet', x: 560, y: 120 },
  { label: 'WEEKLY DIGEST', kind: 'sheet', x: 420, y: 40 },
  { label: 'ASAP', kind: 'sticky', x: 880, y: 250, alert: true },
  { label: 'SALE ENDS SOON', kind: 'sheet', x: 30, y: 230 },
  { label: 'ticket #482', kind: 'sticky', x: 480, y: 470 },
];

// Deterministic pseudo-random so the layout is identical on every load (and on the server).
const seeded = (i, salt) => {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export const clutter = clutterBase.map((c, i) => {
  const cx = desk.width / 2;
  const cy = desk.height / 2;
  // Fly outward, away from the centre of the desk, with a little wobble.
  const angle = Math.atan2(c.y - cy, c.x - cx) + (seeded(i, 1) - 0.5) * 0.8;
  return {
    ...c,
    id: `clutter-${i}`,
    w: c.kind === 'sticky' ? 96 : 132,
    h: c.kind === 'sticky' ? 96 : 168,
    rot: (seeded(i, 2) - 0.5) * 56,
    spin: (seeded(i, 3) - 0.5) * 320,
    dx: Math.cos(angle) * 1100,
    dy: Math.sin(angle) * 900,
    // Staggered exits: item 0 leaves first.
    window: [0.06 + i * 0.013, 0.13 + i * 0.013],
  };
});

/** Tasks written in the notebook. Each ticks itself off at `at` progress. */
export const tasks = [
  { text: 'Reply to Alex — Q4 budget', at: 0.52 },
  { text: 'Confirm 2 pm client call', at: 0.56 },
  { text: 'Sign the contract', at: 0.6 },
  { text: 'Review onboarding spec', at: 0.64 },
  { text: 'Close the laptop by six', at: 0.68 },
];

/** Right-hand page: what the product handled for you. */
export const handled = {
  heading: 'LATER — HANDLED FOR YOU',
  lines: ['5 pm digest — 18 newsletters', 'Filed — 41 receipts', 'Muted — 9 promos'],
  stamp: ['INBOX', 'QUIET'],
};

export const notebook = {
  brand: 'YOUR BRAND',
  subtitle: 'VOL. 01 — TODAY ONLY',
  tasksHeading: 'TODAY — NEEDS YOU',
};

export const headline = ['Made for inboxes.', 'Built for desks.'];

/** Captions that change as the story progresses. `from` is the progress where each starts. */
export const chapters = [
  { from: 0, kicker: 'The problem', title: 'Your desk is buried. Your inbox is worse.', body: 'Every message lands like another sheet of paper — urgent mail, junk and receipts, all in the same pile.' },
  { from: 0.18, kicker: 'What we do', title: 'It clears the desk for you.', body: 'Each message is sorted the moment it arrives, so the clutter is gone before you sit down.' },
  { from: 0.44, kicker: 'Your notebook', title: 'One page. Only what matters.', body: 'What needs you becomes a short list. Tick it off and get on with your day.' },
  { from: 0.8, kicker: 'Done', title: 'A clear desk. A quiet mind.', body: 'Everything else is waiting in tonight’s digest, or filed where you’ll find it.' },
];
