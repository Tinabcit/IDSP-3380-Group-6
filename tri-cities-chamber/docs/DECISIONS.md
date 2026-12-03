# Decisions Log

Append-only. One entry per real architectural choice. Never rewrite or delete old entries.

The first five entries were reconstructed on 2026-10-07 from git history, README.md and ARCHITECTURE.md. Their "Alternatives considered" lines are inferred, not recorded at the time: confirm them with the team and correct them by adding a new entry.

## 2026-10-06 — Build a frontend-only MVP with mock data

Context: The Sept. 28 client meet and greet produced requirements, but there is no backend, budget or timeline for one yet.

Decision: Ship a frontend-only MVP with mock data and browser localStorage, so the client can react to something real (commit 0bbaf85).

Alternatives considered: Build a database and API first (rejected: slows feedback while requirements are still moving).

## 2026-10-06 — Next.js App Router with TypeScript, Tailwind and shadcn/ui

Context: Needed a working, deployable web starting point (create-next-app, commit e441972).

Decision: Next.js App Router, React, TypeScript, Tailwind 4, and Radix-based shadcn/ui primitives in components/ui.

Alternatives considered: Expo (rejected: the client needs phone, laptop and desktop browsers, and web covers all three).

## 2026-10-06 — One store behind a Provider; pages never change data directly

Context: Calendar, to-do, contracts, events and partners all share the same data.

Decision: hooks/use-planner-store.ts holds and changes all data, PlannerProvider shares it, and pages read it with usePlannerData().

Alternatives considered: Per-page state (rejected: data would drift between pages). A state library such as Zustand or Redux (rejected: more than the MVP needs).

## 2026-10-06 — Flat, id-referenced types that map onto future DB tables

Context: A real database is likely later.

Decision: Types in lib/planner/types.ts are flat and refer to each other by id (events, tasks, sponsors, contracts, payments, deliverables, activity). Swapping the store internals for database calls should not change the UI.

Alternatives considered: Nested objects (rejected: harder to map to tables).

## 2026-10-06 — Mirror contract payments and deliverables as tasks

Context: The client wants reminders on a calendar rather than more e-blasts.

Decision: Creating a contract creates a task per unpaid payment and unfinished deliverable (linked by contractItemId). Ticking either side updates the other, and deleting a contract deletes its tasks. Covered by tests in hooks/use-planner-store.test.ts.

Alternatives considered: A separate reminders list (rejected: duplicates the calendar and to-do).

## 2026-10-07 — Adopt the AI-assisted workflow (CLAUDE.md, docs/, skills, agents)

Context: The team follows the AI_Agent_Setup guide.

Decision: Add CLAUDE.md, .claude/skills (sync, plan, done, landed), .claude/agents, .claude/settings.json (Tier 2 permissions), Vitest for TDD, and the docs/ set. AGENTS.md is left untouched because next dev rewrites its Next.js block, and CLAUDE.md imports it.

Alternatives considered: Putting the workflow rules in AGENTS.md (rejected: it would be overwritten).

## 2026-10-07 — Shared Claude Code plugins: typescript-lsp only

Context: The shared root .claude/settings.json (f815fcb) enabled five plugins. This is a frontend-only MVP with no backend.

Decision: The shared settings enable only typescript-lsp. Any other plugin is enabled in a person's own .claude/settings.local.json.

Alternatives considered: Keeping all five in the shared file (rejected: supabase and vercel imply a backend we have not chosen).

## 2026-10-07 — Rename the /plan command to /phase

Context: The bare name /plan resolves to a Claude Code built-in command (plan mode), so our skill was only reachable as tri-cities-chamber:plan. Confirmed by a skill-tool test: `plan` was rejected as a UI command and `tri-cities-chamber:plan` loaded.

Decision: Rename the skill from /plan to /phase (folder .claude/skills/phase). Nothing else changes: it still reads docs/, writes the next phase to IMPLEMENTATION_PLAN.md and logs decisions in DECISIONS.md. /phase matched no built-in command, bundled skill or installed plugin in this session or in the Claude Code commands docs. Older entries above still say /plan; that was the name at the time.

Alternatives considered: Keeping /plan and typing tri-cities-chamber:plan (rejected: easy to mistype, and the plain /plan would silently start plan mode). Other names such as /design (rejected: the guide warns it collides with a built-in).

## 2026-10-07 — /phase records the branch name; /done uses it to pick scope

Context: /done decided Project scope from any unchecked plan item, and the plan always has unchecked items, so every run looked like Project.

Decision: /phase writes `Branch: <name>` under each new phase heading in IMPLEMENTATION_PLAN.md. /done picks Project scope only when a phase's Branch line matches the current branch. Older reconstructed phases have no Branch line because their branch names are not recorded.

Alternatives considered: Matching plan items by branch name or keywords (rejected: fragile). Always asking the user for the scope (rejected: slows small PRs).

## 2026-10-14 — Where we differ from the AI_Agent_Setup guide

