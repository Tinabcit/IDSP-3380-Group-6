# How the app fits together

A quick guide to where things are and how they connect.
Arrow `->` means "uses / shows". Every function also has a comment in its own file.

## 1. Quick glossary

| Word | Meaning here |
| --- | --- |
| **Page** | A file in `app/`. One page = one web address (URL). |
| **Component** | A reusable piece of screen (a button, a calendar, a form). |
| **Hook** | A function that starts with `use...` and gives a component some data or behaviour. |
| **Store** | The place where ALL the app data lives (`hooks/use-planner-store.ts`). |
| **Provider** | Shares the store with every component (`planner-provider.tsx`). |
| **Task** | A to-do item with a due date. |
| **Contract** | A sponsorship deal. Has payments. |
| **Pillar** | A focus area of the chamber. Each event belongs to one. |

## 2. The 30-second version

```text
 Supabase database  <- lib/db/actions.ts (server actions) -> planner-repo.ts (Prisma)
        ^   |
        |   v
 [1] Store          hooks/use-planner-store.ts      holds + changes the data
        |
        v
 [2] Provider       components/app-shell/planner-provider.tsx    shares it
        |
        v
 [3] Pages          components/*/..-page.tsx        read it with usePlannerData()
        |
        v
 [4] Helpers        lib/planner/*                   filter, sort, dates, money
```

Three rules:

1. To **read** data, a page calls `usePlannerData()`.
2. To **change** data, call a store function like `addTask()`. Never change data anywhere else.
3. Small components (cards, rows, buttons) just **show** what their parent gives them.

## 3. Pages (URL -> file)

| URL | `app/` file | Main component |
| --- | --- | --- |
| `/` | `app/(landing)/page.tsx` | `LandingPage` (no sidebar; Sign Up, Login, Theme, Start now) |
| `/home` | `app/(app)/home/page.tsx` | `HomePage` (sidebar + task table) |
| `/calendar` | `app/(app)/calendar/page.tsx` | `PlannerApp` (calendar + to-do) |
| `/contracts` | `app/(app)/contracts/page.tsx` | `ContractsPage` |
| `/contracts/new` | `app/(app)/contracts/new/page.tsx` | `ContractForm` |
| `/contracts/:id` | `app/(app)/contracts/[id]/page.tsx` | `ContractDetail` |
| `/events` | `app/(app)/events/page.tsx` | `EventsPage` |
| `/partners` | `app/(app)/partners/page.tsx` | `PartnersPage` |

Every page is wrapped by `app/layout.tsx` (`PlannerProvider`, `ToastProvider`, and a script that applies the saved theme). Pages in the `(app)` group also get `AppShell` (sidebar, footer) from `app/(app)/layout.tsx`; the landing page does not.

Sign-in: `auth.ts` sets up Auth.js with Google, `app/api/auth/[...nextauth]/route.ts` serves its routes, and `proxy.ts` redirects signed-out visitors of app pages to `/`. Theme: `lib/theme.ts` (pure helpers, tested) and `components/landing/theme-menu.tsx` toggle the `dark` class on `<html>`.
Each page file also wraps its component in `DataGate`, which shows "Loading" until the data is ready.

## 4. Which component shows which (tree)

```text
app/layout.tsx
├─ PlannerProvider ........ planner-provider.tsx   (uses the store + today's date)
└─ AppShell ............... app-shell.tsx          (header, menu, footer)
   └─ the page:

   "/"  HomePage .......... components/home/home-page.tsx   (ONE component: sidebar, filters, table, paging; all parts are local functions)

   "/calendar"  PlannerApp  components/planner/planner-app.tsx
   ├─ FilterBar ........... filter-bar.tsx
   ├─ MonthHeader ......... month-header.tsx       (arrows plus month / year picker)
   ├─ MonthGrid ........... month-grid.tsx         (draws a DayCell for each day)
   ├─ DayPanel ............ day-panel.tsx
   │  └─ TaskItem ......... task-item.tsx           (also lists events with edit / delete)
   ├─ UpcomingPanel ....... upcoming-panel.tsx
   │  └─ TaskItem
   ├─ TaskFormDialog ...... task-form-dialog.tsx   (pop-up to add/edit a task)
   └─ EventFormDialog ..... components/events/event-form-dialog.tsx   (pop-up to add/edit an event)

   "/contracts"  ContractsPage ... components/contracts/contracts-page.tsx
   ├─ FilterBar (same one as the calendar)
   ├─ ContractCard ........ contract-card.tsx
   └─ ActivityList ........ activity-list.tsx

   "/contracts/new"  ContractForm ... contract-form.tsx

   "/contracts/:id"  ContractDetail . contract-detail.tsx
   ├─ ContractStatusBadge . (from contract-card.tsx)
   ├─ Checklist ........... (same file; payments)
   └─ ActivityList

   "/events"  EventsPage ... components/events/events-page.tsx
   ├─ FilterBar (same one)
   ├─ EventSection ........ (same file; Upcoming / Past)
   └─ EventFormDialog ..... event-form-dialog.tsx  (same pop-up the calendar uses)

   "/partners"  PartnersPage ... components/partners/partners-page.tsx
```

