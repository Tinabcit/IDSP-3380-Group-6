import { describe, expect, it } from 'vitest';

import {
  findAmounts,
  findDates,
  foundNothing,
  readContractText,
  splitSentences,
  toContractGuess,
  type ReaderResult,
} from './contract-reader';
import type { ChamberEvent, Sponsor } from './types';

const TODAY = '2026-03-01';

const sponsors: Sponsor[] = [
  { id: 'sp-rbc', name: 'RBC Royal Bank' },
  { id: 'sp-bcit', name: 'BCIT' },
] as Sponsor[];

const events: ChamberEvent[] = [
  { id: 'e-gala', name: 'Business Excellence Gala', startDate: '2026-05-01', endDate: '2026-05-01', pillarId: 'p', isSignature: true },
];

/** A short, typical sponsorship agreement, written the way contracts usually are. */
const CONTRACT = `SPONSORSHIP AGREEMENT
This agreement is entered into on February 20, 2026 between the Chamber and RBC Royal Bank (the "Sponsor").
The Sponsor agrees to sponsor the Business Excellence Gala at the Gold level.
The total sponsorship fee is $10,000.00.
A deposit of $5,000 is due on March 15, 2026.
The remaining balance of $5,000 is payable by April 10, 2026.
The Sponsor will provide high-resolution logo files by March 31, 2026.
The Chamber will reserve one table of eight for the Sponsor.
The Chamber will recognize the Sponsor on social media and in the monthly newsletter.
This agreement expires on February 20, 2027 and may be renewed by January 15, 2027.`;

describe('findDates', () => {
  it('reads the common ways contracts write dates', () => {
    expect(findDates('Due March 15, 2026, or 15 April 2026, or 2026-05-01, or 06/30/2026.')).toEqual([
      '2026-03-15',
      '2026-04-15',
      '2026-05-01',
      '2026-06-30',
    ]);
  });

  it('reads day/month when the first number is over 12, and skips days that do not exist', () => {
    expect(findDates('Paid 25/12/2026. Not February 30, 2026.')).toEqual(['2026-12-25']);
  });
});

describe('findAmounts', () => {
  it('reads dollar amounts with commas, cents and currency words', () => {
    expect(findAmounts('$10,000.00 then $2,500 then CAD 1,000 then 750 dollars')).toEqual([10000, 2500, 1000, 750]);
  });

  it('ignores plain numbers that are not money', () => {
    expect(findAmounts('one table of 8 for 2026')).toEqual([]);
  });
});

describe('splitSentences', () => {
  it('splits on full stops and new lines without breaking amounts like $5,000.00', () => {
    expect(splitSentences('Pay $5,000.00 now. Then more.\nNext line')).toEqual(['Pay $5,000.00 now.', 'Then more.', 'Next line']);
  });
});

