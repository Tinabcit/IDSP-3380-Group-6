# Tu-Do: claims we can back up

Only claims listed here may appear in marketing copy. Anything else is `[PLACEHOLDER]` until it has a source.

## Product features (source: the app itself, this repository)

Each one can be checked in the running app. Describe them as they work today.

| Claim | Source |
|---|---|
| You can upload a contract file (PDF or Word) to start a new contract. | `/contracts/new`, `components/contracts/contract-form.tsx` |
| Tu-Do fills in the partner, event, amount and payment schedule for you to check. (Read from the file's text with simple pattern rules, in the browser. It can miss unusual wording and cannot read scanned PDFs: do not call it AI.) | `readContractText` in `lib/planner/contract-reader.ts` |
| Every unpaid payment becomes a task on the calendar automatically. | `addContract` in `hooks/use-planner-store.ts` |
| Ticking a payment on the contract also ticks its task, and the other way round. | `toggleContractItem` / `toggleTask` in `hooks/use-planner-store.ts` |
| Each contract shows a history of who changed what. | Contract page, `components/contracts/activity-list.tsx` |
| Expiration and renewal dates show up as reminders on the Contracts page. | `components/contracts/contracts-page.tsx` |
| Tasks can be edited in place and save automatically. | `components/TaskDetails.tsx` |
| Works on phone, laptop and desktop. | README.md feature table; responsive layout |

## Customer needs (source: Sept. 28 client meet and greet, recorded in README.md and docs/DISCOVERY.md)

These are what the client told us, not results. Use them to describe the problem, not as proof Tu-Do works.

| Need | Client priority (1 to 5) | Source |
|---|---|---|
| Effortless contract entry | 5 | README.md feature table |
| Easy navigation for short-term interns | 5 | README.md feature table |
| Trust and transparency (who changed what) | 5 | README.md feature table |
| Less risk of losing data | 2 to 3 | docs/DISCOVERY.md |
| Reporting | 1 | docs/DISCOVERY.md |

## Metrics

None yet. The KPIs in docs/DISCOVERY.md (time to enter a contract, share of payments that become reminders) are still TODO. Use `[PLACEHOLDER]`.

## Customers who agreed to be named

None yet. Use `[PLACEHOLDER]`.

## Testimonials

None yet. User research findings are not collected (docs/USER_RESEARCH.md). Use `[PLACEHOLDER]`.

## Pricing

None set. Use `[PLACEHOLDER]`.
