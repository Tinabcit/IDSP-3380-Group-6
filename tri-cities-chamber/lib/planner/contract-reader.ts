import { shiftISODate } from "./dates";
import { isValidISODate } from "./events";
import type { ProposedTask } from "./proposed-tasks";
import type { ChamberEvent, ISODate, Sponsor } from "./types";

/*
 * The contract reader. It works on the plain text of an uploaded contract
 * (components/contracts/contract-file-text.ts pulls the text out of a PDF or
 * Word file in the browser) and uses simple pattern rules, no AI, to find the
 * partner, event, amounts, dates, payments and other things to do.
 * It works best on typed contracts with clear wording. Scanned PDFs have no
 * text, so nothing is found and the form falls back to file-name guesses.
 */

/** One payment found in the contract. */
export interface ReaderPayment {
  label: string;
  /** YYYY-MM-DD, or null when the contract gives no date. */
  dueDate: string | null;
  amount: number;
}

/** Something else the contract asks for (e.g. "send logo files"). */
export interface ReaderTask {
  title: string;
  description: string;
  dueDate: string | null;
}

/** Comp tickets (or golf entries) the partner gets for one event. */
export interface ReaderTicket {
  event: string;
  /** How many in all, including VIP ones. */
  count: number;
  /** How many of `count` are VIP. */
  vip: number;
  unit: "tickets" | "entries";
  /** YYYY-MM-DD to send them by, when the contract gives a month. */
  dueDate: string | null;
  /** For events that repeat ("4x/year"): `count` is per event, this many times a year. */
  timesPerYear?: number;
}

/** Everything found in the contract. Dates are YYYY-MM-DD strings or null. */
export interface ReaderResult {
  title: string;
  partnerName: string | null;
  eventName: string | null;
  totalAmount: number | null;
  signedDate: string | null;
  expirationDate: string | null;
  renewalDate: string | null;
  payments: ReaderPayment[];
  /** How many comp tickets go to each event (one row per event). */
  compTickets: ReaderTicket[];
  /** True when the contract mentions complimentary tickets but none could be counted. */
  ticketsNeedCheck: boolean;
  tasks: ReaderTask[];
}

/** Values ready to drop into the New contract form. */
export interface ContractGuess {
  title: string;
  /** Set when the partner matches one already in the app. */
  sponsorId?: string;
  /** Set when the partner is not in the app yet. */
  newPartnerName?: string;
  eventId?: string;
  amount?: number;
  signedDate?: ISODate;
  expirationDate?: ISODate;
  renewalDate?: ISODate;
  payments: { label: string; dueDate: ISODate; amount: number }[];
  /** How many comp tickets go to each event. */
  compTickets: ReaderTicket[];
  /** True when the contract mentions complimentary tickets but none could be counted. */
  ticketsNeedCheck: boolean;
  /** Other obligations, shown in the Review tasks dialog. */
  tasks: ProposedTask[];
}

/* ---------- Finding amounts and dates ---------- */

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
/** "jan", "january", "sept" and so on, for the date patterns. */
const MONTH_PATTERN = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";

/** Turns a year, month (1-12) and day into YYYY-MM-DD, or null if that day does not exist. */
function toISO(year: number, month: number, day: number): ISODate | null {
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isValidISODate(iso) ? iso : null;
}

/** The month number (1-12) for a month name or short name like "Sept". */
function monthNumber(name: string): number {
  const lower = name.toLowerCase().replace(".", "");
  return MONTHS.findIndex((m) => m.startsWith(lower.slice(0, 3))) + 1;
}

/**
 * Every date written in the text, in order, as YYYY-MM-DD. Understands
 * "March 15, 2026", "15 March 2026", "2026-03-15" and "03/15/2026"
 * (read as month/day unless the first number is over 12).
 */
export function findDates(text: string): ISODate[] {
  return findDatesAt(text).map((f) => f.iso);
}

/** Like findDates, but also gives where in the text each date starts. */
function findDatesAt(text: string): { at: number; iso: ISODate }[] {
  const found: { at: number; iso: ISODate }[] = [];
  const add = (at: number, iso: ISODate | null) => iso && found.push({ at, iso });

  for (const m of text.matchAll(new RegExp(`\\b${MONTH_PATTERN}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"))) {
    add(m.index, toISO(Number(m[3]), monthNumber(m[1]), Number(m[2])));
  }
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH_PATTERN},?\\s+(\\d{4})\\b`, "gi"))) {
    add(m.index, toISO(Number(m[3]), monthNumber(m[2]), Number(m[1])));
  }
  for (const m of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    add(m.index, toISO(Number(m[1]), Number(m[2]), Number(m[3])));
  }
  for (const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    add(m.index, a > 12 ? toISO(Number(m[3]), b, a) : toISO(Number(m[3]), a, b));
  }
  return found.sort((x, y) => x.at - y.at);
}