describe('readContractText', () => {
  const result = readContractText(CONTRACT, sponsors, events, 'gala.pdf');

  it('finds the title, partner, event and total', () => {
    expect(result.title).toBe('RBC Royal Bank - Sponsorship Agreement');
    expect(result.partnerName).toBe('RBC Royal Bank');
    expect(result.eventName).toBe('Business Excellence Gala');
    expect(result.totalAmount).toBe(10000);
  });

  it('finds each payment with its label, amount and due date', () => {
    expect(result.payments).toEqual([
      { label: 'Deposit', amount: 5000, dueDate: '2026-03-15' },
      { label: 'Balance', amount: 5000, dueDate: '2026-04-10' },
    ]);
  });

  it('finds the signed, expiration and renewal dates', () => {
    expect(result.signedDate).toBe('2026-02-20');
    expect(result.expirationDate).toBe('2027-02-20');
    expect(result.renewalDate).toBe('2027-01-15');
  });

  it('turns other obligations into tasks, with dates when given', () => {
    expect(result.tasks.map((t) => t.title)).toEqual([
      'Get logo files from the partner',
      "Reserve the partner's table or booth",
      'Recognize the partner online and in newsletters',
    ]);
    expect(result.tasks[0].dueDate).toBe('2026-03-31');
    expect(result.tasks[1].dueDate).toBeNull();
  });

  it('works out a payment written as a percentage of the total', () => {
    const r = readContractText('Total sponsorship fee: $8,000. A 25% deposit is due on June 1, 2026.', [], []);
    expect(r.payments).toEqual([{ label: 'Deposit', amount: 2000, dueDate: '2026-06-01' }]);
  });

  it('reads a partner and event written with labels when they are not in the app', () => {
    const r = readContractText('Sponsor: Coast Credit Union\nEvent: Spring Mixer\nTotal $500.', sponsors, events);
    expect(r.partnerName).toBe('Coast Credit Union');
    expect(r.eventName).toBe('Spring Mixer');
  });

  it('falls back to the file name for the title, and finds nothing in empty text', () => {
    const r = readContractText('', [], [], 'acme_golf-deal.pdf');
    expect(r.title).toBe('acme golf deal');
    expect(foundNothing(r)).toBe(true);
    expect(foundNothing(result)).toBe(false);
  });
});

/**
 * A pillar partnership proposal laid out like the Chamber's real ones (made-up
 * partner, no contact details): benefits table, comp-ticket list, an
 * "Investment" line and an effective date, but no payment schedule.
 */
const PROPOSAL = `Tri-Cities Chamber Pillar Partnership
Proposal prepared by:
January 9th, 2026
PILLAR PARTNERSHIP PROPOSAL
Fraser Dairy Co. Pillar Partner Benefits & Recognition
1. YEAR-ROUND
BRAND EXPOSURE
\u25CF Media announcement as Chamber's Pillar Partner.
\u25CF Fraser Dairy Co. logo featured on:
\u25CB screens and signage/banners at all Signature Events
$10,000
annually
+GST
2. IN-PERSON
PROFILE AND
ACCESS
\u25CF President or designate speaking opportunity once/year.
\u25CF Two complimentary tickets with preferred seating to the
following Chamber signature events:
\u25CB April: Business Excellence Awards gala, 400 ppl
\u25CB May: Economic Summit, 200 people
\u25CB Dec: Chamber Holiday Lunch, 300 people
3. COMMUNICATIONS
\u25CF Exclusive partner email to Chamber members twice annually, sent by Chamber.
5. Holiday Luncheon Your Pillar Partnership includes Co-Presenting Sponsor of the
Annual Holiday Luncheon.
\u25CF 4 VIP Tickets
6. Annual Golf Classic Your Pillar partnership includes your presenting sponsorship
\u25CF 8 entries to Golf Classic includes shared power cart,
8. CORPORATE
MEMBERSHIP
\u25CF All membership benefits, including member pricing for additional event
tickets (two are complimentary, as indicated in section 2), and more.
Consideration
This sponsorship opportunity is available for annual renewal with a preferred minimum three-year
commitment. Total Program Valuation = $57,325.00 + GST per year Investment = $20,000 + GST per year.
This proposal is dated
January 9th, 2026, is valid for 30 days, effective for June 24, 2026.`;