`components/ui/*` are basic building blocks (button, input, dropdown, pop-up, checkbox, badge...) used everywhere.

## 5. What each file imports (cheat sheet)

Read as: *file -> files it uses*.

### Pages (`app/`)

| File | Uses |
| --- | --- |
| `layout.tsx` | `app-shell`, `planner-provider`, `toast-provider` |
| every `page.tsx` | `planner-provider` (DataGate) + its main component (see section 3) |

### State and shell

| File | Uses |
| --- | --- |
| `hooks/use-planner-store.ts` | `planner-reducer`, `lib/db/actions`, `lib/planner/ids`, `types` |
| `hooks/planner-reducer.ts` | `types` (the pure reducer; every data change happens here) |
| `lib/db/actions.ts` | `auth`, `planner-repo`, `prisma` (server only; checks the session) |
| `lib/db/planner-repo.ts` | `mappers`, generated Prisma client (all queries) |
| `lib/db/mappers.ts` | `types`, `ids` (database rows <-> app types) |
| `hooks/use-today.ts` | `lib/planner/dates`, `types` |
| `components/app-shell/planner-provider.tsx` | `use-planner-store`, `use-today`, `lookups`, `types` |
| `components/app-shell/save-error-toast.tsx` | `planner-provider`, `toast-provider` (red toast when a save fails) |
| `components/app-shell/app-shell.tsx` | `planner-provider`, `toast-provider`, `reminder-toasts`, `overdue-bell` |
| `components/app-shell/toast-provider.tsx` | nothing (`useToast()` shows a toast top right) |
| `components/app-shell/overdue-bell.tsx` | `planner-provider`, `lib/planner/reminders` (header bell with overdue count and list) |
| `components/app-shell/reminder-toasts.tsx` | `planner-provider`, `toast-provider`, `lib/planner/reminders` |

### Home (`components/home/`)

| File | Uses |
| --- | --- |
| `home-page.tsx` | `planner-provider`, `toast-provider`, `lib/planner/home`, `selectors`, `dates`, `types`, `components/ui/*` |

### Calendar (`components/planner/`)

| File | Uses |
| --- | --- |
| `planner-app.tsx` | `planner-provider`, `event-form-dialog`, `dates`, `selectors`, `types`, + all 6 children below |
| `day-panel.tsx` | `dates`, `events`, `types`, `lookups`, `task-item` |
| `upcoming-panel.tsx` | `types`, `lookups`, `task-item` |
| `task-item.tsx` | `dates`, `selectors`, `types`, `lookups` |
| `month-grid.tsx` | `dates`, `events`, `selectors`, `types` |
| `month-header.tsx` | nothing from the app (month / year picker) |
| `filter-bar.tsx` | `selectors`, `types` |
| `task-form-dialog.tsx` | `dates`, `types` |
| `lookups.ts` | `types` |

### Contracts, events, partners

| File | Uses |
| --- | --- |
| `contracts-page.tsx` | `planner-provider`, `filter-bar`, `lib/planner/contracts`, `types`, `activity-list`, `contract-card` |
| `contract-card.tsx` | `lib/planner/contracts`, `dates`, `types`, `lookups` |
| `contract-detail.tsx` | `planner-provider`, `contracts`, `dates`, `types`, `activity-list`, `contract-card` |
| `contract-form.tsx` | `planner-provider`, `contracts`, `dates`, `types` |
| `activity-list.tsx` | `lookups`, `types` |
| `events-page.tsx` | `planner-provider`, `toast-provider`, `event-form-dialog`, `filter-bar`, `contracts`, `dates`, `types` |
| `event-form-dialog.tsx` | `planner-provider`, `events`, `types` (one add / edit pop-up for the calendar and Events page) |
| `partners-page.tsx` | `planner-provider`, `toast-provider`, `sponsor-form-dialog`, `contracts`, `sponsors` |
| `sponsor-form-dialog.tsx` | `sponsors`, `types`, `components/ui/*` (the Sponsor Information pop up: Save makes a draft, Publish makes it active) |

