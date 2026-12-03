import { describe, expect, it } from 'vitest';
import {
  applyTemplate,
  calendarSearchResults,
  eventBadge,
  paginate,
  searchEvents,
  searchTasks,
  sortByDueDate,
  groupSidebarEvents,
  splitEvents,
  taskInputFrom,
  TASK_TEMPLATES,
} from '@/lib/planner/tasks';
import type { ChamberEvent, Sponsor, Task } from '@/lib/planner/types';

/** Builds a task with sensible defaults so each test only sets what it cares about. */
function task(over: Partial<Task>): Task {
  return {
    id: 't1',
    title: 'Task',
    dueDate: '2025-03-10',
    completed: false,
    assigneeId: 's1',
    createdAt: '2025-03-01T00:00:00.000Z',
    ...over,
  };
}

/** Builds an event with sensible defaults. */
function event(over: Partial<ChamberEvent>): ChamberEvent {
  return {
    id: 'e1',
    name: 'Event',
    startDate: '2025-03-10',
    endDate: '2025-03-10',
    pillarId: 'p1',
    isSignature: false,
    ...over,
  };
}

// Tests for the tasks page helpers: pure functions, so no browser is needed.
describe('tasks helpers', () => {
  describe('paginate', () => {
    const items = [1, 2, 3, 4, 5, 6, 7];

    it('returns the requested page and the page count', () => {
      expect(paginate(items, 0, 3)).toEqual({ items: [1, 2, 3], page: 0, pageCount: 3 });
      expect(paginate(items, 2, 3)).toEqual({ items: [7], page: 2, pageCount: 3 });
    });

    it('clamps a page that is out of range', () => {
      expect(paginate(items, 9, 3).page).toBe(2);
      expect(paginate(items, -1, 3).page).toBe(0);
    });

    it('has one empty page for an empty list', () => {
      expect(paginate([], 0, 3)).toEqual({ items: [], page: 0, pageCount: 1 });
    });
  });

  describe('searchTasks', () => {
    const events = new Map([['e1', event({ id: 'e1', name: "Mayor's BBQ" })]]);
    const sponsors = new Map<string, Sponsor>([['sp1', { id: 'sp1', name: 'RBC' }]]);
    const tasks = [
      task({ id: 'a', title: 'Comp Tickets', eventId: 'e1' }),
      task({ id: 'b', title: 'Sign deal', sponsorId: 'sp1' }),
      task({ id: 'c', title: 'Other' }),
    ];

    it('returns everything for an empty or blank search', () => {
      expect(searchTasks(tasks, '  ', events, sponsors)).toHaveLength(3);
    });

    it('matches the title, event name or sponsor name, ignoring case', () => {
      expect(searchTasks(tasks, 'comp', events, sponsors).map((t) => t.id)).toEqual(['a']);
      expect(searchTasks(tasks, 'BBQ', events, sponsors).map((t) => t.id)).toEqual(['a']);
      expect(searchTasks(tasks, 'rbc', events, sponsors).map((t) => t.id)).toEqual(['b']);
    });
  });

  describe('sortByDueDate', () => {
    const tasks = [
      task({ id: 'b', dueDate: '2025-03-12' }),
      task({ id: 'a', dueDate: '2025-03-10' }),
      task({ id: 'c', dueDate: '2025-03-11' }),
    ];

    it('sorts oldest first for "asc" and newest first for "desc"', () => {
      expect(sortByDueDate(tasks, 'asc').map((t) => t.id)).toEqual(['a', 'c', 'b']);
      expect(sortByDueDate(tasks, 'desc').map((t) => t.id)).toEqual(['b', 'c', 'a']);
    });

    it('does not change the list it was given', () => {
      sortByDueDate(tasks, 'asc');
      expect(tasks.map((t) => t.id)).toEqual(['b', 'a', 'c']);
    });
  });

  describe('splitEvents', () => {
    const today = '2025-03-10';
    const events = [
      event({ id: 'sig', isSignature: true, startDate: '2025-04-01', endDate: '2025-04-01' }),
      event({ id: 'one', isSignature: false, startDate: '2025-04-02', endDate: '2025-04-02' }),
      event({ id: 'old', isSignature: true, startDate: '2025-02-01', endDate: '2025-02-02' }),
      event({ id: 'now', isSignature: false, startDate: '2025-03-09', endDate: '2025-03-10' }),
    ];

    it('puts finished events in past, whatever their type', () => {
      expect(splitEvents(events, today).past.map((e) => e.id)).toEqual(['old']);
    });

    it('puts events not finished yet (including one ending today) in upcoming, soonest first', () => {
      expect(splitEvents(events, today).upcoming.map((e) => e.id)).toEqual(['now', 'sig', 'one']);
    });

    it('lists past events most recent first', () => {
      const past = [
        event({ id: 'jan', startDate: '2025-01-05', endDate: '2025-01-05' }),
        event({ id: 'feb', startDate: '2025-02-05', endDate: '2025-02-05' }),
      ];
      expect(splitEvents(past, today).past.map((e) => e.id)).toEqual(['feb', 'jan']);
    });
  });

  describe('groupSidebarEvents', () => {
    const today = '2025-03-10';
    const events = [
      event({ id: 'sig', isSignature: true, startDate: '2025-04-01', endDate: '2025-04-01' }),
      event({ id: 'one', isSignature: false, startDate: '2025-04-02', endDate: '2025-04-02' }),
      event({ id: 'ser', isSignature: false, category: 'series', startDate: '2025-03-20', endDate: '2025-03-20' }),
      event({ id: 'old', isSignature: true, startDate: '2025-02-01', endDate: '2025-02-02' }),
      event({ id: 'now', isSignature: false, startDate: '2025-03-09', endDate: '2025-03-10' }),
    ];

    it('puts finished events in archived, whatever their type', () => {
      expect(groupSidebarEvents(events, today).archived.map((e) => e.id)).toEqual(['old']);
    });

    it('splits the rest into signature, series and one-off events, soonest first', () => {
      const { signature, series, oneOff } = groupSidebarEvents(events, today);
      expect(signature.map((e) => e.id)).toEqual(['sig']);
      expect(series.map((e) => e.id)).toEqual(['ser']);
      expect(oneOff.map((e) => e.id)).toEqual(['now', 'one']);
    });
  });

  describe('eventBadge', () => {
    const today = '2025-03-10';

    it('says "in 1 week" (danger) for an event starting 7 days away', () => {
      const badge = eventBadge(event({ startDate: '2025-03-17' }), 2, today);
      expect(badge).toEqual({ text: 'in 1 week', tone: 'danger' });
    });

    it('says "today" or "in N days" (danger) when it starts sooner', () => {
      expect(eventBadge(event({ startDate: '2025-03-10' }), 0, today).text).toBe('today');
      expect(eventBadge(event({ startDate: '2025-03-11' }), 0, today).text).toBe('in 1 day');
      expect(eventBadge(event({ startDate: '2025-03-12' }), 0, today).text).toBe('in 2 days');
    });

    it('says "N tasks" (info) when it is further away but has open tasks', () => {
      const badge = eventBadge(event({ startDate: '2025-05-01' }), 5, today);
      expect(badge).toEqual({ text: '5 tasks', tone: 'info' });
      expect(eventBadge(event({ startDate: '2025-05-01' }), 1, today).text).toBe('1 task');
    });

    it('says "low priority" (dark) when nothing is open and it is far away', () => {
      const badge = eventBadge(event({ startDate: '2025-05-01' }), 0, today);
      expect(badge).toEqual({ text: 'low priority', tone: 'dark' });
    });
  });
});

