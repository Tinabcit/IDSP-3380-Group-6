import { isISODateBefore, shiftISODate } from "./dates";
import { categoryOf } from "./events";
import { DEFAULT_SPONSOR_TODOS } from "./sponsors";
import type { ChamberEvent, ISODate, Sponsor, Task, TaskInput } from "./types";

/** One page of a list, plus which page it is and how many pages there are. */
export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
}

/**
 * Cuts a list into pages. Page numbers start at 0. A page number that is too
 * big or too small is moved to the nearest real page, and an empty list still
 * has one (empty) page.
 */
export function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(page, 0), pageCount - 1);
  const start = safePage * pageSize;
  return { items: items.slice(start, start + pageSize), page: safePage, pageCount };
}

/**
 * Keeps the tasks whose title, event name or sponsor name contains the search
 * text (ignoring upper/lower case). A blank search keeps everything.
 */
export function searchTasks(
  tasks: Task[],
  query: string,
  eventsById: Map<string, ChamberEvent>,
  sponsorsById: Map<string, Sponsor>
): Task[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return tasks;
  return tasks.filter((task) => {
    const event = task.eventId ? eventsById.get(task.eventId) : undefined;
    const sponsor = task.sponsorId ? sponsorsById.get(task.sponsorId) : undefined;
    return [task.title, event?.name, sponsor?.name].some((text) =>
      text?.toLowerCase().includes(needle)
    );
  });
}

/**
 * Keeps the events whose name, location or typed sponsor names contain the
 * search text (ignoring upper/lower case). A blank search keeps everything.
 */
export function searchEvents(events: ChamberEvent[], query: string): ChamberEvent[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return events;
  return events.filter((event) =>
    [event.name, event.location, event.sponsorName, ...(event.sponsorNames ?? [])].some((text) =>
      text?.toLowerCase().includes(needle)
    )
  );
}

/** One line in the calendar's search results: a task (by due date) or an event (by start date). */
export interface CalendarSearchResult {
  kind: "task" | "event";
  id: string;
  title: string;
  date: ISODate;
}

/** Puts matching tasks and events into one list for the calendar, soonest first. */
export function calendarSearchResults(tasks: Task[], events: ChamberEvent[]): CalendarSearchResult[] {
  const results: CalendarSearchResult[] = [
    ...events.map((e) => ({ kind: "event" as const, id: e.id, title: e.name, date: e.startDate })),
    ...tasks.map((t) => ({ kind: "task" as const, id: t.id, title: t.title, date: t.dueDate })),
  ];
  return results.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Turns a task into the fields the store's updateTask expects, leaving out the
 * ones the user cannot edit (id, created time, done tick).
 */
export function taskInputFrom(task: Task): TaskInput {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, createdAt, completed, ...input } = task;
  return input;
}

/** Sorts tasks by due date, oldest first ("asc") or newest first ("desc"). Returns a new list. */
export function sortByDueDate(tasks: Task[], direction: "asc" | "desc"): Task[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...tasks].sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -sign : sign;
    return a.title.localeCompare(b.title);
  });
}

/** Events split into the two groups used everywhere: upcoming and past. */
export interface EventGroups {
  upcoming: ChamberEvent[];
  past: ChamberEvent[];
}

/**
 * Splits events into "upcoming" (not finished yet, soonest first) and "past"
 * (finished, most recent first). The sidebar and the Events page both use it.
 */
export function splitEvents(events: ChamberEvent[], today: ISODate): EventGroups {
  const byStart = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return {
    upcoming: byStart.filter((e) => !isISODateBefore(e.endDate, today)),
    past: byStart.filter((e) => isISODateBefore(e.endDate, today)).reverse(),
  };
}

/** The groups of events shown in the sidebar and on the Events page. */
export interface SidebarEventGroups {
  signature: ChamberEvent[];
  series: ChamberEvent[];
  oneOff: ChamberEvent[];
  archived: ChamberEvent[];
}

/**
 * Splits events for the sidebar: finished events are "archived", and the rest
 * go by their type: signature, series or one-off. Each group is sorted by start date.
 */
export function groupSidebarEvents(events: ChamberEvent[], today: ISODate): SidebarEventGroups {
  const groups: SidebarEventGroups = { signature: [], series: [], oneOff: [], archived: [] };
  const byStart = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (const event of byStart) {
    if (isISODateBefore(event.endDate, today)) groups.archived.push(event);
    else {
      const type = categoryOf(event);
      if (type === "signature") groups.signature.push(event);
      else if (type === "series") groups.series.push(event);
      else groups.oneOff.push(event);
    }
  }
  return groups;
}

/** The small coloured label next to an event in the sidebar. */
export interface EventBadge {
  text: string;
  tone: "danger" | "info" | "dark";
}

/**
 * Picks the label for an event in the sidebar. An event starting within a week
 * says when ("today", "in 2 days", "in 1 week") in red. Otherwise it shows how
 * many tasks are still open (blue), or "low priority" (dark) if none are.
 */
export function eventBadge(event: ChamberEvent, openTasks: number, today: ISODate): EventBadge {
  if (!isISODateBefore(event.startDate, today) && event.startDate <= shiftISODate(today, 7)) {
    const days = Math.round(
      (Date.parse(event.startDate) - Date.parse(today)) / (24 * 60 * 60 * 1000)
    );
    const text = days === 0 ? "today" : days === 7 ? "in 1 week" : `in ${days} ${days === 1 ? "day" : "days"}`;
    return { text, tone: "danger" };
  }
  if (openTasks > 0) {
    return { text: `${openTasks} ${openTasks === 1 ? "task" : "tasks"}`, tone: "info" };
  }
  return { text: "low priority", tone: "dark" };
}

/** A ready-made task people can start from in the New task form. */
export interface TaskTemplate {
  value: string;
  label: string;
  title: string;
  notes?: string;
}

/**
 * The templates offered when creating a task: the sponsor checklist items,
 * plus a few follow-ups the team does for most sponsors.
 */
export const TASK_TEMPLATES: TaskTemplate[] = [
  ...DEFAULT_SPONSOR_TODOS.map((todo) => ({
    value: todo.id.replace(/^todo-/, ""),
    label: todo.title,
    title: todo.title,
  })),
  {
    value: "payment-follow-up",
    label: "Follow up on payment",
    title: "Follow up on payment",
    notes: "Check whether the payment arrived. If not, email the sponsor contact with the amount and due date.",
  },
  {
    value: "thank-you",
    label: "Send thank-you to sponsor",
    title: "Send thank-you to sponsor",
    notes: "Send a thank-you note after the event, with photos if you have them.",
  },
  {
    value: "event-recap",
    label: "Collect event recap and photos for sponsor",
    title: "Collect event recap and photos for sponsor",
    notes: "Gather photos, attendance numbers and where their logo appeared.",
  },
];

/**
 * Fills the task title and notes from a template, keeping the due date,
 * sponsor, event and assignee already chosen. An unknown template changes nothing.
 */
export function applyTemplate(values: TaskInput, templateValue: string): TaskInput {
  const template = TASK_TEMPLATES.find((t) => t.value === templateValue);
  if (!template) return values;
  return { ...values, title: template.title, notes: template.notes };
}
