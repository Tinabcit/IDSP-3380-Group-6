import { describe, expect, it } from 'vitest';
import { buildMockEvents } from './mock-data';
import {
  EVENT_CATEGORIES,
  categoryLabel,
  categoryOf,
  compareEvents,
  formatEventTime,
  isValidISODate,
  isValidTime,
  cleanSponsors,
  emptyEventForm,
  eventToForm,
  formToEventInput,
  validateEventForm,
  validateEventInput,
} from './events';
import type { ChamberEvent } from './types';

/** A minimal event to build test cases from. */
const base: ChamberEvent = {
  id: 'e',
  name: 'Event',
  startDate: '2025-03-01',
  endDate: '2025-03-01',
  pillarId: 'p',
  isSignature: false,
};

describe('isValidTime', () => {
  it('accepts 24-hour HH:mm and rejects anything else', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('9:30')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
    expect(isValidTime('')).toBe(false);
  });
});

describe('isValidISODate', () => {
  it('accepts real dates including leap days and rejects impossible ones', () => {
    expect(isValidISODate('2024-02-29')).toBe(true);
    expect(isValidISODate('2025-02-29')).toBe(false);
    expect(isValidISODate('2025-99-99')).toBe(false);
    expect(isValidISODate('2025-3-1')).toBe(false);
    expect(isValidISODate('nonsense')).toBe(false);
  });
});

describe('formatEventTime', () => {
  it('says "All day" with no start time', () => {
    expect(formatEventTime(base)).toBe('All day');
  });
  it('shows a start time, and a range when there is an end time', () => {
    expect(formatEventTime({ ...base, startTime: '09:05' })).toBe('9:05 AM');
    expect(formatEventTime({ ...base, startTime: '13:00', endTime: '15:30' })).toBe('1:00 PM - 3:30 PM');
    expect(formatEventTime({ ...base, startTime: '00:00' })).toBe('12:00 AM');
    expect(formatEventTime({ ...base, startTime: '12:00' })).toBe('12:00 PM');
  });
  it('ignores an end time when there is no start time', () => {
    expect(formatEventTime({ ...base, endTime: '15:30' })).toBe('All day');
  });
});

