# Hero story plan: the contract on the desk

Status: draft for approval. No component code until this is approved.

Read with: `CLAUDE.md` (brand, tone, copy rules) and `content/facts.md` (what we can claim).

> Note: `/reference` was not in the repo when this was written, so the shape below is a best guess at
> `story.js` (camera keyframes, elements with progress windows, chapters). Once `/reference` is added,
> rename fields to match it; the timings and content should carry over unchanged.

## The idea in one breath

A signed sponsorship contract is buried on a messy desk. You scroll, it slides free and lies flat,
a highlighter runs down the page, and every amount and date lifts off the paper and folds into a
task card. The cards land in a tidy week on the laptop screen, and the desk is clear.

It shows the main flow (contract in, tasks out) without saying or implying AI: the highlighter is
the visitor's scroll, and the captions talk about what happens, not how.

## Technique

- One pinned section, about 400vh tall, so the story plays over roughly four screens of scrolling.
- One value, `progress` (0 to 1), from Framer Motion `useScroll` on that section.
- Every animated property is `useTransform(progress, [start, end], [from, to])`. No timers, no
  separate scroll listeners.
- The scene is a CSS 3D stage: a `perspective` wrapper, one "camera" element that moves and tilts,
  and flat HTML elements placed on the desk plane with `translate3d` and `rotateX/Y/Z`.
- All story data (keyframes, windows, captions) lives in one file, e.g. `src/data/story.ts`.
- No 3D models, no WebGL, no images except the Tu-Du logo. Paper, envelopes, laptop and mug are
  divs with CSS.

## Scene (what is on the desk at progress 0)

| id | What it is | Built with |
|---|---|---|
| `desk` | White desk surface with a faint shadow, fills the stage | div, `#FFFFFF` with a soft gray edge |
| `stack` | Messy pile of 6 to 8 papers, slightly rotated | stacked divs, small random rotations |
| `contract` | The signed contract, near the bottom of the pile, one corner sticking out | div styled as a page, sample text |
| `eblasts` | 5 envelope cards labelled "Reminder", "Fwd: Fwd: deposit?", "E-blast" | divs with a CSS flap |
| `laptop` | Open laptop; screen shows a busy spreadsheet | divs; spreadsheet is a CSS grid |
| `mug` | Coffee mug, for scale and warmth | two divs (body and handle) |
| `highlighter` | Cyan highlighter pen, off-page at first | div with a `#0084BD` tip |
| `terms` | 4 highlightable lines on the contract (see below) | spans inside `contract` |
| `cards` | 4 task cards, hidden until they fold out of the terms | divs |
| `week` | Week strip on the laptop screen (Mon to Fri), hidden at first | CSS grid |

### Sample contract text

Clearly a demo. No real partner names, per the copy rules.

- Title: "Sponsorship Agreement (sample)"
- Partner: `[PLACEHOLDER] Partner`
- Event: "Business Gala (sample)"
- Highlightable terms (`terms`):
  1. `term-amount`: "Total: $5,000"
  2. `term-deposit`: "Deposit: $2,500 due Mon"
  3. `term-balance`: "Balance: $2,500 due Thu"
  4. `term-renewal`: "Renewal review: Fri"
- Matching task cards (`cards`):
  1. `card-amount`: "Gala sponsorship: $5,000" (header card, no checkbox)
  2. `card-deposit`: "Collect deposit: $2,500" on Mon
  3. `card-balance`: "Collect balance: $2,500" on Thu
  4. `card-renewal`: "Review renewal" on Fri

Amounts and days are example values inside a sample document, not claims.

## Story data

