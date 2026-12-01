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
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const COUNT = "(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";

/** "4" or "four" as a number. */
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

/**
 * Finds the complimentary tickets the partner gets and makes a "send tickets"
 * task for each event. Reads two layouts:
 * - a list: "Two complimentary tickets ... to the following events:" then
 *   lines like "April: Business Excellence Awards gala, 400 ppl" (due on the
 *   1st of that month, the first one on or after `base`);
 * - one line: "4 VIP Tickets" or "8 entries to Golf Classic" (event from the
 *   words after "to", or else the section the line is in; no due date).
 */
export function findCompTickets(text: string, base: string | null): ReaderTask[] {
  const lines = text.replace(/\r/g, "").split("\n");
  const tasks: ReaderTask[] = [];
  const listHeader = new RegExp(`\\b${COUNT}\\s+(VIP\\s+)?(?:complimentary|comp|free)\\s+(tickets?|passes|seats)\\b`, "i");
  const inline = new RegExp(`^${COUNT}\\s+(VIP\\s+)?(?:complimentary\\s+|comp\\s+|free\\s+)?(tickets?|passes|seats|entries|entry)\\b(.*)$`, "i");
  const listItem = new RegExp(`^${MONTH_PATTERN}\\s*:\\s*(.+)$`, "i");
  let section: string | null = null;

  /** Adds one "send tickets" task. */
  const add = (count: number, vip: boolean, noun: string, event: string, dueDate: string | null, line: string) => {
    const entries = /^entr/i.test(noun);
    const word = entries ? (count === 1 ? "entry" : "entries") : count === 1 ? "ticket" : "tickets";
    tasks.push({
      title: `Send ${count} ${vip ? "VIP " : ""}comp ${word}: ${event}`,
      description: clip(`Complimentary ${word} for the partner, from the contract: ${line}`),
      dueDate,
    });
  };

  for (let i = 0; i < lines.length; i++) {
    section = sectionAt(lines, i) ?? section;
    const line = lines[i].replace(BULLET, "").trim();

    const header = line.match(listHeader);
    const opensList = header && (/following.*:\s*$/i.test(line) || /following.*:\s*$/i.test(lines[i + 1] ?? ""));
    if (header && opensList) {
      let j = /:\s*$/.test(line) ? i + 1 : i + 2;
      for (; j < lines.length; j++) {
        const item = lines[j].replace(BULLET, "").trim().match(listItem);
        if (!item) break;
        const event = item[2].replace(/,\s*[\d,]+\s*(?:ppl|people|guests|attendees)?\s*$/i, "").trim();
        add(countOf(header[1]), Boolean(header[2]), header[3], event, nextMonthStart(monthNumber(item[1]), base), lines[j].replace(BULLET, "").trim());
      }
      i = j - 1;
      continue;
    }

    const one = line.match(inline);
    if (one) {
      const to = one[4].match(/^\s+to\s+(?:the\s+)?(.+?)(?:\s+includes\b|[,.(]|$)/i);
      let event = to?.[1].trim() ?? section ?? "the event";
      if (to && /^event\s+/i.test(event)) event = `${section ?? "Event"} ${event.replace(/^event\s+/i, "")}`;
      add(countOf(one[1]), Boolean(one[2]), one[3], event, null, line);
    }
  }
  return tasks;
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
  const tasks: ReaderTask[] = findCompTickets(text, effective ?? signedDate ?? today ?? null);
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
