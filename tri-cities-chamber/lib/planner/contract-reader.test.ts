import { describe, expect, it } from 'vitest';

import {
  cleanText,
  compTicketSummary,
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
      'Send 8 comp tickets: Business Excellence Gala',
      'Get logo files from the partner',
      "Reserve the partner's table or booth",
      'Recognize the partner online and in newsletters',
    ]);
    expect(result.tasks[1].dueDate).toBe('2026-03-31');
    expect(result.tasks[2].dueDate).toBeNull();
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

  it('lists how many comp tickets go to each event', () => {
    expect(r.compTickets).toEqual([
      { event: 'Business Excellence Awards gala', count: 2, vip: 0, unit: 'tickets', dueDate: '2027-04-01' },
      { event: 'Economic Summit', count: 2, vip: 0, unit: 'tickets', dueDate: '2027-05-01' },
      { event: 'Chamber Holiday Lunch', count: 2, vip: 0, unit: 'tickets', dueDate: '2026-12-01' },
      { event: 'Holiday Luncheon', count: 4, vip: 4, unit: 'tickets', dueDate: null },
      { event: 'Golf Classic', count: 8, vip: 0, unit: 'entries', dueDate: null },
    ]);
  });

  it('says the partner and count in each comp ticket task', () => {
    const task = r.tasks.find((t) => t.title.includes('Economic Summit'));
    expect(task?.description).toMatch(/^Fraser Dairy Co\. gets 2 complimentary tickets for Economic Summit\./);
  });

  it('still finds the other benefits as tasks, without mistaking "annual report" style lines', () => {
    const titles = r.tasks.map((t) => t.title);
    expect(titles).toContain('Announce the partnership in the media');
    expect(titles).toContain('Send the partner\'s email to members');
    expect(titles).toContain("Plan the partner's speaking spot");
    expect(titles).not.toContain('Send the partner a post-event report');
  });
});

describe('cleanText', () => {
  it('puts back "ti" and "tt" that Google Docs PDFs lose as blank characters', () => {
    expect(cleanText('Tri-Ci\u0000es \u0000ckets newsle\u0000ers le\u0000ers mee\u0000ngs')).toBe(
      'Tri-Cities tickets newsletters letters meetings'
    );
  });

  it('spells out ligature characters like fi and fl', () => {
    expect(cleanText('of\uFB01ce \uFB02yer')).toBe('office flyer');
  });
});

/**
 * An older pillar proposal laid out like the Chamber's 2024 ones (made-up
 * partner, no contact details). It was exported from Google Docs, so every
 * "ti" comes out as a blank character, and the ticket list has events that
 * happen several times a year.
 */
const OLDER_PROPOSAL = [
  'Tri-Ci\u0000es Chamber',
  'Pillar Partnership Proposal',
  'August 12, 2024',
  'Coastal Bank Pillar Partner Benefits & Recogni\u0000on',
  '2. IN-PERSON PROFILE',
  'AND ACCESS',
  '\u25CF Two complimentary \u0000ckets with preferred sea\u0000ng to',
  'Chamber events:',
  '\u25CB Sept: Mayors\u2019 BBQ, 200 people',
  '\u25CB Oct: Small Business Showcase, 500+ people*',
  '\u25CB April: Business Excellence Awards gala, 420 ppl.**',
  '\u25CB Morning Schmooze, 4x/year, 50 people ea.**',
  '\u25CB Women in Business events, 4x/year',
  '*Business Showcase tradeshow is free for a\u0000endees.',
  'TOTAL ANNUAL VALUE:',
  'COASTAL BANK\u2019s INVESTMENT YEAR ONE:',
  '$41,000',
  '+GST',
  '$20,000',
  '+GST',
  'This sponsorship opportunity is available for annual renewal with a preferred five-year commitment.',
  'Total Program Valua\u0000on = $41,000 + GST for 2024. Investment = $20,000 + GST for year one.',
  'This proposal is dated',
  'August 12, 2024 and is valid for 60 days.',
].join('\n');

describe('readContractText: older proposal from Google Docs', () => {
  const r = readContractText(OLDER_PROPOSAL, [], [], 'proposal.pdf', '2024-08-20');

  it('reads the comp ticket list even though every "ti" was lost', () => {
    expect(r.compTickets).toEqual([
      { event: 'Mayors\u2019 BBQ', count: 2, vip: 0, unit: 'tickets', dueDate: '2024-09-01' },
      { event: 'Small Business Showcase', count: 2, vip: 0, unit: 'tickets', dueDate: '2024-10-01' },
      { event: 'Business Excellence Awards gala', count: 2, vip: 0, unit: 'tickets', dueDate: '2025-04-01' },
      { event: 'Morning Schmooze', count: 2, vip: 0, unit: 'tickets', dueDate: null, timesPerYear: 4 },
      { event: 'Women in Business events', count: 2, vip: 0, unit: 'tickets', dueDate: null, timesPerYear: 4 },
    ]);
  });

  it('says the count each time for events that repeat, and counts them all in the total', () => {
    expect(compTicketSummary(r.compTickets)).toBe(
      'Comp tickets from the contract:\n' +
        '- Mayors\u2019 BBQ: 2 tickets\n' +
        '- Small Business Showcase: 2 tickets\n' +
        '- Business Excellence Awards gala: 2 tickets\n' +
        '- Morning Schmooze: 2 tickets each time (4 times a year)\n' +
        '- Women in Business events: 2 tickets each time (4 times a year)\n' +
        'Total: 22 tickets a year'
    );
    expect(r.tasks.map((t) => t.title)).toContain('Send 2 comp tickets each time (4 times a year): Morning Schmooze');
  });

  it('uses "Investment = $20,000", not the valuation that sits next to a heading', () => {
    expect(r.totalAmount).toBe(20000);
    expect(r.partnerName).toBe('Coastal Bank');
    expect(r.signedDate).toBe('2024-08-12');
  });
});