```js
// Shape mirrors the reference story.js (best guess until /reference is added).
// All windows are [start, end] on the single scroll progress value (0 to 1).

export const camera = [
  // at: progress; rotateX: tilt of the desk toward the viewer (deg);
  // y / z: camera offset (px); scale: zoom
  { at: 0.00, rotateX: 55, rotateZ: -8, y: 0,    z: 0,   scale: 0.9 },  // wide, messy desk
  { at: 0.20, rotateX: 50, rotateZ: -4, y: 40,   z: 60,  scale: 1.0 },  // lean in toward the pile
  { at: 0.40, rotateX: 25, rotateZ: 0,  y: 120,  z: 180, scale: 1.25 }, // over the contract, nearly top-down
  { at: 0.70, rotateX: 25, rotateZ: 0,  y: 60,   z: 140, scale: 1.15 }, // pull back a bit to see cards rise
  { at: 0.90, rotateX: 40, rotateZ: 6,  y: -80,  z: 80,  scale: 1.05 }, // swing toward the laptop
  { at: 1.00, rotateX: 45, rotateZ: 4,  y: -60,  z: 40,  scale: 1.0 },  // settle on the calm desk
];

export const elements = [
  // Chapter 1: the mess
  { id: "eblasts",     window: [0.02, 0.18], from: { y: -300, opacity: 0, rotateZ: "random(-25, 25)" },
                                              to:   { y: 0,    opacity: 1 },            stagger: 0.025 },
  { id: "spreadsheet", window: [0.05, 0.18], from: { glow: 0 }, to: { glow: 1 } },     // screen brightens, cells flicker

  // Chapter 2: the contract slides free
  { id: "contract",    window: [0.20, 0.32], from: { x: 0,   y: 0,   rotateZ: 12, z: 0 },
                                              to:   { x: -40, y: 60,  rotateZ: 0,  z: 20 } },
  { id: "stack",       window: [0.22, 0.38], from: { x: 0,   opacity: 1 }, to: { x: 520, opacity: 0 } },
  { id: "eblasts",     window: [0.24, 0.38], from: { x: 0,   opacity: 1 }, to: { x: -560, opacity: 0 }, stagger: 0.015 },
  { id: "spreadsheet", window: [0.30, 0.40], from: { opacity: 1 }, to: { opacity: 0 } }, // laptop screen goes blank white

  // Chapter 3: highlight and lift
  { id: "highlighter", window: [0.40, 0.66], from: { x: 260, y: -40, rotateZ: 30 },
                                              to:   { x: 260, y: 360, rotateZ: 30 } },  // moves down the page
  { id: "term-amount",  window: [0.42, 0.47], from: { highlight: 0 }, to: { highlight: 1 } },
  { id: "term-deposit", window: [0.48, 0.53], from: { highlight: 0 }, to: { highlight: 1 } },
  { id: "term-balance", window: [0.54, 0.59], from: { highlight: 0 }, to: { highlight: 1 } },
  { id: "term-renewal", window: [0.60, 0.65], from: { highlight: 0 }, to: { highlight: 1 } },
  // Each card starts as a flat copy of its term and folds up off the page (rotateX 0 -> -70 -> 0)
  { id: "card-amount",  window: [0.46, 0.56], from: { z: 0, rotateX: 0, scale: 0.6, opacity: 0 },
                                               to:   { z: 90, rotateX: 0, scale: 1, opacity: 1 }, via: { rotateX: -70 } },
  { id: "card-deposit", window: [0.52, 0.62], from: { z: 0, rotateX: 0, scale: 0.6, opacity: 0 },
                                               to:   { z: 90, rotateX: 0, scale: 1, opacity: 1 }, via: { rotateX: -70 } },
  { id: "card-balance", window: [0.58, 0.68], from: { z: 0, rotateX: 0, scale: 0.6, opacity: 0 },
                                               to:   { z: 90, rotateX: 0, scale: 1, opacity: 1 }, via: { rotateX: -70 } },
  { id: "card-renewal", window: [0.64, 0.72], from: { z: 0, rotateX: 0, scale: 0.6, opacity: 0 },
                                               to:   { z: 90, rotateX: 0, scale: 1, opacity: 1 }, via: { rotateX: -70 } },
  { id: "highlighter", window: [0.66, 0.72], from: { opacity: 1 }, to: { opacity: 0, x: 420 } },

  // Chapter 4: cards land on the week
  { id: "week",         window: [0.70, 0.76], from: { opacity: 0 }, to: { opacity: 1 } },
  { id: "card-amount",  window: [0.72, 0.84], from: { at: "contract" }, to: { at: "week-header" } },
  { id: "card-deposit", window: [0.74, 0.86], from: { at: "contract" }, to: { at: "week-mon" } },
  { id: "card-balance", window: [0.76, 0.88], from: { at: "contract" }, to: { at: "week-thu" } },
  { id: "card-renewal", window: [0.78, 0.90], from: { at: "contract" }, to: { at: "week-fri" } },
  { id: "contract",     window: [0.80, 0.92], from: { opacity: 1, scale: 1 }, to: { opacity: 0.35, scale: 0.85 } }, // fades back, job done

  // Chapter 5: calm desk
  { id: "check-deposit", window: [0.92, 0.97], from: { draw: 0 }, to: { draw: 1 } },  // one cyan check draws itself on Mon
  { id: "logo",          window: [0.94, 1.00], from: { opacity: 0, y: 12 }, to: { opacity: 1, y: 0 } },
  { id: "cta",           window: [0.95, 1.00], from: { opacity: 0, y: 12 }, to: { opacity: 1, y: 0 } },
];

export const chapters = [
  { id: "mess",      window: [0.00, 0.20],
    caption: "A signed contract. Somewhere in this pile." },
  { id: "find",      window: [0.20, 0.40],
    caption: "Upload it to Tu-Du, and it stops getting lost." },
  { id: "highlight", window: [0.40, 0.70],
    caption: "We pull out the dates and amounts, so you don't have to type them." },
  { id: "tasks",     window: [0.70, 0.90],
    caption: "Every payment shows up on your calendar, so nothing slips through the cracks." },
  { id: "calm",      window: [0.90, 1.00],
    caption: "New to the team? Everything that's due this week is on one page.",
    cta: { label: "Start now", href: "/signup" } },
];
```