Context: A review against the guide found three places where our workflow does something different from it.

Decision: (1) Quick scope opens a PR into dev instead of committing and pushing to main, because nobody commits to dev or main. (2) There is no CHANGELOG file. /done Standard fills a Changelog section in the PR description, so the merged PRs into dev are the changelog. (3) IMPLEMENTATION_PLAN.md keeps finished phases as history instead of being cleared after each feature. /landed still offers to archive it once every item is checked.

Alternatives considered: A CHANGELOG.md file that every PR appends to (rejected: PRs that run at the same time would conflict on it). Pushing small fixes straight to main, as the guide's Quick scope does (rejected: skips review, and the settings deny pushes to dev and main).

## 2026-10-14 — Several open phases at once, one per branch

Context: The plan said to add the next phase only when the current one is done. With four developers working at the same time, that forces everyone to wait, and if each person runs /phase on their own branch, the new phases land in the same spot of IMPLEMENTATION_PLAN.md and conflict.

Decision: Several phases can be open at once. One phase = one branch = one person, named on the phase's `Branch:` line. New phases are planned together on a small planning branch and merged into dev before coding starts. /phase may add more than one phase and asks for the branch name and owner when the phase is for another branch. Phases no longer contain a "merge this branch" item, because no PR can tick it before its own merge; the Phase 4 one was removed.

Alternatives considered: Keeping one phase at a time (rejected: blocks three of four people). Each person running /phase on their own branch (rejected: plan conflicts on every PR). One shared phase with items assigned to people (rejected: /done picks scope by branch, so several branches would match one phase).

## 2026-10-16 — Toasts built in-house, reminders shown once per task per day

Context: Phase 5 needs toast feedback after create/edit/delete actions and a bell-icon reminder for tasks due in 1-2 days. CLAUDE.md says to ask before adding dependencies.

Decision: Build a small ToastProvider/useToast (no new package) that draws toasts in the top right corner. ReminderToasts (in the app shell) shows a bell toast for each open task assigned to the signed-in person that is due tomorrow or in 2 days. Shown reminders are remembered in localStorage per day, so a refresh does not repeat them. Overdue and due-today tasks are not reminded (the calendar already highlights them).

Alternatives considered: The sonner package (rejected: new dependency needs team approval). A bell button with an unread list in the header (rejected: the phase asks for toasts).

## 2026-10-16 — Header bell lists all overdue tasks and links into the calendar

Context: Phase 5 asks for a bell in the top right of the home page that shows overdue items and takes the user to them.

Decision: A bell in the header (all pages) shows a red count of every open overdue task, for the whole team, matching the "Coming up" panel. Clicking a task opens "/?date=<due date>", which selects that day on the calendar. "View all overdue" opens "/#upcoming-heading", the Coming up list, where overdue tasks come first.

Alternatives considered: Only the signed-in person's overdue tasks (rejected: the demo user may have none and the panel is team-wide). A separate overdue page (rejected: more surface than the phase asks for).

## 2026-10-19 — Event CRUD lives in the store; no API routes; Figma item dropped

Context: Phase 6 first listed "API endpoints for CRUD on events" and "Match layout to Figma calendar design". The MVP is frontend-only, and no Figma file is in the repo.

Decision: Events are created, edited and deleted through updateEvent/deleteEvent in hooks/use-planner-store.ts, like every other record. No app/api routes are added. The Figma item is removed from Phase 6 until a design is supplied. The Branch line is feature/calendar-events, matching the working branch.

Alternatives considered: Next.js route handlers with server storage (rejected: needs a backend decision the team has not made). Keeping the Figma item with no file to work from (rejected: it cannot be checked off).

## 2026-10-20 — Home page is one component; calendar moves to /calendar

Context: Phase 7 asks for the TuDu home page from the Figma screenshot. The team plans to build many separate components later and merge them into one.

Decision: The whole home page (sidebar, filters, task table, pagination) is one component, components/home/home-page.tsx, with only small local helpers inside it; the pure logic lives in lib/planner/home.ts. It replaces "/", so the calendar moves to "/calendar" and the menu gains a Home link. The header bell links now point to /calendar. The sidebar uses real data: Repeat = signature events, One-off = other events, Archived = finished events. The data has no partner levels yet, so all partners sit under Pillar Partners and Annual / Program stay empty.

Alternatives considered: A new /home route next to the calendar (rejected: the design is the home page). Replacing AppShell with the sidebar (rejected: other pages still need the header and menu). Splitting into many files now (rejected: the team wants one component).

## 2026-10-26 — Sponsor pop up lives on /partners; Save is a draft, Publish is active

Context: Phase 8 asks for the Sponsor Information pop up from docs/sponsorPopUp.png. /partners is the only page that lists sponsors. The app has no backend, so "Publish" has no server meaning.

