import { describe, expect, it } from 'vitest';

import type { CompTicket } from '@/components/partners/give-comp-tickets-dialog';
import type {
  AgreementPayment,
  Event,
  Profile,
  SponsorAgreement,
  SponsorCompTicket,
  Task as TaskRow,
} from '@/lib/generated/prisma/client';
import { newId } from '@/lib/planner/ids';
import type { ChamberEvent, Task } from '@/lib/planner/types';

import {
  eventData,
  profileSettingsData,
  sponsorCompTicketData,
  taskData,
  toChamberEvent,
  toContract,
  toProfileSettings,
  toSponsorCompTicket,
  toTask,
} from './mappers';

/** An event row with every optional column empty. */
function eventRow(overrides: Partial<Event> = {}): Event {
  return {
    id: newId(),
    name: 'Gala',
    startDate: new Date('2026-12-01T00:00:00.000Z'),
    endDate: new Date('2026-12-01T00:00:00.000Z'),
    startTime: null,
    endTime: null,
    pillarId: null,
    isSignature: false,
    location: null,
    description: null,
    category: null,
    sponsorName: null,
    contactEmail: null,
    contactPhone: null,
    address: null,
    fileName: null,
    attendees: null,
    picture: null,
    deadline: null,
    priority: null,
    labels: [],
    reminders: [],
    guests: [],
    tickets: [],
    sponsorNames: [],
    status: 'planning',
    recurringSeriesId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

/** A task row with every optional column empty. */
function taskRow(overrides: Partial<TaskRow> = {}): TaskRow {
  return {
    id: newId(),
    title: 'Call sponsor',
    dueDate: new Date('2026-12-01T00:00:00.000Z'),
    startTime: null,
    endTime: null,
    completed: false,
    assigneeId: newId(),
    eventId: null,
    sponsorId: null,
    agreementId: null,
    paymentId: null,
    deliverableId: null,
    notes: null,
    priority: null,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('events', () => {
  it('round-trips the event fields the app uses', () => {
    const event: ChamberEvent = {
      id: newId(),
      name: 'Gala',
      startDate: '2026-12-01',
      endDate: '2026-12-01',
      pillarId: '',
      isSignature: false,
      category: 'series',
      sponsorName: 'Acme, Beta Co',
      sponsorNames: ['Acme', 'Beta Co'],
      attendees: 120,
    };
    const back = toChamberEvent({ ...eventRow({ id: event.id }), ...eventData(event) });
    expect(back).toEqual(event);
  });

  it('keeps each of the new event types', () => {
    for (const category of ['signature', 'series', 'oneOff'] as const) {
      expect(toChamberEvent(eventRow({ category })).category).toBe(category);
    }
  });

  it('ignores an old event type (networking, workshop, ...) not yet moved by migration 0003', () => {
    expect(toChamberEvent(eventRow({ category: 'networking' })).category).toBeUndefined();
  });

  it('does not show or save the event fields main removed', () => {
    const event = toChamberEvent(
      eventRow({ picture: 'poster.png', priority: 2, labels: ['Urgent'], reminders: ['on-date'] })
    );
    for (const key of ['picture', 'deadline', 'priority', 'labels', 'reminders', 'guests', 'tickets', 'compTickets']) {
      expect(event).not.toHaveProperty(key);
    }
    const data = eventData({ ...event });
    for (const key of ['picture', 'deadline', 'priority', 'labels', 'reminders', 'guests', 'tickets']) {
      expect(data).not.toHaveProperty(key);
    }
  });
});

describe('tasks', () => {
  const task: Omit<Task, 'id' | 'createdAt' | 'completed'> = {
    title: 'Call sponsor',
    dueDate: '2026-12-01',
    assigneeId: newId(),
    priority: 'high',
  };

  it('round-trips the task priority', () => {
    expect(taskData(task, false).priority).toBe('high');
    expect(toTask(taskRow({ priority: 'high' })).priority).toBe('high');
  });

  it('saves a missing priority as null and ignores one the app does not know', () => {
    expect(taskData({ ...task, priority: undefined }, false).priority).toBeNull();
    expect(toTask(taskRow({ priority: 'urgent' })).priority).toBeUndefined();
  });

  it('links a task to its payment only when the id is a saved payment', () => {
    const paymentId = newId();
    expect(taskData({ ...task, contractItemId: paymentId }, true).paymentId).toBe(paymentId);
    expect(taskData({ ...task, contractItemId: paymentId }, false).paymentId).toBeNull();
    expect(taskData({ ...task, contractItemId: paymentId }, true).deliverableId).toBeNull();
  });

  it('reads an old deliverable link as no contract item', () => {
    expect(toTask(taskRow({ deliverableId: newId() })).contractItemId).toBeUndefined();
  });
});

describe('contracts', () => {
  it('reads only payments (contracts no longer have deliverables)', () => {
    const agreement: SponsorAgreement = {
      id: newId(),
      title: 'Gala Sponsorship',
      sponsorId: newId(),
      eventId: null,
      amount: 5000 as unknown as SponsorAgreement['amount'],
      status: 'active',
      signedDate: null,
      startDate: null,
      endDate: null,
      renewalDate: null,
      renewalDeadline: null,
      fileName: null,
      notes: null,
      summaryOverview: null,
      summaryKeyTerms: [],
      summaryWatchouts: [],
      createdAt: new Date('2026-11-01T00:00:00.000Z'),
    };
    const payment = (label: string, position: number): AgreementPayment => ({
      id: newId(),
      agreementId: agreement.id,
      label,
      dueDate: new Date('2026-12-01T00:00:00.000Z'),
      amount: 2500 as unknown as AgreementPayment['amount'],
      paid: false,
      position,
      createdAt: new Date(),
    });
    const contract = toContract({ ...agreement, payments: [payment('Balance', 1), payment('Deposit', 0)] });
    expect(contract.payments.map((p) => p.label)).toEqual(['Deposit', 'Balance']);
    expect(contract).not.toHaveProperty('deliverables');
  });
});

describe('Partners page comp tickets', () => {
  it('round-trips a ticket', () => {
    const ticket: CompTicket = {
      id: newId(),
      sponsorName: 'Acme',
      quantity: 3,
      ticketType: 'General Admission',
      eventName: 'Gala',
      location: 'Town Hall',
      plusOne: true,
      vipLounge: false,
      backstage: true,
      notes: '',
      status: 'Draft',
    };
    // recipient is an old column the dialog no longer fills; the table defaults it to "".
    const row: SponsorCompTicket = { ...sponsorCompTicketData(ticket, null), recipient: '', createdAt: new Date() };
    expect(row.notes).toBeNull();
    expect(toSponsorCompTicket(row)).toEqual(ticket);
  });
});

describe('Settings page profile', () => {
  const profile: Profile = {
    id: newId(),
    email: 'signin@example.com',
    fullName: null,
    role: 'staff',
    sponsorId: null,
    authUserId: null,
    contactEmail: null,
    avatarUrl: null,
    createdAt: new Date(),
  };

  it('shows the sign-in email until a display email is saved', () => {
    expect(toProfileSettings(profile)).toEqual({ username: '', email: 'signin@example.com', photo: '' });
    expect(toProfileSettings({ ...profile, contactEmail: 'me@example.com' }).email).toBe('me@example.com');
  });

  it('never writes the sign-in email', () => {
    const data = profileSettingsData({ username: ' Sam ', email: 'me@example.com', photo: '' });
    expect(data).toEqual({ fullName: 'Sam', contactEmail: 'me@example.com', avatarUrl: null });
    expect(data).not.toHaveProperty('email');
  });
});