describe('taskInputFrom', () => {
  it('keeps the editable fields and drops id, createdAt and completed', () => {
    const input = taskInputFrom(
      task({ notes: 'Call the venue', priority: 'high', eventId: 'e1', completed: true })
    );
    expect(input).toEqual({
      title: 'Task',
      dueDate: '2025-03-10',
      assigneeId: 's1',
      notes: 'Call the venue',
      priority: 'high',
      eventId: 'e1',
    });
  });
});

describe('TASK_TEMPLATES', () => {
  it('includes the sponsor checklist items and has unique values', () => {
    const titles = TASK_TEMPLATES.map((t) => t.title);
    expect(titles).toContain('Send sponsorship agreement to sponsor');
    expect(titles).toContain('Follow up on payment');
    const values = TASK_TEMPLATES.map((t) => t.value);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('applyTemplate', () => {
  const base = { title: '', dueDate: '2026-03-01', assigneeId: 's1', sponsorId: 'sp1' };

  it('fills the title and notes and keeps the other fields', () => {
    const template = TASK_TEMPLATES.find((t) => t.notes)!;
    const next = applyTemplate(base, template.value);
    expect(next.title).toBe(template.title);
    expect(next.notes).toBe(template.notes);
    expect(next.dueDate).toBe('2026-03-01');
    expect(next.sponsorId).toBe('sp1');
  });

  it('replaces whatever title was typed before', () => {
    const template = TASK_TEMPLATES[0];
    expect(applyTemplate({ ...base, title: 'Old' }, template.value).title).toBe(template.title);
  });

  it('leaves the values alone for an unknown template', () => {
    expect(applyTemplate(base, 'nope')).toEqual(base);
  });
});

describe('searchEvents', () => {
  const events = [
    event({ id: 'e1', name: "Mayor's BBQ", location: 'Town Centre Park' }),
    event({ id: 'e2', name: 'Business Awards', sponsorName: 'RBC' }),
    event({ id: 'e3', name: 'Golf Day' }),
  ];

  it('returns everything for a blank search', () => {
    expect(searchEvents(events, '  ')).toHaveLength(3);
  });

  it('matches the name, location or typed sponsor name, ignoring case', () => {
    expect(searchEvents(events, 'bbq').map((e) => e.id)).toEqual(['e1']);
    expect(searchEvents(events, 'park').map((e) => e.id)).toEqual(['e1']);
    expect(searchEvents(events, 'rbc').map((e) => e.id)).toEqual(['e2']);
  });
});

describe('calendarSearchResults', () => {
  it('merges tasks and events into one list, soonest first', () => {
    const results = calendarSearchResults(
      [task({ id: 't1', title: 'Pay', dueDate: '2025-03-10' })],
      [event({ id: 'e1', name: 'Gala', startDate: '2025-03-05', endDate: '2025-03-05' })]
    );
    expect(results).toEqual([
      { kind: 'event', id: 'e1', title: 'Gala', date: '2025-03-05' },
      { kind: 'task', id: 't1', title: 'Pay', date: '2025-03-10' },
    ]);
  });
});