Decision: The pop up is components/partners/sponsor-form-dialog.tsx, opened from /partners with "New sponsor" and a per-card "Edit". Sponsor gains optional website, level, notes, status and todos (no localStorage key bump). Save stores the sponsor with status "draft" (shown with a Draft badge); Publish stores it as "active". The To Do List is a todos array on the sponsor, not calendar Tasks, so it needs no due date or assignee. A store action updateSponsor was added.

Alternatives considered: Publish identical to Save (rejected: the button would do nothing). Creating real Task records for the to do list (rejected: they require a due date and assignee the mockup does not collect).

## 2026-11-01 — Landing page at "/", Google sign-in with Auth.js, theme by class

Context: Phase 9 asks for the landing page from docs/landingPage.png with Sign Up, Login and a Theme menu. The team wants Google sign-in to validate people. This overrides the earlier "frontend-only, no backend" rule for sign-in only.

Decision: The landing page is "/" (route group app/(landing)); the task table home page moved to "/home" and every other app page sits in the app/(app) group, which alone gets AppShell. Sign-in uses next-auth v5 (Auth.js) with the Google provider and JWT sessions; there is no database. Google has no separate sign-up, so Sign Up and Login run the same flow. proxy.ts redirects signed-out visitors of app pages to "/". Secrets live only in .env.local (.env.example lists the names). Theme uses a "dark" class on <html>, set before paint from localStorage; "Default" follows the computer. Dependencies added: next-auth, @radix-ui/react-dropdown-menu. The planner data and the "Signed in as" demo user switcher are unchanged; linking Google accounts to planner users is not done. A type error in components/dashboard/cardInfo.tsx (already failing the build on main) was fixed so the build passes. AppShell is wrapped in Suspense because the sidebar reads the URL.

Alternatives considered: Landing at /landing (rejected: "/" is the front door). Buttons only, no route protection (rejected: sign-in would not validate anything). A hand-built theme dropdown (rejected: shadcn was requested).

## 2026-11-03 — Add Event is a full page at /events/new with a simulated PDF upload

Context: Phase 10 asks for the Add Event screens in docs/Events (upload card, required fields, sidebar button). Events were only added through a modal, and there is no file storage.

Decision: Adding an event is the page /events/new (the modal EventFormDialog stays for editing). All seven fields are required and show "Field Required" (validateEventForm in lib/planner/events.ts). Sponsor is free text with suggestions from existing sponsors, stored as sponsorName on the event. The PDF upload is simulated: a timer fakes progress, non-PDF or over 10 MB files fail, and only the file name is saved (state machine in lib/planner/upload.ts). The Figma has no pillar field, so new events use the first pillar. The duplicate Add event / Add task buttons were removed from the calendar day panel; the page header pair stays. Work branched from main because dev was 12 commits behind it.

Alternatives considered: Keep the modal (rejected: does not match the design). Pick sponsors from a dropdown only (rejected: new sponsors could not be typed).

## 2026-11-04 — shadcn components run on Base UI instead of Radix; more of the app uses them

Context: The team asked to take Radix UI out and use shadcn components throughout while keeping the current look. shadcn's default components are built on Radix; shadcn also supports Base UI as the underlying library.