Every caption is backed by `content/facts.md` (upload, auto-filled fields to check, payments
becoming tasks, calendar). None say AI, secure, or name a customer.

## Interactions (the "play with it" bits)

1. **Drag the highlighter.** Once Chapter 3 starts, the visitor can grab the highlighter and pull
   it down the page themselves. Dragging scrubs the same `progress` window (0.40 to 0.70), so
   scroll and drag never fight. Letting go hands control back to scroll.
2. **Click a highlighted term.** Clicking `term-deposit` (or any term) briefly flashes its matching
   card and the day it will land on, with a one-line tooltip: "This becomes a task on Monday."

Both are optional extras: the story works fully with scroll alone.

## Colors, type and feel

- Background and desk: white `#FFFFFF`. No peach anywhere.
- Paper: white with a light gray border and soft shadow. Ink: app navy `#1D3A5E`.
- Highlighter, highlights and the final check: cyan-blue `#0084BD` (highlight at about 25% opacity).
- Task cards: white with a navy `#262B68` left edge; CTA button navy `#262B68`.
- Captions: Public Sans, large and short, one at a time, bottom-left on desktop and bottom on phones.
- Motion: smooth and calm, nothing bouncy. The mess in Chapter 1 can wobble a little; everything
  after the contract is found moves in straight, tidy lines.

## Phones and accessibility

- Phones: fewer clutter pieces (3 envelopes, 4 papers), camera kept closer to top-down so the
  contract text stays readable, captions under the scene instead of over it.
- `prefers-reduced-motion`: skip the pinned scroll. Show three still frames (mess, highlighted
  contract, tidy week) stacked with their captions, and the CTA.
- The contract text and captions are real text (not images), so screen readers can read the story
  in order. Decorative clutter gets `aria-hidden`.
- Keyboard: the highlighter drag also works with arrow keys when focused; terms are buttons.

## Risks and how this plan handles them

| Risk | Handling |
|---|---|
| Highlighter looks like "AI reading the contract" (breaks a copy rule) | The visitor's scroll or drag moves it; captions say "we pull out", never "AI" or "automatically reads" |
| Small contract text unreadable on a tilted page | Camera goes nearly top-down (rotateX 25) and zooms to 1.25 during Chapter 3; only 4 short lines matter |
| Too many 3D layers hurt performance | Under 30 animated elements; only `transform` and `opacity` animate; clutter is removed from the DOM after Chapter 2 |
| Needs Framer Motion | Not installed yet. Adding it is a new dependency, so ask the team before building (see CLAUDE.md) |

## Open questions before building

1. Add `/reference` so field names can be matched to the reference `story.js`?
2. Approve adding `framer-motion` as a dependency?
3. Keep the CTA as "Start now" (current landing button) or change it?