/** Every dollar amount in the text, in order: "$5,000", "$2,500.00", "CAD 1,000", "5,000 dollars". */
export function findAmounts(text: string): number[] {
  const found: { at: number; value: number }[] = [];
  const pattern = /(?:\$|\b(?:CAD|USD)\s?)\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?|\b(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?\s?(?:dollars|CAD)\b/gi;
  for (const m of text.matchAll(pattern)) {
    const whole = m[1] ?? m[3];
    const cents = m[2] ?? m[4];
    const value = Number(whole.replace(/,/g, "")) + (cents ? Number(`0.${cents}`) : 0);
    if (value > 0) found.push({ at: m.index, value });
  }
  return found.map((f) => f.value);
}

/**
 * Fixes text pulled out of PDFs. Google Docs exports often lose the "ti" and
 * "tt" letter pairs (they come out as a blank character), so "tickets" reads
 * as "?ckets"; this puts them back ("tt" before "er", "end", "ach" or "le",
 * as in "letters" and "attend"; "ti" everywhere else). Ligature characters
 * such as "fi" and "fl" are spelled out.
 */
export function cleanText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\u0000(?=er|end|ach|le\b)/g, "tt")
    .replace(/\u0000/g, "ti");
}

/** Splits text into sentences (and separate lines), trimmed, with empty ones dropped. */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(/\n+|(?<=[.;!?])\s+(?=[A-Z(\u2022\-\d])/)
    .map((s) => s.replace(BULLET, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** A bullet at the start of a line: dots, circles, dashes or stars. */
const BULLET = /^\s*[\u2022\u25CF\u25CB\u25E6\u25AA\-*]\s*/;

/* ---------- Finding the parts of a contract ---------- */

/** Words that mean a sentence is about money the partner owes. */
const PAYMENT_WORDS = /\b(deposit|balance|instal(?:l)?ment|payment|payable|due|remaining|remainder)\b/i;
/** Words that mean a sentence states the total value. */
const TOTAL_WORDS = /\b(total|sponsorship (?:fee|amount|value)|sum of|aggregate|in the amount of)\b/i;
/** Words right before what the partner actually pays (beats a "valuation" of the benefits). */
const INVESTMENT_WORDS = /\b(investment|fee|price|cost|you (?:pay|invest))\b/gi;
/** The same words with the amount straight after ("Investment = $20,000"): trusted first. */
const INVESTMENT_EXACT = /\b(?:investment|fee|price|cost)\s*(?:=|:|is|of)\s*(?=\$|CAD|USD|\d)/gi;

/** Gives a payment a plain label from the words in its sentence. */
function paymentLabel(sentence: string, index: number): string {
  if (/\bdeposit\b/i.test(sentence)) return "Deposit";
  if (/\b(balance|remaining|remainder|final)\b/i.test(sentence)) return "Balance";
  if (/\binstal(?:l)?ment\b/i.test(sentence)) return `Instalment ${index + 1}`;
  return `Payment ${index + 1}`;
}

/**
 * Other obligations the events team should track. Each rule has the words to
 * look for and the task title to suggest. The first sentence that matches
 * gives the task its description and due date.
 */
const TASK_RULES: { words: RegExp; title: string }[] = [
  { words: /\b(logo|artwork|brand assets)\b/i, title: "Get logo files from the partner" },
  { words: /\b(signage|banners?|signs|backdrop|printed)\b/i, title: "Put the partner on signage and printed materials" },
  { words: /\b(table|booth|exhibit)\b/i, title: "Reserve the partner's table or booth" },
  { words: /\b(social media|newsletter|e-?blast|website|recogni[sz]|acknowledg|mention)/i, title: "Recognize the partner online and in newsletters" },
  { words: /\b(media announcement|press release|news release)\b/i, title: "Announce the partnership in the media" },
  { words: /\bemail to (?:chamber )?members\b|\bexclusive \w+ email\b/i, title: "Send the partner's email to members" },
  { words: /\bbanner ad\b/i, title: "Run the partner's homepage banner ad" },
  { words: /\badvertisement in\b/i, title: "Place the partner's ad in the newsletter" },
  { words: /\bmember directory\b/i, title: "Add the partner to the member directory" },
  { words: /\binvoice/i, title: "Send the partner an invoice" },
  { words: /\b(insurance|certificate of)\b/i, title: "Get proof of insurance" },
  { words: /\b(post-event report|event report|recap|results report)\b/i, title: "Send the partner a post-event report" },
  { words: /\b(speak|speaking|remarks|address the|podium)\b/i, title: "Plan the partner's speaking spot" },
];

/** Finds the first date in a sentence, or null. */
function dateIn(sentence: string): string | null {
  return findDates(sentence)[0] ?? null;
}

/** Shortens a sentence for a task description. */
function clip(sentence: string, max = 180): string {
  return sentence.length > max ? `${sentence.slice(0, max - 1).trimEnd()}...` : sentence;
}

/**
 * The date that goes with `words`: the first date written within a short
 * distance after those words (so "expires on X and renews by Y" gives Y for
 * "renew", and a date on the next line still counts). Null if none.
 */
function dateAfter(flat: string, words: RegExp, window = 120): string | null {
  const re = new RegExp(words.source, words.flags.includes("g") ? words.flags : `${words.flags}g`);
  for (const m of flat.matchAll(re)) {
    const d = findDates(flat.slice(m.index, m.index + m[0].length + window))[0];
    if (d) return d;
  }
  return null;
}

/** The first dollar amount written shortly after `words`, or null. */
function amountAfter(flat: string, words: RegExp, window = 60): number | null {
  for (const m of flat.matchAll(words)) {
    const a = findAmounts(flat.slice(m.index + m[0].length, m.index + m[0].length + window))[0];
    if (a) return a;
  }
  return null;
}

/** The same day one year later (Feb 29 becomes Feb 28). */
function oneYearLater(date: string): ISODate | null {
  const [y, m, d] = date.split("-").map(Number);
  return toISO(y + 1, m, d) ?? toISO(y + 1, m, d - 1);
}

/** "TASTE OF THE TRI-CITIES" becomes "Taste of the Tri-Cities". Mixed-case text is left alone. */
function tidyCase(text: string): string {
  if (text !== text.toUpperCase()) return text;
  const small = new Set(["of", "the", "and", "a", "an", "for", "to", "in", "on", "at"]);
  return text
    .toLowerCase()
    .replace(/[a-z][a-z']*/g, (w, at: number) => (at > 0 && small.has(w) ? w : w[0].toUpperCase() + w.slice(1)));
}

/* ---------- Comp tickets ---------- */

const COUNT_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  "a pair of": 2, "a couple of": 2,
};
/** A count written as a number or a word, with an optional "(4)" after it: "four (4)", "8", "a pair of". */
const COUNT = "(\\d{1,3}|a pair of|a couple of|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\\s*\\(\\d{1,3}\\))?";
/** Words that can sit between the count and "tickets": "2 VIP complimentary tickets". */
const TICKET_WORDS = "((?:(?:VIP|complimentary|comp|free|preferred|reserved|event|golf)\\s+)*)";
/** What the partner gets: tickets, passes, seats or (golf) entries. */
const TICKET_NOUN = "(tickets?|passes|seats|entries|entry|admissions?)";

/** "4", "four" or "a pair of" as a number. */
function countOf(word: string): number {
  return COUNT_WORDS[word.toLowerCase()] ?? Number(word);
}

/** The first day of the next `month` (1-12) on or after `base`, or null without a base date. */
function nextMonthStart(month: number, base: string | null): ISODate | null {
  if (!base) return null;
  const [y, m, d] = base.split("-").map(Number);
  const year = month > m || (month === m && d === 1) ? y : y + 1;
  return toISO(year, month, 1);
}

/**
 * The name of the numbered section a line starts, like "5. Holiday Luncheon
 * Your Pillar Partnership includes..." (gives "Holiday Luncheon") or
 * "7. DIAMOND" followed by more capital-letter lines. "Sponsor of" is dropped
 * so "Diamond Sponsor of Taste of the Tri-Cities Festival" gives the event.
 */
function sectionAt(lines: string[], i: number): string | null {
  const m = lines[i].match(/^\s*\d{1,2}\.\s+(.+)$/);
  if (!m) return null;
  let name = m[1].split(/\s+Your\b/)[0].trim();
  for (let j = i + 1; j < lines.length && /^[A-Z0-9&' -]{2,40}$/.test(lines[j].trim()); j++) {
    name += ` ${lines[j].trim()}`;
  }
  name = name.replace(/^.*\bsponsor(?:ship)? of\s+/i, "");
  return tidyCase(name.slice(0, 60).trim());
}

/** Tidies an event name: no "the"/"each" in front, no trailing marks, no "in April" at the end. */
function cleanEventName(name: string): string {
  return name
    .replace(/^(?:the|each|every|all|our)\s+/i, "")
    .replace(new RegExp(`\\s+(?:in|on)\\s+${MONTH_PATTERN}.*$`, "i"), "")
    .replace(/[\s*:.,;]+$/, "")
    .trim();
}

/**
 * The event a ticket phrase is for: the words after "to", "for" or "at"
 * ("...tickets to the Spring Gala"), or a name and colon before it
 * ("Spring Gala: 2 tickets"). Null when neither is there.
 */
function eventAround(before: string, after: string): string | null {
  // Try each "to/for/at ..." in turn, skipping ones about people ("for the Sponsor").
  const nexts = after.matchAll(
    /(?:^|\s)(?:to|for|at)\s+(.+?)(?=\s*[.;,($]|\s+(?:and|with|includes?|including|which|valued|to|for|at)\b|$)/gi
  );
  for (const next of nexts) {
    const name = cleanEventName(next[1]);
    if (name && !/^(?:sponsor|partner|company|you|your\b|them|their|its|guests?|representatives?|staff|employees)/i.test(name)) {
      return name;
    }
  }
  const prev = before.match(/([A-Z][\w&'\u2019 .-]{2,60}?)\s*:\s*$/);
  return prev ? cleanEventName(prev[1]) : null;
}

/** One way of writing comp tickets, and how to turn a match into a count. */
interface TicketPattern {
  re: RegExp;
  read: (m: RegExpMatchArray) => { count: number; vip: boolean; unit: ReaderTicket["unit"] };
}

/** The ways of writing comp tickets in a sentence. Earlier patterns win where two overlap. */
const TICKET_PATTERNS: TicketPattern[] = [
  {
    // "One table of eight", "two tables for 10": seats = tables x people.
    re: new RegExp(`\\b${COUNT}\\s+(?:(?:VIP|complimentary|comp|reserved)\\s+)*tables?\\s+(?:of|for)\\s+${COUNT}(?:\\s+(?:seats|people|guests))?`, "gi"),
    read: (m) => ({ count: countOf(m[1]) * countOf(m[2]), vip: /VIP/i.test(m[0]), unit: "tickets" }),
  },
  {
    // "One complimentary golf foursome": 4 golf entries each.
    re: new RegExp(`\\b${COUNT}\\s+(?:(?:complimentary|comp|golf)\\s+)*foursomes?\\b`, "gi"),
    read: (m) => ({ count: countOf(m[1]) * 4, vip: false, unit: "entries" }),
  },
  {
    // "complimentary admission for two (2) guests"
    re: new RegExp(`\\badmission\\s+for\\s+${COUNT}\\s+(?:guests|people|persons|attendees)\\b`, "gi"),
    read: (m) => ({ count: countOf(m[1]), vip: false, unit: "tickets" }),
  },
  {
    // "four (4) complimentary tickets", "8 entries", "2 VIP passes"
    re: new RegExp(`\\b${COUNT}\\s+${TICKET_WORDS}${TICKET_NOUN}\\b`, "gi"),
    read: (m) => ({ count: countOf(m[1]), vip: /VIP/i.test(m[2]), unit: /^entr/i.test(m[3]) ? "entries" : "tickets" }),
  },
];

/** A line that carries on the sentence before it starts with a lowercase letter (not a bullet, heading, price or number). */
const CARRIES_ON = /^\s*[a-z]/;

/**
 * Finds the complimentary tickets the partner gets and how many go to each
 * event. Reads:
 * - lists: a line with tickets and a count ("Two complimentary tickets ... to
 *   the following events:" or "Complimentary tickets (2 each) to:") followed by
 *   items like "April: Business Excellence Awards gala, 400 ppl" (due on the
 *   1st of that month, the first one on or after `base`), "- Spring Gala", or
 *   "Morning Schmooze, 4x/year" (kept as timesPerYear);
 * - sentences anywhere: "four (4) complimentary tickets to the Spring Gala",
 *   "Spring Gala: 2 comp tickets", "a pair of tickets to each Morning
 *   Schmooze", "admission for two (2) guests", "a table of eight", "a golf
 *   foursome". The event is the words after to/for/at, a name before a colon,
 *   or else the numbered section the line is in, or the contract's event.
 * Tickets for the same event are added up.
 */
export function findCompTickets(text: string, base: string | null, contractEvent: string | null = null): ReaderTicket[] {
  const lines = text.replace(/\r/g, "").split("\n");
  const tickets: ReaderTicket[] = [];
  const used = new Set<number>();
  const monthItem = new RegExp(`^${MONTH_PATTERN}\\s*:\\s*(.+)$`, "i");
  const SUB_BULLET = /^\s*[\u25CB\u25E6\u25AA\-*]\s+/;
  const countInHeader = new RegExp(`\\b${COUNT}\\s+${TICKET_WORDS}${TICKET_NOUN}\\b`, "i");
  const eachInHeader = new RegExp(`${TICKET_NOUN}[^:]*?\\(?\\s*(\\d{1,3})\\s+each\\b`, "i");

  /** Adds tickets for one event, adding up with any already found for it. */
  const add = (
    count: number,
    vip: boolean,
    unit: ReaderTicket["unit"],
    event: string,
    dueDate: string | null,
    times?: number
  ) => {
    const same = tickets.find(
      (t) => t.unit === unit && t.timesPerYear === times && t.event.toLowerCase() === event.toLowerCase()
    );
    if (same) {
      same.count += count;
      same.vip += vip ? count : 0;
      same.dueDate ??= dueDate;
    } else {
      tickets.push({ event, count, vip: vip ? count : 0, unit, dueDate, ...(times ? { timesPerYear: times } : {}) });
    }
  };

  // 1. Lists: a ticket line ending in ":" (or followed by one that does), then items.
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(BULLET, "").trim();
    const counted = line.match(countInHeader);
    const each = line.match(eachInHeader);
    if (!counted && !each) continue;
    const opens = /:\s*$/.test(line) || /:\s*$/.test(lines[i + 1] ?? "");
    if (!opens) continue;

    const count = counted ? countOf(counted[1]) : Number(each![2]);
    const vip = counted ? /VIP/i.test(counted[2]) : /VIP/i.test(line);
    const unit: ReaderTicket["unit"] = /\bentr/i.test(counted?.[3] ?? each?.[1] ?? "") ? "entries" : "tickets";
    const first = /:\s*$/.test(line) ? i + 1 : i + 2;
    let j = first;
    for (; j < lines.length; j++) {
      const raw = lines[j];
      const item = raw.replace(BULLET, "").trim();
      const month = item.match(monthItem);
      if (!month && !SUB_BULLET.test(raw)) break;
      // "Morning Schmooze, 4x/year, 50 people ea.**": the name is the part before the first comma.
      const parts = (month ? month[2] : item).split(",").map((x) => x.trim());
      const event = cleanEventName(parts[0]);
      const times = parts.slice(1).join(" ").match(/(\d+)\s*(?:x|times)\s*(?:\/|a|per)\s*year/i);
      if (event) {
        add(count, vip, unit, event, month ? nextMonthStart(monthNumber(month[1]), base) : null, times ? Number(times[1]) : undefined);
      }
    }
    if (j > first) {
      for (let k = i; k < j; k++) used.add(k);
      i = j - 1;
    }
  }

  // 2. Sentences anywhere else. Join lines that carry on a sentence, keeping track of the section.
  let section: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    section = sectionAt(lines, i) ?? section;
    if (used.has(i)) continue;
    let joined = lines[i].replace(BULLET, "").trim();
    while (i + 1 < lines.length && !used.has(i + 1) && !/[.;:!?]\s*$/.test(joined) && CARRIES_ON.test(lines[i + 1])) {
      i++;
      joined += ` ${lines[i].trim()}`;
    }
    for (const sentence of joined.split(/(?<=[.;!?])\s+/)) {
      const taken: [number, number][] = [];
      for (const pattern of TICKET_PATTERNS) {
        for (const m of sentence.matchAll(pattern.re)) {
          const start = m.index;
          const end = start + m[0].length;
          if (taken.some(([a, b]) => start < b && end > a)) continue;
          taken.push([start, end]);
          const { count, vip, unit } = pattern.read(m);
          let event = eventAround(sentence.slice(0, start), sentence.slice(end));
          // "3 VIP Tickets to event launch party": name it after the section it is in.
          if (event && /^event\s+/i.test(event)) event = `${section ?? "Event"} ${event.replace(/^event\s+/i, "")}`;
          add(count, vip, unit, event ?? section ?? contractEvent ?? "the event", dateIn(sentence));
        }
      }
    }
  }
  return tickets;
}

/** Simplifies an event name for matching: "The Annual Golf Classic & Dinner" gives "golfclassicdinner". */
function eventKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/['\u2019]s\b/g, "")
    .replace(/\b(the|annual|chamber|and|of)\b|&/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Uses the app's own event name and date when a ticket's event matches one
 * (one name contains the other, ignoring "the", "annual" and so on).
 */
function matchAppEvents(tickets: ReaderTicket[], events: ChamberEvent[]): ReaderTicket[] {
  return tickets.map((t) => {
    const key = eventKey(t.event);
    if (key.length < 5) return t;
    const match = events.find((e) => {
      const k = eventKey(e.name);
      return k.length >= 5 && (k.includes(key) || key.includes(k));
    });
    return match ? { ...t, event: match.name, dueDate: t.dueDate ?? match.startDate } : t;
  });
}

/** Comp tickets mentioned without a count we could read ("complimentary tickets to all events"). */
const UNCOUNTED_TICKETS = /\b(?:complimentary|comp)\b.{0,40}?\b(?:tickets?|passes|admission|seats|entries)\b|\b(?:tickets?|passes)\b.{0,20}?\bcomplimentary\b/i;

/** "4 tickets" or "1 entry": the count with the right word. */
function ticketWord(count: number, unit: ReaderTicket["unit"]): string {
  if (unit === "entries") return `${count} ${count === 1 ? "entry" : "entries"}`;
  return `${count} ${count === 1 ? "ticket" : "tickets"}`;
}

/** " each time (4 times a year)" for events that repeat, otherwise "". */
function repeatText(t: ReaderTicket): string {
  return t.timesPerYear && t.timesPerYear > 1 ? ` each time (${t.timesPerYear} times a year)` : "";
}

/** "4 tickets (4 VIP)" or "2 tickets each time (4 times a year)" for one event. */
export function ticketCountText(t: ReaderTicket): string {
  return `${ticketWord(t.count, t.unit)}${t.vip > 0 ? ` (${t.vip} VIP)` : ""}${repeatText(t)}`;
}

/** One "send tickets" task per event, saying who gets how many. */
function compTicketTasks(tickets: ReaderTicket[], partnerName: string | null): ReaderTask[] {
  return tickets.map((t) => {
    const allVip = t.vip === t.count;
    const what = t.unit === "entries" ? (t.count === 1 ? "entry" : "entries") : t.count === 1 ? "ticket" : "tickets";
    const title = allVip
      ? `Send ${t.count} VIP comp ${what}${repeatText(t)}: ${t.event}`
      : `Send ${t.count} comp ${what}${t.vip > 0 ? ` (${t.vip} VIP)` : ""}${repeatText(t)}: ${t.event}`;
    return {
      title,
      description: `${partnerName || "The partner"} gets ${t.count} complimentary ${what}${t.vip > 0 ? ` (${t.vip} VIP)` : ""}${repeatText(t)} for ${t.event}.`,
      dueDate: t.dueDate,
    };
  });
}

/**
 * A plain summary of the comp tickets, one line per event plus a total, for
 * the contract's notes. Empty when there are none.
 */
export function compTicketSummary(tickets: ReaderTicket[]): string {
  if (tickets.length === 0) return "";
  const lines = tickets.map((t) => `- ${t.event}: ${ticketCountText(t)}`);
  return ["Comp tickets from the contract:", ...lines, `Total: ${compTicketTotal(tickets)}`].join("\n");
}

/** The total across all events, like "23 tickets and 8 entries". */
export function compTicketTotal(tickets: ReaderTicket[]): string {
  // Events that repeat count once per time they happen.
  const total = (unit: ReaderTicket["unit"]) =>
    tickets.filter((t) => t.unit === unit).reduce((n, t) => n + t.count * (t.timesPerYear ?? 1), 0);
  const text = [total("tickets") && ticketWord(total("tickets"), "tickets"), total("entries") && ticketWord(total("entries"), "entries")]
    .filter(Boolean)
    .join(" and ");
  return tickets.some((t) => t.timesPerYear) ? `${text} a year` : text;
}
/** A known name (partner or event) that appears in the text, longest name first so "Gala Night" beats "Gala". */
function knownNameIn(text: string, names: string[]): string | null {
  const lower = text.toLowerCase();
  const sorted = [...names].sort((a, b) => b.length - a.length);
  return sorted.find((n) => n.trim() && lower.includes(n.trim().toLowerCase())) ?? null;
}

/** A partner name written in the contract: "X Partner Benefits", "Sponsor: X", or "between ... and X (the "Sponsor")". */
function writtenPartner(text: string): string | null {
  // "Saputo Pillar Partner Benefits & Recognition"
  const benefits = text.match(/\b([A-Z][\w&'.-]*(?:[ \t]+[A-Z][\w&'.-]*){0,3}?)[ \t]+(?:Pillar[ \t]+)?Partner(?:ship)?[ \t]+Benefits\b/);
  if (benefits) return benefits[1].trim();
  const labelled = text.match(/\b(?:[Ss]ponsor|[Pp]artner|[Cc]ompany)\s*(?:[Nn]ame)?\s*:\s*([A-Z][\w&.,' -]{1,60}?)(?:\n|$|\s{2,}|\(|,\s*(?:a|an|the)\b)/m);
  if (labelled) return labelled[1].trim().replace(/[.,]$/, "");
  const between = text.match(/\band\s+([A-Z][\w&.' -]{1,60}?)\s*\(\s*(?:the\s+)?["\u201C]?(?:sponsor|partner)["\u201D]?\s*\)/i);
  return between ? between[1].trim() : null;
}

/** An event name written in the contract, like "Event: Spring Gala". */
function writtenEvent(text: string): string | null {
  const m = text.match(/\b[Ee]vent\s*(?:[Nn]ame)?\s*:\s*([A-Z][\w&.' -]{1,60}?)(?:\n|$|\s{2,}|\(|,)/m);
  return m ? m[1].trim().replace(/[.,]$/, "") : null;
}

/** A title: a short first line that names the agreement (with the partner's name in front), or "<Event> Sponsorship". */
function findTitle(sentences: string[], partnerName: string | null, eventName: string | null, fallback: string): string {
  const heading = sentences
    .slice(0, 5)
    .find((s) => s.length <= 80 && /\b(agreement|contract|partnership|proposal|sponsorship)\b/i.test(s));
  if (heading) {
    const tidy = tidyCase(heading.replace(/[.:]$/, ""));
    // "Tri-Cities Chamber Pillar Partnership" says nothing about who; add the partner.
    return partnerName && !tidy.toLowerCase().includes(partnerName.toLowerCase())
      ? `${partnerName} - ${tidy}`
      : tidy;
  }
  if (eventName) return `${eventName} Sponsorship`;
  return fallback;
}

/**
 * Reads a contract's text with pattern rules. `fileName` gives a title when
 * none is found. Known partners and events are matched by name first.
 */
export function readContractText(
  text: string,
  sponsors: Sponsor[],
  events: ChamberEvent[],
  fileName = "Contract",
  today?: ISODate
): ReaderResult {
  text = cleanText(text);
  const sentences = splitSentences(text);
  const flat = text.replace(/\s+/g, " ");
  const partnerName = knownNameIn(text, sponsors.map((s) => s.name)) ?? writtenPartner(text);
  const eventName = knownNameIn(text, events.map((e) => e.name)) ?? writtenEvent(text);

  // Dates. Proposals are "dated" and "effective"; contracts are "signed" or "entered into".
  const effective = dateAfter(flat, /\beffective\b/i);
  const signedDate = dateAfter(flat, /\b(signed|dated|entered into|made (?:on|as of))\b/i) ?? effective;
  const annual = /\b(per year|yearly|each year|annual renewal|renewed annually)\b/i.test(flat);

  // Total: what the partner pays ("Investment = $20,000"), then a "total" sentence, then the biggest amount.
  const allAmounts = findAmounts(text);
  const totalSentence = sentences.find((s) => TOTAL_WORDS.test(s) && findAmounts(s).length > 0);
  const totalAmount =
    amountAfter(flat, INVESTMENT_EXACT, 20) ??
    amountAfter(flat, INVESTMENT_WORDS) ??
    (totalSentence ? Math.max(...findAmounts(totalSentence)) : allAmounts.length > 0 ? Math.max(...allAmounts) : null);

  // Payments: sentences about money owed, with an amount (or a % of the total).
  const payments: ReaderPayment[] = [];
  for (const s of sentences) {
    if (!PAYMENT_WORDS.test(s)) continue;
    let amounts = findAmounts(s);
    // Skip the sentence that only states the total, unless it also gives a due date.
    if (s === totalSentence && amounts.length === 1 && !dateIn(s)) continue;
    if (amounts.length === 0 && totalAmount) {
      const percent = s.match(/(\d{1,3})\s?%/);
      if (percent) amounts = [Math.round((totalAmount * Number(percent[1])) / 100)];
    }
    // "A deposit of $2,500 (50% of the $5,000 total)": use the smaller amounts, not the total.
    const owed = amounts.length > 1 ? amounts.filter((a) => a !== totalAmount) : amounts;
    for (const amount of owed.slice(0, 1)) {
      const dueDate = dateIn(s);
      if (payments.some((p) => p.amount === amount && p.dueDate === dueDate)) continue;
      payments.push({ label: paymentLabel(s, payments.length), dueDate, amount });
    }
  }
  // No schedule written (common in proposals): one payment of the total, from the effective date.
  if (payments.length === 0 && totalAmount) {
    payments.push({ label: annual ? "Annual payment" : "Full payment", dueDate: effective ?? signedDate, amount: totalAmount });
  }

  // Comp tickets first (the team tracks these closely), then other obligations:
  // one task per rule, from the first sentence that matches.
  const compTickets = matchAppEvents(findCompTickets(text, effective ?? signedDate ?? today ?? null, eventName), events);
  const tasks: ReaderTask[] = compTicketTasks(compTickets, partnerName);
  for (const rule of TASK_RULES) {
    const s = sentences.find((x) => rule.words.test(x) && !PAYMENT_WORDS.test(x));
    if (s) tasks.push({ title: rule.title, description: clip(s), dueDate: dateIn(s) });
  }

  const renewal = dateAfter(flat, /\brenew/i) ?? (annual && effective ? oneYearLater(effective) : null);

  return {
    title: findTitle(sentences, partnerName, eventName, fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")),
    partnerName,
    eventName,
    totalAmount,
    signedDate,
    expirationDate: dateAfter(flat, /\b(expir|terminat|end date|ends on|until|through)\w*/i),
    renewalDate: renewal,
    payments,
    compTickets,
    ticketsNeedCheck: compTickets.length === 0 && UNCOUNTED_TICKETS.test(flat),
    tasks,
  };
}

/** True when the reader found nothing useful (e.g. a scanned PDF with no text). */
export function foundNothing(result: ReaderResult): boolean {
  return result.payments.length === 0 && result.totalAmount === null && !result.partnerName;
}

/* ---------- Turning the result into form values ---------- */

/** A date that was found, or undefined if it is missing or not a real date. */
function cleanDate(value: string | null): ISODate | undefined {
  return value && isValidISODate(value) ? value : undefined;
}

/** Finds an item whose name matches, ignoring case and extra spaces. */
function findByName<T extends { name: string }>(items: T[], name: string | null): T | undefined {
  const wanted = name?.trim().toLowerCase();
  if (!wanted) return undefined;
  return items.find((i) => i.name.trim().toLowerCase() === wanted);
}

/**
 * Turns the reader's result into form values: matches the partner and event to
 * ones already in the app, keeps only real dates (undated payments get a date
 * 30 days out so they still become reminders), and makes the other
 * obligations into proposed tasks (undated ones are due on the event date
 * when the event is known, otherwise 30 days out).
 */
export function toContractGuess(
  result: ReaderResult,
  sponsors: Sponsor[],
  events: ChamberEvent[],
  today: ISODate
): ContractGuess {
  const sponsor = findByName(sponsors, result.partnerName);
  const event = findByName(events, result.eventName);
  const fallbackDue = shiftISODate(today, 30);
  const payments = result.payments.map((p) => ({
    label: p.label.trim() || "Payment",
    dueDate: cleanDate(p.dueDate) ?? fallbackDue,
    amount: p.amount,
  }));
  const paymentTotal = payments.reduce((n, p) => n + p.amount, 0);
  const sponsorName = sponsor?.name ?? result.partnerName?.trim() ?? "";
  const eventName = event?.name ?? result.eventName?.trim() ?? "";

  return {
    title: result.title.trim(),
    sponsorId: sponsor?.id,
    newPartnerName: sponsor ? undefined : result.partnerName?.trim() || undefined,
    eventId: event?.id,
    amount: result.totalAmount ?? (paymentTotal > 0 ? paymentTotal : undefined),
    signedDate: cleanDate(result.signedDate),
    expirationDate: cleanDate(result.expirationDate),
    renewalDate: cleanDate(result.renewalDate),
    payments,
    compTickets: result.compTickets,
    ticketsNeedCheck: result.ticketsNeedCheck,
    tasks: result.tasks.map((t, i) => ({
      id: `read-${i}`,
      title: t.title.trim(),
      description: t.description.trim(),
      eventName,
      sponsorName,
      dueDate: cleanDate(t.dueDate) ?? event?.startDate ?? fallbackDue,
    })),
  };
}