### Helpers (`lib/`)

| File | What it does | Uses |
| --- | --- | --- |
| `types.ts` | Defines the shape of all the data | nothing |
| `dates.ts` | Date helpers ("Mar 7", "Tomorrow", month grid) | `types` |
| `events.ts` | Event categories and colours, time text, sort order, checks for the event form | `types` |
| `sponsors.ts` | Sponsor levels, default to do list, draft check, checks for the sponsor form | `types` |
| `selectors.ts` | Filter / sort tasks and events, count tasks per day | `dates`, `types` |
| `contracts.ts` | Money, due dates, filter / sort / group contracts | `dates`, `types` |
| `home.ts` | Paging, search, due-date sort, sidebar event groups and labels for the home page | `dates`, `types` |
| `reminders.ts` | Which tasks are due in 1-2 days or overdue, and the reminder text | `dates`, `types` |
| `ids.ts` | `newId()` and `isUuid()` (the database uses uuid ids) | nothing |
| `mock-data.ts` | Demo pillars, partners, staff, events, tasks (loaded by `npm run db:seed`; also used in tests) | `dates`, `types` |
| `mock-contracts.ts` | Demo contracts and history (loaded by `npm run db:seed`) | `dates`, `types` |
| `lib/db/demo-seed.ts` | Turns the demo data into fixed UUIDs and writes it (run by `prisma/seed.ts`) | `mock-data`, `mock-contracts`, `planner-repo` |
| `utils.ts` | `cn()` joins CSS class names | nothing |

## 6. The data (what links to what)

```text
Contract  -> has many payments       (PaymentInstalment)
          -> belongs to one Sponsor, and (optionally) one Event

Task      -> belongs to one staff member (assignee)
          -> optionally linked to an Event, a Sponsor, a Contract
          -> has an optional priority (low / medium / high)

Event     -> belongs to one Pillar
          -> has a type (signature / series / oneOff), optional start / end time and description
```

**Contracts and tasks stay in sync** (the code is in the reducer in `hooks/planner-reducer.ts`; the database does the same in `lib/db/planner-repo.ts`):

- Creating a contract creates a task for each unpaid payment. That is how they show up on the calendar.
- Ticking the task ticks the payment, and the other way round.
- Deleting a contract deletes its tasks.
- Deleting an event (`deleteEvent`) keeps its tasks and contracts but clears their `eventId`. Editing one uses `updateEvent`.

## 7. "I want to change..." (where to look)

| I want to... | Go to |
| --- | --- |
| Change the home page | `components/home/home-page.tsx` (look), `lib/planner/home.ts` (paging, search, labels) |
| Add a page to the menu | `NAV` list in `app-shell.tsx`, plus a new folder in `app/` |
| Change what data looks like | `lib/planner/types.ts` |
| Change how data is saved or edited | `hooks/use-planner-store.ts` |
| Change how something is saved | `lib/db/planner-repo.ts` (queries) and `hooks/use-planner-store.ts` (which action is called) |
| Change the demo / seed data | `mock-data.ts`, `mock-contracts.ts`, then `npm run db:seed` |
| Change a database table | new SQL in `supabase/migrations/`, then `prisma/schema.prisma` and `lib/db/mappers.ts` |
| Change the calendar's look or keyboard keys | `components/planner/month-grid.tsx` |
| Change how filtering works | `selectors.ts` (tasks, events), `lib/planner/contracts.ts` (contracts) |
| Add a field to the event form | `components/events/event-form-dialog.tsx`, `lib/planner/events.ts` (checks) and `types.ts` |
| Change event categories, colours or time text | `lib/planner/events.ts` |
| Add a field to the task form | `components/planner/task-form-dialog.tsx` (and `types.ts`) |
| Change the new-contract form | `components/contracts/contract-form.tsx` |
| Change how dates are written | `lib/planner/dates.ts` |
| Change colours, buttons, badges | `components/ui/*` and `app/globals.css` |

## 8. Tests

Run `npm test`. Tests sit next to the code they check (`*.test.ts`): `lib/planner/dates`, `selectors`, `contracts`, `reminders`, `events`, `home`, the store's `reducer` (`hooks/planner-reducer.ts`) in `hooks/use-planner-store.test.ts`, and `lib/db/planner-repo.db.test.ts`, which runs the real queries only when `TEST_DATABASE_URL` points at a throwaway database. The reducer is exported so the contract <-> task sync can be tested without a browser.