describe('compareEvents', () => {
  it('puts all-day events first, then orders by start time, then name', () => {
    const allDay = { ...base, id: 'a', name: 'B all day' };
    const early = { ...base, id: 'b', name: 'Early', startTime: '08:00' };
    const lateA = { ...base, id: 'c', name: 'A late', startTime: '17:00' };
    const lateB = { ...base, id: 'd', name: 'B late', startTime: '17:00' };
    const sorted = [lateB, early, lateA, allDay].sort(compareEvents).map((e) => e.id);
    expect(sorted).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('categoryOf', () => {
  it('falls back to one-off for events saved without a type or with an old category', () => {
    expect(categoryOf(base)).toBe('oneOff');
    expect(categoryOf({ ...base, category: 'workshop' as never })).toBe('oneOff');
  });
  it('reads series, and treats any signature event as signature', () => {
    expect(categoryOf({ ...base, category: 'series' })).toBe('series');
    expect(categoryOf({ ...base, isSignature: true })).toBe('signature');
    expect(categoryOf({ ...base, isSignature: true, category: 'series' })).toBe('signature');
  });
});

describe('validateEventInput', () => {
  it('returns null for a good event', () => {
    expect(validateEventInput({ ...base, startTime: '09:00', endTime: '10:00' })).toBeNull();
  });
  it('needs a name', () => {
    expect(validateEventInput({ ...base, name: '  ' })).toMatch(/name/i);
  });

  it('accepts a whole-number attendee count and rejects negative or fractional ones', () => {
    expect(validateEventInput({ ...base, attendees: 0 })).toBeNull();
    expect(validateEventInput({ ...base, attendees: 25 })).toBeNull();
    expect(validateEventInput({ ...base, attendees: -1 })).toMatch(/attendees/i);
    expect(validateEventInput({ ...base, attendees: 2.5 })).toMatch(/attendees/i);
  });
  it('rejects an end date before the start date, including across a year end', () => {
    expect(validateEventInput({ ...base, startDate: '2025-01-02', endDate: '2025-01-01' })).toMatch(/end date/i);
    expect(validateEventInput({ ...base, startDate: '2024-12-31', endDate: '2025-01-01' })).toBeNull();
  });
  it('rejects bad times and an end time before the start on a one-day event', () => {
    expect(validateEventInput({ ...base, startTime: '25:00' })).toMatch(/time/i);
    expect(validateEventInput({ ...base, startTime: '10:00', endTime: '09:00' })).toMatch(/end time/i);
    expect(validateEventInput({ ...base, startDate: '2025-03-01', endDate: '2025-03-02', startTime: '10:00', endTime: '09:00' })).toBeNull();
  });
});

describe('validateEventInput: remaining branches', () => {
  it('names which field is wrong', () => {
    expect(validateEventInput({ ...base, startDate: '2025-02-30' })).toBe('Pick a valid start date.');
    expect(validateEventInput({ ...base, endDate: 'nope' })).toBe('Pick a valid end date.');
    expect(validateEventInput({ ...base, startTime: '09:00', endTime: '9' })).toBe('Enter a valid end time.');
    expect(validateEventInput({ ...base, startTime: '25:00' })).toBe('Enter a valid start time.');
  });
  it('allows an end time equal to the start time', () => {
    expect(validateEventInput({ ...base, startTime: '10:00', endTime: '10:00' })).toBeNull();
  });
});

describe('categories', () => {
  it('offers signature, series and one-off, each with a label', () => {
    expect(EVENT_CATEGORIES.map((c) => c.value)).toEqual(['signature', 'series', 'oneOff']);
    for (const c of EVENT_CATEGORIES) expect(categoryLabel(c.value)).toBe(c.label);
    expect(categoryLabel('nope' as never)).toBe('One-off event');
  });
  it('saves a signature type as a signature event, and other types as not', () => {
    const form = { ...emptyEventForm('2025-03-01'), name: 'Gala' };
    expect(formToEventInput({ ...form, category: 'signature' }, undefined, 'p1').isSignature).toBe(true);
    expect(formToEventInput({ ...form, category: 'series' }, undefined, 'p1').isSignature).toBe(false);
  });
});

describe('demo events', () => {
  it('are all valid event inputs', () => {
    for (const event of buildMockEvents('2025-03-10')) {
      expect(validateEventInput(event), event.name).toBeNull();
    }
  });
});

describe('validateEventForm', () => {
  const full = { ...emptyEventForm('2025-03-01'), name: 'Mayors BBQ' };

  it('only needs a name and a date', () => {
    expect(validateEventForm(full)).toEqual({});
  });

  it('asks for the name and date in plain words', () => {
    const errors = validateEventForm({ ...full, name: ' ', startDate: '' });
    expect(Object.keys(errors).sort()).toEqual(['name', 'startDate']);
    expect(errors.name).toBe('Enter the event name.');
  });

  it('rejects a date that does not exist', () => {
    expect(validateEventForm({ ...full, startDate: '2025-99-99' }).startDate).toBeDefined();
  });

  it('rejects a last day before the first day', () => {
    expect(validateEventForm({ ...full, endDate: '2025-02-28' }).endDate).toMatch(/last day/i);
    expect(validateEventForm({ ...full, endDate: '2025-03-02' })).toEqual({});
  });

  it('rejects an end time before the start time on a one-day event only', () => {
    expect(validateEventForm({ ...full, startTime: '10:00', endTime: '09:00' }).endTime).toBeDefined();
    expect(validateEventForm({ ...full, endDate: '2025-03-02', startTime: '10:00', endTime: '09:00' })).toEqual({});
  });

  it('accepts a blank or whole-number attendee count only', () => {
    expect(validateEventForm({ ...full, attendees: '50' })).toEqual({});
    expect(validateEventForm({ ...full, attendees: '2.5' }).attendees).toBeDefined();
    expect(validateEventForm({ ...full, attendees: '-1' }).attendees).toBeDefined();
  });
});

describe('formToEventInput', () => {
  it('leaves blank optional fields out and uses the default pillar for a new event', () => {
    const input = formToEventInput({ ...emptyEventForm('2025-03-01'), name: ' BBQ ' }, undefined, 'p1');
    expect(input).toMatchObject({ name: 'BBQ', startDate: '2025-03-01', endDate: '2025-03-01', pillarId: 'p1' });
    expect(input.location).toBeUndefined();
    expect(input.sponsorNames).toBeUndefined();
    expect(input.attendees).toBeUndefined();
    expect(validateEventInput(input)).toBeNull();
  });

  it('cleans sponsor names and drops an end time with no start time', () => {
    const input = formToEventInput(
      { ...emptyEventForm('2025-03-01'), name: 'BBQ', sponsors: [' RBC ', '', 'rbc', 'BCIT'], endTime: '10:00' },
      undefined,
      'p1'
    );
    expect(input.sponsorNames).toEqual(['RBC', 'BCIT']);
    expect(input.sponsorName).toBe('RBC, BCIT');
    expect(input.endTime).toBeUndefined();
  });

  it('round-trips a saved event and keeps details the form does not show', () => {
    const saved: ChamberEvent = {
      ...base,
      pillarId: 'p9',
      endDate: '2025-03-02',
      startTime: '09:00',
      endTime: '17:00',
      location: 'Civic Centre',
      category: 'series',
      attendees: 80,
      sponsorNames: ['RBC'],
      sponsorName: 'RBC',
      description: 'Annual gala',
      email: 'a@b.c',
      fileName: 'gala.pdf',
    };
    const input = formToEventInput(eventToForm(saved), saved, 'p1');
    expect(input).toMatchObject({
      pillarId: 'p9',
      endDate: '2025-03-02',
      startTime: '09:00',
      endTime: '17:00',
      location: 'Civic Centre',
      category: 'series',
      attendees: 80,
      sponsorNames: ['RBC'],
      description: 'Annual gala',
      email: 'a@b.c',
      fileName: 'gala.pdf',
    });
  });

  it('shows one empty sponsor box and a blank last day for a simple saved event', () => {
    const form = eventToForm(base);
    expect(form.sponsors).toEqual(['']);
    expect(form.endDate).toBe('');
  });
});

describe('cleanSponsors', () => {
  it('trims names, drops blanks and repeats', () => {
    expect(cleanSponsors([' RBC ', '', 'rbc', 'BCIT'])).toEqual(['RBC', 'BCIT']);
  });
});
