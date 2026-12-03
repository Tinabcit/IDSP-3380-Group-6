# Implementation Plan: Tri-Cities Chamber Contracts, Events and Reminders (MVP)

Phases 1-3 were reconstructed from git history. Several phases can be open at once: one phase = one branch = one person. Each phase's `Branch:` line names the branch that does it, and `/done` on that branch ticks only that phase's boxes.

## Phase 1 — Scaffold and calendar/to-do (commits e441972, 0bbaf85)

- [x] Generate Next.js project (App Router, TypeScript, Tailwind, shadcn/ui)
- [x] Domain types, mock data, date helpers, selectors
- [x] Planner store with localStorage and PlannerProvider
- [x] Month calendar with filters, to-do list, task form dialog

## Phase 2 — Contracts, events, partners (commit 19e16be)

- [x] Contract types, mock contracts, filter/sort/group helpers
- [x] /contracts list, /contracts/new form, /contracts/[id] detail with history
- [x] Contract payments and deliverables mirrored as tasks
- [x] /events and /partners pages
- [x] Navigation bar, "Signed in as" switcher, "Coming up" panel and JSON backup button

## Phase 3 — Documentation and document reader prototype

- [x] Plain-language comments on every ts/tsx file, and ARCHITECTURE.md (commit 664fb91)
- [x] Document reader sandbox prototype in /sandbox/document-reader (PR #1)

## Phase 4 — AI workflow and test foundation

Branch: features/ai-workflow-setup

- [x] CLAUDE.md, .claude/skills (sync, plan (now /phase), done, landed), docs/ discovery set
- [x] Vitest, `npm test` script, tests for dates, selectors, contracts and the store reducer
- [x] Agents in .claude/agents, permissions in .claude/settings.json, .env in .gitignore
- [x] README.md gains an `npm test` line and a "Docs and AI workflow" section; ARCHITECTURE.md gains section 8, Tests
- [x] Keep docs current per PR: /done runs the docs-updater agent, PR template added
- [x] docs/TEAM_QUICKSTART.md: one-page command guide for teammates
- [x] docs/DISCOVERY.md, USER_RESEARCH.md and COMPETITIVE_MATRIX.md created; open questions marked TODO for the client

## Phase 5 - Toast notifications

Branch: features/toastNotification

- [x] Add toast notifications that confirm actions such as creating calendar items and contracts
- [x] When a calendar item is due in 1-2 days, show a reminder toast in the top right corner with a bell icon
- [x] Add a bell icon in the top right corner of the home page that lists all overdue items; clicking one opens it, or "View all" opens the full overdue list

## Phase 6 - Calendar fixes, optimization and events

Branch: feature/calendar-events

- [x] Event model: add startTime, endTime, description and category to ChamberEvent (lib/planner/types.ts); update the seed in mock-data.ts; new fields are optional, so saved data keeps working and the storage key is unchanged
- [x] Store: updateEvent and deleteEvent (reducer cases, hook functions, activity log); deleting an event clears eventId on linked tasks and contracts; tests in hooks/use-planner-store.test.ts
- [x] Pure helpers in lib/planner: time parse/format/sort, eventsOnDate sorted by time, ?date= validation; tests first
- [x] Month/year picker in MonthHeader alongside prev/next
- [x] Extract NewEventForm into a shared create/edit EventFormDialog, reused by /events
- [x] Calendar: "Add event" button, DayPanel list with edit and delete (AlertDialog confirm), click a day to see its events
- [x] Day cells: event chips with category colour and badge; keep the "+N more" overflow
- [x] Toast on event create, update and delete
- [x] Empty state for months with no events; loading state while data hydrates (no fetching in the MVP)
- [x] Year boundary and timezone edge cases (Dec/Jan navigation, multi-day events across year end); tests for getMonthGrid, toISODate, fromISODate

## Phase 7 - Home page design

Branch: feature/homepage

- [x] Build the home page from the design mockup: one component (components/home/home-page.tsx), helpers in lib/planner/home.ts with tests, calendar moved to /calendar

## Phase 8 - Sponsor pop-up

Branch: feature/sponsorPopUp

- [x] Build the sponsor pop-up from the design mockup with shadcn components, placed where it fits the app's structure. Built as components/partners/sponsor-form-dialog.tsx, opened from /partners (New sponsor, Edit); helpers and tests in lib/planner/sponsors.ts

## Phase 9 - Landing page

Branch: feature/landingPage

- [x] Build the landing page at "/" from the design mockup: Tu-Do header, Sign Up, Login, Theme menu (Default/Light/Dark, shadcn DropdownMenu), hero with "Start now". Home page moves to /home; app pages move into the (app) route group
- [x] Theme helpers with tests in lib/theme.ts; dark colours in globals.css; saved theme applied before paint
- [x] Google sign-in with Auth.js (Sign Up and Login run the same flow), signed-out visitors of app pages redirected to "/" by proxy.ts, .env.example added
- [x] Create the Google OAuth client and fill .env.local (steps in README); then check sign-in end to end

## Phase 10 - Add Events

Branch: features/add-events

- [x] Build the Add Event screens from the design mockups
- [x] Add an "Add Event" button to the sidebar
- [x] Fix the calendar section showing duplicate "Add event" and "Add task" buttons
- [x] Show an error when a required field is left empty
- [x] If an upload fails, show "Upload failed. Try again" with a retry button, an X to cancel and a + to add the file again
- [x] While a file uploads, show a progress circle with the upload percentage
- [x] When the upload finishes, show a green check

## Phase 11 - Avatar icon in the sidebar

Branch: feature/AvatarIconSideBar

- [x] Build the sidebar avatar footer from the design mockup with shadcn components
- [x] Show the name of the person signed in with Google instead of a hard-coded name; visitors who are not signed in see "Unknown user" with "unknown@..."

## Phase 12 - Calendar day details

Branch: feature/CalenderDayDetails

- [x] Build the day details pop-up from the design mockup in the Calendar section
- [x] Show times in the user's local timezone

## Backlog (not a phase yet — /phase turns these into the next phase)

From the README "Not built yet" list: real file storage, AI contract reading (a free pattern-rule reader is in place), email or push notifications, contract comparison, permissions, and a backend for the planner data (it lives in the browser today). Google sign-in works, but signed-in accounts are not linked to planner staff yet. A comp-ticket field on contracts and events is also still on the backlog.

Also: fill the TODO lines in docs/DISCOVERY.md and COMPETITIVE_MATRIX.md with the client and team. Test gaps found in the Phase 4 review: tasks built in addContract, readStorage, reducer cases setUser/addSponsor/addEvent, most of lib/planner/dates.ts, and updateTask writing history for an unknown id.

The design mockups these phases were built from are not included in this repository.
