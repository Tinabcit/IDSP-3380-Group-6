/*
 * Everything that defines the landing page hero story lives here: the camera,
 * the clutter, the contract, the task cards and the captions. Components read
 * this file and should not need changes to retime or reword the story.
 *
 * All timings are in "progress" units: 0 = the story section reaches the top of
 * the screen, 1 = the visitor has scrolled to the end of the pinned section.
 * Plan: content/story-plan.md. Copy rules: CLAUDE.md and content/facts.md.
 */

/** A [start, end] range of scroll progress. */
export type Window = [number, number];

/** How long the pinned story lasts, in viewport heights. Higher = slower story. */
export const STORY_LENGTH_VH = 420;

/** Desk size in px. The whole scene is scaled down to fit narrow screens. */
export const desk = { width: 1000, height: 640 };

/** One camera position. rotX / rotZ in degrees, y in px, scale is zoom. */
export interface CameraKey {
  at: number;
  rotX: number;
  rotZ: number;
  y: number;
  scale: number;
}

/** Camera keyframes for the desk plane. Neighbours are blended with an ease-in-out curve. */
export const camera: CameraKey[] = [
  { at: 0.0, rotX: 55, rotZ: -8, y: 60, scale: 0.88 }, // wide, messy desk
  { at: 0.2, rotX: 50, rotZ: -4, y: 40, scale: 0.94 }, // lean in toward the pile
  { at: 0.4, rotX: 22, rotZ: 0, y: 10, scale: 1.12 }, // over the contract, nearly top-down
  { at: 0.7, rotX: 22, rotZ: 0, y: 10, scale: 1.08 }, // hold while the cards rise
  { at: 0.9, rotX: 36, rotZ: 5, y: 30, scale: 0.98 }, // swing toward the laptop
  { at: 1.0, rotX: 42, rotZ: 4, y: 40, scale: 0.92 }, // settle on the calm desk
];

/** The opening headline, and when it fades out. */
export const headline = ["Contracts in.", "Tasks out."];
export const headlineOut: Window = [0.04, 0.1];

/** Where the contract rests once it has slid free of the pile (desk px). */
export const contract = {
  x: 140,
  y: 100,
  width: 320,
  height: 420,
  /** Where it starts: pushed under the pile, turned a little. Offsets from x / y. */
  start: { dx: 120, dy: 60, rot: 14 },
  slide: [0.2, 0.32] as Window,
  /** Fades back once its tasks have left. */
  fade: [0.8, 0.92] as Window,
  title: "Sponsorship Agreement (sample)",
  partner: "[PLACEHOLDER] Partner",
  event: "Business Gala (sample)",
};

/** Size of a highlighted line on the contract and of the task card it becomes. */
export const card = { width: 264, height: 32 };

/** The laptop lies open on the right of the desk. The week appears on its screen. */
export const laptop = {
  screen: { x: 580, y: 70, width: 360, height: 250 },
  keyboard: { x: 570, y: 332, width: 380, height: 190 },
  /** The busy spreadsheet fades out once the contract is found. */
  spreadsheetOut: [0.3, 0.4] as Window,
  /** The empty week fades in before the cards land. */
  weekIn: [0.7, 0.76] as Window,
};

/** The days on the laptop's week, top to bottom. */
export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export type WeekDay = (typeof weekDays)[number];

/** Desk position of the header slot at the top of the laptop screen. */
export const weekHeader = { x: laptop.screen.x + 48, y: laptop.screen.y + 18 };

/** Desk position of the card slot for a given day on the laptop screen. */
export function weekSlot(day: WeekDay): { x: number; y: number } {
  const row = weekDays.indexOf(day);
  return { x: laptop.screen.x + 72, y: laptop.screen.y + 66 + row * 36 };
}

/** The highlighter sweeps down the right side of the contract. */
export const highlighter = {
  x: contract.x + contract.width - 24,
  fromY: contract.y + 120,
  toY: contract.y + 330,
  sweep: [0.4, 0.66] as Window,
  out: [0.66, 0.72] as Window,
};

/**
 * The four lines on the contract that get highlighted, and the task card each
 * one becomes. Amounts and days are example values inside a sample document.
 */
export interface StoryTerm {
  id: string;
  /** The line as printed on the contract. */
  text: string;
  /** The task card it turns into. */
  task: string;
  /** Day the card lands on, or "header" for the summary card at the top. */
  lands: WeekDay | "header";
  highlight: Window;
  fold: Window;
  land: Window;
}

export const terms: StoryTerm[] = [
  {
    id: "amount",
    text: "Total: $5,000",
    task: "Gala sponsorship: $5,000",
    lands: "header",
    highlight: [0.42, 0.47],
    fold: [0.46, 0.56],
    land: [0.72, 0.84],
  },
  {
    id: "deposit",
    text: "Deposit: $2,500 due Mon",
    task: "Collect deposit: $2,500",
    lands: "Mon",
    highlight: [0.48, 0.53],
    fold: [0.52, 0.62],
    land: [0.74, 0.86],
  },
  {
    id: "balance",
    text: "Balance: $2,500 due Thu",
    task: "Collect balance: $2,500",
    lands: "Thu",
    highlight: [0.54, 0.59],
    fold: [0.58, 0.68],
    land: [0.76, 0.88],
  },
  {
    id: "renewal",
    text: "Renewal review: Fri",
    task: "Review renewal",
    lands: "Fri",
    highlight: [0.6, 0.65],
    fold: [0.64, 0.72],
    land: [0.78, 0.9],
  },
];