describe('comp tickets: different ways of writing them', () => {
  /** The comp tickets found in a bit of text, as "event: count" strings. */
  const found = (text: string, appEvents: ChamberEvent[] = []) =>
    readContractText(text, [], appEvents, 'x.pdf', '2026-01-01').compTickets.map(
      (t) => `${t.event}: ${t.count} ${t.unit}${t.vip ? ` (${t.vip} VIP)` : ''}`
    );

  it.each([
    ['the count in the middle of a sentence', 'The Sponsor will receive four (4) complimentary tickets to the Spring Gala.', ['Spring Gala: 4 tickets']],
    ['"comp tickets for"', 'Includes 6 comp tickets for the Golf Classic.', ['Golf Classic: 6 tickets']],
    ['the event before the count', 'Spring Gala: 2 complimentary tickets', ['Spring Gala: 2 tickets']],
    ['"a pair of tickets to each"', 'A pair of tickets to each Morning Schmooze.', ['Morning Schmooze: 2 tickets']],
    ['a plain list with "(2 each)"', 'Complimentary tickets (2 each) to:\n- Spring Gala\n- Golf Classic', ['Spring Gala: 2 tickets', 'Golf Classic: 2 tickets']],
    ['a table of eight', 'One table of eight at the Business Excellence Awards.', ['Business Excellence Awards: 8 tickets']],
    ['a golf foursome', 'One complimentary golf foursome at the Golf Classic.', ['Golf Classic: 4 entries']],
    ['admission for guests', 'The Chamber shall provide the Sponsor with complimentary admission for two (2) guests to the Annual General Meeting.', ['Annual General Meeting: 2 tickets']],
    ['a sentence split over two lines', 'The Sponsor will receive four (4)\ncomplimentary tickets to the Spring Gala.', ['Spring Gala: 4 tickets']],
    ['two events in one sentence', '2 complimentary tickets to the Spring Gala and 4 VIP tickets to the Golf Classic.', ['Spring Gala: 2 tickets', 'Golf Classic: 4 tickets (4 VIP)']],
  ])('reads %s', (_name, text, expected) => {
    expect(found(text)).toEqual(expected);
  });

  it('does not run into the price column of a table on the next line', () => {
    expect(found('\u25CF 3 VIP Tickets to the launch party\n$00\nannually\n+GST')).toEqual(['launch party: 3 tickets (3 VIP)']);
  });

  it('does not count "a table of eight seats" twice', () => {
    expect(found('One table of eight seats at the Spring Gala.')).toEqual(['Spring Gala: 8 tickets']);
  });

  it('ignores ticket words without a count', () => {
    expect(found('Member pricing for additional event tickets (two are complimentary, as noted above). All other events are ticketed.')).toEqual([]);
  });

  it('uses the name and date of a matching event already in the app', () => {
    const r = readContractText('2 complimentary tickets to the Business Excellence Gala.', [], events, 'x.pdf', '2026-01-01');
    expect(r.compTickets).toEqual([{ event: 'Business Excellence Gala', count: 2, vip: 0, unit: 'tickets', dueDate: '2026-05-01' }]);
  });

  it('flags a contract that mentions complimentary tickets it could not count', () => {
    expect(readContractText('The Sponsor receives complimentary tickets to all signature events.', [], []).ticketsNeedCheck).toBe(true);
    expect(readContractText('2 complimentary tickets to the Spring Gala.', [], []).ticketsNeedCheck).toBe(false);
    expect(readContractText('No tickets here, just logos.', [], []).ticketsNeedCheck).toBe(false);
  });
});

describe('comp tickets', () => {
  it('adds up tickets for the same event written twice', () => {
    const r = readContractText(
      '2 complimentary tickets to the Spring Gala.\n4 VIP tickets to the Spring Gala.\nInvestment = $5,000.',
      [],
      []
    );
    expect(r.compTickets).toEqual([{ event: 'Spring Gala', count: 6, vip: 4, unit: 'tickets', dueDate: null }]);
  });

  it('writes a plain summary with the count for every event and a total', () => {
    expect(
      compTicketSummary([
        { event: 'Economic Summit', count: 2, vip: 0, unit: 'tickets', dueDate: '2027-05-01' },
        { event: 'Holiday Luncheon', count: 4, vip: 4, unit: 'tickets', dueDate: null },
        { event: 'Golf Classic', count: 8, vip: 0, unit: 'entries', dueDate: null },
      ])
    ).toBe(
      'Comp tickets from the contract:\n' +
        '- Economic Summit: 2 tickets\n' +
        '- Holiday Luncheon: 4 tickets (4 VIP)\n' +
        '- Golf Classic: 8 entries\n' +
        'Total: 6 tickets and 8 entries'
    );
    expect(compTicketSummary([])).toBe('');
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
    compTickets: [],
    ticketsNeedCheck: false,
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