Decision: All @radix-ui/* packages were removed and @base-ui/react (1.9.0) was added. The files in components/ui keep the same component names and Tailwind classes but are built on Base UI. Differences for callers: `asChild` is gone, use `render` instead (for a Next.js Link: `<Button render={<Link href="..." />} nativeButton={false}>`); every Select passes `items` (value/label pairs) so the closed dropdown shows the label, not the raw id; Select's onValueChange is never called with null; open/checked styling uses `data-[open]`, `data-[closed]` and `data-[checked]` instead of `data-[state=...]`; Label is a plain <label>. New shadcn components Card and Table were added and replace hand-made bordered boxes, the home task table, and raw buttons. Kept as native elements: the calendar day cells in month-grid (a keyboard grid, not buttons), the hidden file input in the contract form, the link-cards in contract-card, and dashed "nothing here" messages.

Alternatives considered: Keep shadcn on Radix and only add more shadcn components (rejected: Radix had to go).

## 2026-11-04 — Starter templates for Landing, Event detail and Complimentary Tickets

Context: A teammate who does not know TypeScript will build these three pages. The pages must stay TypeScript so they share data and types with the rest of the app.

Decision: Each page is a .tsx component with a folder for its parts (components/landing/sections, components/events/detail, components/tickets/parts). Every component starts with a "TYPES (already set up)" block declaring its props, so the teammate edits JSX and copies prop lines from docs/PAGE_STARTER_GUIDE.md. New routes: /events/[id] (event names on /events link to it) and /complimentary-tickets (sidebar "Comp Tickets", protected in proxy.ts). ComplimentaryTicket and ComplimentaryTicketInput were added to lib/planner/types.ts. Tickets are page state only for now, not saved in the planner store. The pages and parts are deliberately bare (heading, typed props, TODO comments, no styling) because students will build and style them; on the landing page only the working Sign Up / Login / Theme controls are kept, unstyled.

Alternatives considered: Plain .jsx files (rejected: no type checking where the pages meet shared data).

## 2026-11-04 — Starter pages are Landing and Dashboard only

Context: The scope changed: students will build only the Landing page and the Dashboard, not Event detail or Complimentary Tickets. This replaces the scope of the "Starter templates" entry above.

Decision: /events/[id], /complimentary-tickets, their components, the ComplimentaryTicket types, the sidebar "Comp Tickets" item and the event-name links on /events were removed. The Dashboard follows the same pattern as the Landing page: app/(app)/dashboard/page.tsx wraps components/dashboard/dashboard-page.tsx in DataGate, and parts live in components/dashboard/ (cardInfo.tsx is the bare starter, with its earlier styling removed). docs/PAGE_STARTER_GUIDE.md covers both pages.

Alternatives considered: Keeping the removed pages as unused starters (rejected: unused routes would confuse students).

## 2026-11-08 — Sidebar avatar footer reads the Google session on the server

Context: Phase 11 adds the shadcn-style avatar footer from docs/AvatarIcon.png. Nothing on the client knew who signed in with Google; the old "Signed in as" select is the planner staff switcher.

Decision: app/(app)/layout.tsx reads the session with auth() (after connection()) and passes a DisplayUser (getDisplayUser in lib/planner/user.ts) down by props to AppShell, AppSidebar and UserMenu. No SessionProvider. Without a session it shows "Unknown user" / "unknown@...". The staff switcher stays. Added shadcn Avatar (now on Base UI), plus DropdownMenuItem/Label/Separator. Sign in/out server actions live in components/app-shell/auth-actions.ts.

Alternatives considered: SessionProvider with useSession (rejected: extra client state, props are simpler). Replacing the staff switcher (rejected: it drives planner data).

## 2026-11-11 — Calendar day details pop-up: optional time and attendee fields, label-only timezone

Context: Phase 12 adds the day details pop-up from docs/CalendarDayDetailsPop-up.png. The mockup shows time ranges on activities and attendee counts on events, which tasks and events did not store, and says times are shown in the user's local timezone.

Decision: Task gets optional startTime/endTime and ChamberEvent gets optional attendees (all optional, so saved data still loads). The task form and edit-event form have matching inputs. Stored times stay zone-less "HH:mm" wall-clock values, so "local timezone" is a client-only GMT offset label plus the footer note; no UTC conversion. The pop-up is DayDetailsDialog, opened from a "Day details" button in the day panel (single click on a day still only selects it). Pure logic is in lib/planner/day-details.ts. Branched from main, like the previous phases.

Alternatives considered: Display only what already exists (rejected: the timetable and activity times would be empty). Store UTC instants (rejected: migrates saved data and forms for no gain in a single-timezone MVP).

## 2026-11-13 — App data moves from localStorage to the Supabase database

Context: The team wants the app to use the Supabase database instead of mock data saved in the browser. The tables already exist in Supabase (the earlier sandbox on dev-03-sandboxing-database-calls used an older version of them). The stack is Prisma + Supabase Postgres. The app should look and behave the same.

Decision: Only the store's internals change; usePlannerStore() keeps every function the components call. The reducer moved to hooks/planner-reducer.ts (pure, tested) and still updates the screen first; each change is then saved by a server action in lib/db/actions.ts, which checks the Google session and calls lib/db/planner-repo.ts (Prisma 7 with @prisma/adapter-pg). Multi-table writes and their history line run in one transaction. If a save fails, the store reloads from the database and shows an error toast. Row <-> app type conversion is in lib/db/mappers.ts. Mapping: contracts = sponsor_agreements (+ agreement_payments, agreement_deliverables), staff = profiles, history = activity_log, a task's contractItemId = payment_id or deliverable_id. Ids are now UUIDs (lib/planner/ids.ts). Pillars and staff come from the database; a profile (role "staff") is made on first Google sign-in, matched by email. Where the app had fields the database lacked, the database changed: supabase/migrations/0001_match_app_fields.sql adds events.attendees, tasks.start_time, tasks.end_time and widens the status/role/level/category checks. supabase/seed.sql adds the four pillars. Footer "Reset demo data" became "Reload data". Sign-in stays Google via Auth.js. Added dependencies: @prisma/client, @prisma/adapter-pg, pg, and (dev) prisma, @types/pg, dotenv.

Alternatives considered: Supabase JS client instead of Prisma (rejected: Prisma is the chosen ORM). Loading data in a server component and passing it down (rejected: PlannerProvider wraps the whole app including the landing page, and the store is client-side). Waiting for every save before updating the screen (rejected: makes the app feel slower than the browser version). Switching to Supabase Auth (rejected for this change: not needed to move the data; can be done separately).

## 2026-11-13 — Seed command for demo data

Context: With data in Supabase, a new or reset database starts empty, and the team wants one command to fill it with the demo data the app used to show.

Decision: `npm run db:seed` (Prisma's `npx prisma db seed`, set in prisma.config.ts, run with tsx) writes the pillars plus the demo data from lib/planner/mock-data.ts and mock-contracts.ts (restored for this; the app still does not import them). Each demo id becomes a fixed UUID (demoId in lib/db/demo-seed.ts), so running it again replaces the demo rows with fresh dates instead of duplicating them. It writes through planner-repo.ts, the same code the app uses. It stops with a clear message if migration 0001 has not been run. supabase/seed.sql stays for a real database that should only get the pillars. Added dev dependency: tsx.

Alternatives considered: A SQL seed file with the demo data (rejected: dates would not follow today and the data would be written a second way). Random ids on each run (rejected: re-running would add copies).

## 2026-11-17 — Event page and pop-up get the full field list from the mockups

Context: docs/EventPage.png (Add Event) and docs/EventPopUp.png (edit pop-up, plus Comp Tickets) show Picture, Description, Date of Event, Deadline, Priority, Labels, Reminders, Guests, Sponsors, Tickets and Location. The add page and edit dialog only had a few of them.

Decision: ChamberEvent gains optional picture, deadline, priority (P1 to P6), labels, reminders, guests, tickets and compTickets, so saved data still loads (no localStorage key bump). Both screens share components/events/event-sections.tsx (mini calendar, priority, chips, comp tickets). The Add Event page keeps its required fields and PDF upload flow; the edit pop-up adds Comp Tickets as an inline "issue" form rather than reusing GiveCompTicketsDialog, whose own fixed overlay does not work inside a Radix dialog. The picture is only a file name, like the PDF. The edit pop-up now keeps event fields it does not show (address, file name), which updateEvent used to drop.

Alternatives considered: UI-only controls with no saved data (rejected: edits would be lost). Opening GiveCompTicketsDialog from the pop-up (rejected: nested overlay and focus-trap problems).

## 2026-11-24 — Store the data main added after the Supabase move

Context: Merging main into feature/supabase-database brought in data that only lived in the browser: the event extras (picture, deadline, priority, labels, reminders, guests, tickets, comp tickets, all sponsor names), the Partners page "Give Comp Tickets" list (page state only, lost on reload) and the Settings page profile (localStorage).

Decision: supabase/migrations/0002_event_extras_comp_tickets_profile_settings.sql adds the event columns (lists as text[]), an event_comp_tickets table (replaced on each event save, like sponsor_todos), a sponsor_comp_tickets table (sponsor_id filled when the typed name matches a sponsor) and profiles.contact_email / avatar_url. Event extras go through the existing store and mappers, so no component changed. The Partners page swaps its useState for hooks/use-sponsor-comp-tickets.ts (same save-then-reload-on-error pattern as the store). The Settings page loads and saves the profile through server actions; the theme stays in localStorage. Settings never writes profiles.email, because sign-in finds the profile by that email. Server action body limit raised to 2 MB for the 1 MB profile picture.

Alternatives considered: jsonb for the event extras (rejected: arrays and a child table keep the values checkable and queryable). Putting Partners comp tickets in the planner store (rejected: would change the store, reducer and types for one page).

## 2026-11-27 — Simpler event screens after client user testing

Context: In user testing the client (staff who manage sponsorship contracts, not very tech savvy) found the event page hard to understand and redundant. The Add Event page and the calendar pop-up asked for different fields, and most fields added on 2026-11-17 (picture, deadline, priority, labels, reminders, guests, tickets, comp tickets) were saved but never shown anywhere; "Reminders" did nothing. Events were grouped three different ways (sidebar, Events page, calendar) and an event had no page of its own. The client said pillars mean nothing to them, and that their order of work is contract first, then tasks, then events.

Decision: One shared form (components/events/event-form-fields.tsx) is used by /events/new and the calendar pop-up: name and date required; last day, times, location, sponsors, type, expected attendees, signature event and description optional. The never-shown fields and their types and helpers were removed (old saved values are ignored and dropped on the next edit); event-sections.tsx was deleted. Form logic moved to lib/planner/events.ts (emptyEventForm, eventToForm, validateEventForm, formToEventInput). /events/[id] is back as an event page (sponsors with their contracts, money, open tasks, edit and delete), with its logic in lib/planner/event-detail.ts; this reverses the 2026-11-04 removal. Events are grouped Upcoming / Past everywhere (splitEvents now returns { upcoming, past }). Pillars are hidden from every screen (filter dropdown, "Group by pillar", names on cards); pillarId stays in the data and new events get the first pillar. Sponsors and the PDF upload stay on the event form. Comp tickets linked to sponsors and tasks are wanted later, not for the MVP.

Alternatives considered: Removing sponsors and the upload from the event form so sponsors come only from contracts (not chosen by the team for now). Removing pillarId from the data model (rejected: a larger migration for no visible gain).

## 2026-11-27 — Task details pop-up edits in place and auto-saves

Context: The Task Details pop-up on the Tasks page needed an "Edit Task" click before any field could change, had both a "Close" button and an X, and its "Save Task" only changed the pop-up's own copy, so edits were lost when it closed. It also showed made-up fields (free-text assignee, event names typed into the code, a priority the data did not have).

Decision: Every field is editable as soon as the pop-up opens and saves to the store through updateTask: dropdowns and the due date save on change, text boxes save when you click out of them or close the pop-up (so the activity log gets one entry per edit, not one per keystroke). A blank title or due date is never saved. Only the "Close" button remains (Escape and clicking outside also close). Task Description maps to the existing notes field, Assigned To lists the staff, Event lists the real events. Task gets a new optional priority ("low" | "medium" | "high"); old tasks show "Not set".

Alternatives considered: Saving on every keystroke (rejected: floods the activity log). Keeping a Save button and discarding unsaved changes on close (the user chose auto-save).

## 2026-11-27 — Deliverables removed from contracts

Context: The client does not track deliverables separately; anything a partner was promised can be a task. The Deliverables section on the New contract (upload) page and the Deliverables checklist on the contract page added steps without value.

Decision: Deliverables are removed everywhere: the Deliverable type and Contract.deliverables, the form section, the contract page checklist, the demo data, deliverable reminder tasks, next-due-date and summary logic, and the tests. Contracts now mirror only payments as tasks. The saved-data key moved from partner-calendar:v2 to v3, so browsers holding old data (with deliverable tasks) start again from the demo data.

Alternatives considered: Hiding deliverables in the UI but keeping them in the data (rejected: dead data and code paths). Keeping old saved data and stripping deliverables on load (rejected: extra migration code for a frontend-only MVP).

## 2026-11-27 — Sidebar groups events as Event Series / One-off again

Context: The 2026-11-27 "Simpler event screens" entry grouped events Upcoming / Past everywhere. The team prefers the sidebar to show what kind of event each one is.

Decision: The sidebar is back to three sections: Event Series (signature events not finished yet), One-off Events (other events not finished yet) and Archived Events (finished, collapsed by default), using groupSidebarEvents in lib/planner/tasks.ts. This partly reverses that entry: the Events page still groups Upcoming / Past with splitEvents.

Alternatives considered: Switching the Events page to Series / One-off as well (not requested for now).

## 2026-11-30 — Landing page sections use BEM CSS instead of Tailwind

Context: The landing page needed sections below the hero (problem and solution, demo video, demo steps, testimonial, closing CTA, FAQs). The team asked for BEM for this part.

Decision: components/landing/sections/landing-sections.tsx is styled only by components/landing/sections/landing-sections.css, with BEM class names that all start with "lp-" so the global stylesheet cannot clash with the rest of the app. Colours use the theme variables from app/globals.css so dark mode still works. The rest of the app keeps Tailwind. The demo video, demo clips and Nicole's testimonial are [PLACEHOLDER] until real content exists.

Alternatives considered: CSS Modules (rejected: they rename classes, which hides the BEM names). Tailwind like the rest of the app (rejected: the team asked for BEM here).

## 2026-11-30 — Event type is Signature / Series / One-off

Context: The "Type of event" dropdown offered Networking, Workshop, Meeting, Fundraiser and Other, and "Signature event" was a separate checkbox. The team groups events by signature, series and one-off instead.

Decision: EventCategory is now "signature" | "series" | "oneOff", and the dropdown shows Signature event, Event series and One-off event. The Signature checkbox is gone: saving a "signature" type sets isSignature, so the existing signature highlighting and filter keep working. categoryOf reads old saved events safely (isSignature means signature, an old category means one-off). The sidebar shows Signature Events, Event Series, One-off Events and Archived Events. The demo events now have these types, and the saved-data key moved to partner-calendar:v4 so browsers load the new demo data. This updates the sidebar part of the earlier 2026-11-27 Event Series / One-off entry, where Event Series meant signature events.

Alternatives considered: Removing isSignature and reading the type everywhere (rejected for now: touches many calendar and filter files for no visible change). Keeping the old categories as a second dropdown (not requested).

## 2026-11-30 — Events page groups by event type; vite added for tests

Context: After event types became Signature / Series / One-off, the Events page still grouped Upcoming / Past. Separately, npm test failed because vitest 5 needs vite installed.

Decision: The Events page now uses groupSidebarEvents, the same as the sidebar: Signature Events, Event Series and One-off Events (not finished yet, soonest first), then Past (most recent first). This replaces the Events page part of the 2026-11-27 "Simpler event screens" entry. vite ^8 is added as a dev dependency (approved by the team) so npm test runs.

Alternatives considered: Keeping Upcoming / Past on the Events page (rejected: the team wants the same groups as the sidebar).

## 2026-11-30 — Contract reader sends uploads to Claude (testing only)

Context: The New contract page only guessed fields from the file name (simulateExtraction). The team wants to test real reading of a contract that also suggests tasks.

Decision: Add one server route, app/api/contracts/read/route.ts, the app's first backend code. It takes the uploaded file plus the partners and events from the browser and sends it to Claude (claude-opus-5-5, structured JSON output, server-side refusal fallback on). PDFs are sent as documents; .docx files are turned into text with mammoth first; old .doc files are refused. Claude returns the title, partner, event, total, signed / expiration / renewal dates, payments and other obligations. lib/planner/contract-reader.ts checks the answer and turns it into form values: known partners and events are matched by name, a new partner name pre-fills "Add a new partner", undated payments get a date 30 days out, and the other obligations open in Review tasks. Nothing is saved until the person presses Save, as before. Without ANTHROPIC_API_KEY in .env.local, the form shows why and falls back to the file-name guesses. New dependencies: @anthropic-ai/sdk and mammoth (approved by the team).

Consequences: Each upload costs API usage, and the contract is sent to Anthropic. The route has no login check while AUTH_DISABLED is on, so keep it to local testing. Marketing copy still must not say AI reads the contract (content/facts.md) until the team decides to ship this.

Alternatives considered: Reading the text in the browser with pattern rules (pdfjs-dist, mammoth) and no AI (rejected for testing: misses real-world wording).

## 2026-11-30 — Contract reader uses free pattern rules instead of Claude

Context: The same-day "Contract reader sends uploads to Claude" entry needed paid API credit for every upload. The team wants a free reader for testing.

Decision: That entry is reversed. The Claude route (app/api/contracts/read) and @anthropic-ai/sdk are removed, so the app is frontend-only again and nothing is sent anywhere. The uploaded file's text is read in the browser (components/contracts/contract-file-text.ts: pdfjs-dist for PDFs, mammoth for .docx), and readContractText in lib/planner/contract-reader.ts finds the parts with pattern rules: dates written several ways, dollar amounts, the total, payments (deposit / balance / instalment sentences, including "25% deposit"), signed / expiration / renewal dates, the partner and event (known names first, then "Sponsor:" / "Event:" labels or "between ... and X (the Sponsor)"), and other obligations such as logo files, signage, tables, tickets, recognition, invoices, insurance and reports. Undated payments are due 30 days out; undated tasks are due on the event date when it is known. If the file has no readable text (for example a scanned PDF) or is an old .doc, the form says why and falls back to the file-name guesses. A sample PDF for testing is in docs/samples/sample-sponsorship-contract.pdf. New dependency: pdfjs-dist (approved by the team); mammoth stays.

Consequences: Free, private and instant, but it only understands common wording, so people must check every field before saving (the form says so). Marketing copy must still not say AI reads the contract.

Alternatives considered: Keeping Claude (rejected: paid per upload). A fixed demo answer (rejected: does not read the real file).

## 2026-11-30 — Contract reader handles pillar partnership proposals and comp tickets

Context: The client's real agreements are pillar partnership proposals (a benefits table, a list of comp tickets per signature event, "Total Program Valuation" vs "Investment", an effective date, no payment schedule). Comp tickets were on the backlog as post-MVP; the team brought them into scope for the reader.

Decision: readContractText now also reads this layout. Comp tickets become tasks (findCompTickets): a header like "Two complimentary tickets ... following events:" followed by "Month: Event" lines gives one "Send 2 comp tickets: <event>" task per line, due on the 1st of that month (the first one on or after the effective date); one-line benefits such as "4 VIP Tickets" or "8 entries to Golf Classic" give a task named after the event or the numbered section they sit in. The amount is the one after "Investment" / "fee" / "price" (not the valuation). With no payment schedule, one "Annual payment" (or "Full payment") of the amount is due on the effective date. "Annual renewal" plus an effective date sets the renewal date one year later. The partner is also read from "<Name> Pillar Partner Benefits", and the title gets the partner's name in front. More benefit rules were added (media announcement, member email, banner ad, newsletter ad, member directory); "annual report" no longer counts as a post-event report. Tests use a paraphrased proposal with a made-up partner and no contact details.

Consequences: Comp tickets show up as ordinary tasks in Review tasks, so staff choose which to keep. There is still no separate comp-ticket count on a contract or event; that linking stays on the backlog.

## 2026-11-30 — Comp ticket counts per event are shown and saved when a contract is read

Context: Comp tickets are the client's most important detail. Counts were only inside task titles, so they were easy to miss and lost if a task was dismissed.

Decision: The reader returns compTickets, one row per event with its count, how many are VIP, and tickets vs entries; the same event written twice is added up. After reading, the New contract form shows a "Comp tickets in this contract" box listing each event's count and the total, and adds the same list (with the total) to the contract's notes, where it is saved with the contract and can be edited. Each comp ticket task's description says who gets how many for which event.

Alternatives considered: A comp-ticket field on contracts and events (still on the backlog; notes keep it without a data change).

## 2026-11-30 — Contract reader fixes Google Docs PDFs and repeating comp-ticket events

Context: An RBC proposal exported from Google Docs showed no comp tickets. Its PDF loses every "ti" / "tt" letter pair (pdf.js returns a blank character), so "tickets" could not be matched. Its ticket list also opens with "to Chamber events:" (no "following"), includes events with no month that repeat ("Morning Schmooze, 4x/year"), and a table puts "INVESTMENT YEAR ONE:" just before the valuation.

Decision: readContractText first runs cleanText: blank characters become "tt" before "er", "end", "ach" or "le" and "ti" otherwise, and ligature characters (fi, fl) are spelled out. A ticket list now starts after any line ending in ":" and takes sub-bullet items with or without a month; the event name is the part before the first comma. "Nx/year" is kept as timesPerYear, shown as "2 tickets each time (4 times a year)", and counted that many times in the yearly total. The amount after "Investment =" (or fee / price / cost followed by =, :, is or of) is trusted before looser matches. Tests use a reworded proposal with a made-up partner and no contact details.

## 2026-11-30 — Comp tickets are read wherever a contract mentions them

Context: The comp-ticket reader only understood the Chamber's own proposal layout and lines that start with the number. The team needs any contract that gives complimentary tickets to produce how many go to which event.

Decision: findCompTickets now reads (1) lists, opened by a ticket line with a count or "(2 each)" and ending in ":", with month items, plain "-" items or "Nx/year" items; and (2) sentences anywhere, with the count before the ticket words ("four (4) complimentary tickets", "6 comp tickets", "a pair of tickets", "2 VIP passes"), plus "admission for two (2) guests", "a table of eight" (8 seats) and "a golf foursome" (4 entries). The event is the words after to / for / at (skipping people such as "for the Sponsor"), a name before a colon, the numbered section, or the contract's own event. Lines are joined only when the next line starts with a lowercase letter, so table price columns are not read as part of an event name. Tickets whose event matches an event already in the app use that event's name and date. If the contract mentions complimentary tickets but none can be counted, the New contract form warns staff to check by hand (ticketsNeedCheck).

Consequences: Pattern rules still cannot understand every wording; the warning covers the rest.

## 2026-12-03 — Design mockups and bug screenshots removed from docs before handover

Context: The project is being handed over to the client. docs/ held design mockups (most of them local only, never committed) and bug screenshots that were not meant to ship.

Decision: All images in docs/ and docs/bugs/ were deleted. Older entries above still name mockup files such as docs/AvatarIcon.png and docs/EventPage.png; those names are kept as history, but the files are no longer in the repository. IMPLEMENTATION_PLAN.md now says "from the design mockup" instead of showing the images.

Alternatives considered: Keeping the mockups in docs/ (rejected: internal design material, not part of the delivered product).

## 2026-12-03 — dev is synced from main automatically

Context: dev kept showing as commits ahead of or behind main even when the code was identical. Sync PRs between the two were squash-merged, which gives the same changes a different commit, and many PRs went straight to main without reaching dev. With the team growing from 3 to about 50 developers, keeping the branches in step by hand will not hold.

Decision: .github/workflows/sync-dev.yml runs after every push to main. It fast-forwards dev to main when dev has nothing of its own, otherwise merges main into dev with a merge commit. On a conflict it opens a main -> dev PR, and that PR must be merged with a merge commit, not a squash. Release PRs from dev into main are also merged with a merge commit. Feature PRs can still be squashed.

Alternatives considered: Syncing by hand after each release (rejected: easy to forget and it was being squashed). Force-resetting dev to main (rejected: rewrites history other people's branches are based on).

## 2026-12-03 — Store main's new task and event fields after the second merge

Context: Merging main into feature/supabase-database again brought in data-model changes from client testing: deliverables removed from contracts, event types changed to signature / series / oneOff, the event form trimmed (picture, deadline, priority, labels, reminders, guests, tickets and comp tickets gone), a new optional task priority, and no recipient on Partners page comp tickets. Main also moved the Settings theme to lib/theme.ts and the contract form to the new contract reader.

Decision: supabase/migrations/0003_event_types_task_priority.sql adds tasks.priority (low / medium / high) and switches the events.category check to the new types, moving old rows the same way main moved its demo data (signature events to "signature", networking to "series", the rest to "oneOff"). The mappers, repo, store and reducer drop deliverables, the removed event fields and the comp ticket recipient, and read and write task priority. The tables and columns main no longer uses (agreement_deliverables, tasks.deliverable_id, event_comp_tickets, the 0002 event extras, sponsor_comp_tickets.recipient) are left in the database and the Prisma schema, unread, so no saved data is lost; deleting a contract still removes its old deliverable rows so the delete is not blocked. Settings keeps loading and saving the profile through the database and uses main's theme helpers for the theme. The contract form's payment rows use newId() so they are UUIDs. The landing page's sample due dates stay hard-coded, because that page is shown before sign-in.

Alternatives considered: Dropping the unused tables and columns in 0003 (rejected for now: it cannot be undone; a later migration can drop them once the team is sure the old data is not needed). Keeping deliverables in the database layer only (rejected: main removed them from the app, so nothing would read or write them).