/** Desk position of a highlighted line on the contract (where its card starts). */
export function termSlot(index: number): { x: number; y: number } {
  return { x: contract.x + 28, y: contract.y + 150 + index * 50 };
}

/** Desk position a card ends on: the header slot or its day's slot. */
export function cardTarget(term: StoryTerm): { x: number; y: number } {
  return term.lands === "header" ? weekHeader : weekSlot(term.lands);
}

/** The check that draws itself on the deposit card at the very end. */
export const finalCheck: Window = [0.92, 0.97];

/** When the closing button fades in. */
export const ctaIn: Window = [0.92, 0.98];

/** One piece of clutter on the desk. */
export interface ClutterPiece {
  id: string;
  label: string;
  kind: "paper" | "envelope" | "sticky";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Resting angle in degrees. */
  rot: number;
  /** Extra spin while flying off, in degrees. */
  spin: number;
  /** How far it flies off the desk, in px. */
  dx: number;
  dy: number;
  /** Optional: when it drops onto the desk (e-blasts arrive during chapter 1). */
  enter?: Window;
  /** When it flies off the desk. */
  exit: Window;
  /** Shown in red, like an overdue note. */
  alert?: boolean;
}

const clutterBase: Omit<ClutterPiece, "id" | "w" | "h" | "rot" | "spin" | "dx" | "dy" | "exit">[] = [
  { label: "Spreadsheet v7 FINAL", kind: "paper", x: 180, y: 70 },
  { label: "Who has the contract?", kind: "sticky", x: 330, y: 250, alert: true },
  { label: "Printed e-blast", kind: "paper", x: 250, y: 300 },
  { label: "Payment schedule (old)", kind: "paper", x: 40, y: 380 },
  { label: "deposit due??", kind: "sticky", x: 70, y: 150, alert: true },
  { label: "Notes from the call", kind: "paper", x: 380, y: 440 },
  { label: "Fwd: Fwd: deposit?", kind: "envelope", x: 470, y: 40, enter: [0.02, 0.08] },
  { label: "E-blast: Gala update", kind: "envelope", x: 30, y: 30, enter: [0.05, 0.11] },
  { label: "Reminder!!", kind: "envelope", x: 480, y: 520, enter: [0.08, 0.14], alert: true },
  { label: "Re: invoice?", kind: "envelope", x: 790, y: 540, enter: [0.11, 0.17] },
  { label: "who changed this?", kind: "sticky", x: 860, y: 380, alert: true },
];

/** Gives the same "random" number every time, so the layout matches on server and client. */
function seeded(i: number, salt: number): number {
  const s = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Size of each kind of clutter, in px. */
const clutterSize = {
  paper: { w: 132, h: 168 },
  envelope: { w: 150, h: 92 },
  sticky: { w: 96, h: 96 },
};

/** The clutter, with sizes, angles and staggered exit windows filled in. */
export const clutter: ClutterPiece[] = clutterBase.map((c, i) => {
  const cx = desk.width / 2;
  const cy = desk.height / 2;
  // Fly outward, away from the centre of the desk, with a little wobble.
  const angle = Math.atan2(c.y - cy, c.x - cx) + (seeded(i, 1) - 0.5) * 0.8;
  return {
    ...c,
    id: `clutter-${i}`,
    ...clutterSize[c.kind],
    rot: (seeded(i, 2) - 0.5) * 50,
    spin: (seeded(i, 3) - 0.5) * 300,
    dx: Math.cos(angle) * 1100,
    dy: Math.sin(angle) * 900,
    // Staggered exits during chapter 2: item 0 leaves first.
    exit: [0.22 + i * 0.012, 0.29 + i * 0.012],
  };
});

/** One caption. `from` is the progress where it starts showing. */
export interface StoryChapter {
  from: number;
  kicker: string;
  title: string;
  body: string;
}

/** Captions that change as the story plays. Every claim is backed by content/facts.md. */
export const chapters: StoryChapter[] = [
  {
    from: 0,
    kicker: "The problem",
    title: "A signed contract. Somewhere in this pile.",
    body: "Payments and promises get lost in e-blasts and spreadsheets.",
  },
  {
    from: 0.2,
    kicker: "Upload it",
    title: "Upload it to Tu-Do, and it stops getting lost.",
    body: "Every contract gets its own page, with the partner, event and amount in one place.",
  },
  {
    from: 0.4,
    kicker: "Check it",
    title: "We pull out the dates and amounts.",
    body: "So you don't have to type them. You just check them.",
  },
  {
    from: 0.7,
    kicker: "Your tasks",
    title: "Every payment shows up on your calendar.",
    body: "So nothing slips through the cracks. Tick one off and the contract updates too.",
  },
  {
    from: 0.9,
    kicker: "Done",
    title: "Everything due this week, on one page.",
    body: "New to the team? Start here.",
  },
];