describe('readContractText: pillar partnership proposal', () => {
  const r = readContractText(PROPOSAL, sponsors, events, 'proposal.pdf', '2026-01-15');

  it('finds the partner and gives the title their name', () => {
    expect(r.partnerName).toBe('Fraser Dairy Co.');
    expect(r.title).toBe('Fraser Dairy Co. - Tri-Cities Chamber Pillar Partnership');
  });

  it('uses the investment, not the total valuation, as the amount', () => {
    expect(r.totalAmount).toBe(20000);
  });

  it('makes one annual payment due on the effective date when there is no schedule', () => {
    expect(r.payments).toEqual([{ label: 'Annual payment', amount: 20000, dueDate: '2026-06-24' }]);
  });

  it('reads the proposal date and sets renewal one year after the effective date', () => {
    expect(r.signedDate).toBe('2026-01-09');
    expect(r.renewalDate).toBe('2027-06-24');
  });

  it('turns every comp ticket line into a task, due at the start of that month after the effective date', () => {
    const tickets = r.tasks.filter((t) => t.title.includes('comp'));
    expect(tickets.map((t) => [t.title, t.dueDate])).toEqual([
      ['Send 2 comp tickets: Business Excellence Awards gala', '2027-04-01'],
      ['Send 2 comp tickets: Economic Summit', '2027-05-01'],
      ['Send 2 comp tickets: Chamber Holiday Lunch', '2026-12-01'],
      ['Send 4 VIP comp tickets: Holiday Luncheon', null],
      ['Send 8 comp entries: Golf Classic', null],
    ]);
  });

  it('still finds the other benefits as tasks, without mistaking "annual report" style lines', () => {
    const titles = r.tasks.map((t) => t.title);
    expect(titles).toContain('Announce the partnership in the media');
    expect(titles).toContain('Send the partner\'s email to members');
    expect(titles).toContain("Plan the partner's speaking spot");
    expect(titles).not.toContain('Send the partner a post-event report');
  });
});

describe('toContractGuess', () => {
  const read: ReaderResult = {
    title: 'Gala Gold Sponsorship',
    partnerName: 'rbc royal bank',
    eventName: 'Business Excellence Gala',
    totalAmount: 10000,
    signedDate: '2026-02-20',
    expirationDate: '2027-02-20',
    renewalDate: null,
    payments: [
      { label: 'Deposit', dueDate: '2026-03-15', amount: 5000 },
      { label: 'Balance', dueDate: null, amount: 5000 },
    ],
    tasks: [{ title: 'Send logo files', description: 'High-res logo for signage', dueDate: '2026-04-01' }],
  };
  const guess = toContractGuess(read, sponsors, events, TODAY);

  it('matches the partner and event to ones already in the app, ignoring case', () => {
    expect(guess.sponsorId).toBe('sp-rbc');
    expect(guess.newPartnerName).toBeUndefined();
    expect(guess.eventId).toBe('e-gala');
  });

  it('suggests a new partner when the name is not in the app', () => {
    const g = toContractGuess({ ...read, partnerName: 'Coast Credit Union' }, sponsors, events, TODAY);
    expect(g.sponsorId).toBeUndefined();
    expect(g.newPartnerName).toBe('Coast Credit Union');
  });

  it('keeps valid dates, drops invalid ones, and gives undated payments a date 30 days out', () => {
    expect(guess.signedDate).toBe('2026-02-20');
    expect(guess.renewalDate).toBeUndefined();
    expect(toContractGuess({ ...read, expirationDate: '2027-13-40' }, sponsors, events, TODAY).expirationDate).toBeUndefined();
    expect(guess.payments.map((p) => p.dueDate)).toEqual(['2026-03-15', '2026-03-31']);
  });

  it('uses the payment total when the contract has no total', () => {
    expect(toContractGuess({ ...read, totalAmount: null }, sponsors, events, TODAY).amount).toBe(10000);
  });

  it('gives undated tasks the event date when the event is known', () => {
    const g = toContractGuess({ ...read, tasks: [{ title: 'Reserve table', description: '', dueDate: null }] }, sponsors, events, TODAY);
    expect(g.tasks[0].dueDate).toBe('2026-05-01');
  });

  it('turns other obligations into proposed tasks for the review dialog', () => {
    expect(guess.tasks).toEqual([
      expect.objectContaining({
        title: 'Send logo files',
        description: 'High-res logo for signage',
        dueDate: '2026-04-01',
        sponsorName: 'RBC Royal Bank',
        eventName: 'Business Excellence Gala',
      }),
    ]);
  });
});
