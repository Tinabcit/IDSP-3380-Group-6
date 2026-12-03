-- 0003: match the changes main made to events, tasks and contracts.
-- Run once in the Supabase SQL editor, after 0001 and 0002 (safe to run again).
--
-- 1. tasks.priority: the new Priority field on tasks (low, medium, high).
-- 2. events.category: event types are now signature, series or oneOff
--    (instead of networking, workshop, meeting, fundraiser, other). Existing
--    rows are moved to the new values the same way main changed its demo data:
--    signature events become "signature", networking events become "series",
--    everything else becomes "oneOff".
--
-- Not dropped on purpose, so nothing saved so far is lost:
-- - agreement_deliverables and tasks.deliverable_id (contracts no longer
--   have deliverables)
-- - event_comp_tickets and the event columns picture, deadline, priority,
--   labels, reminders, guests and tickets (the event form no longer has them)
-- - sponsor_comp_tickets.recipient (the Give Comp Tickets dialog no longer asks)
-- The app does not read or write any of these any more.

begin;

-- 1. Task priority ------------------------------------------------------------

alter table public.tasks add column if not exists priority text;

alter table public.tasks drop constraint if exists tasks_priority_check;
alter table public.tasks add constraint tasks_priority_check
  check (priority is null or priority in ('low', 'medium', 'high'));

-- 2. Event types -------------------------------------------------------------

alter table public.events drop constraint if exists events_category_check;

update public.events
set category = case
  when is_signature then 'signature'
  when category = 'networking' then 'series'
  else 'oneOff'
end
where category is null or category not in ('signature', 'series', 'oneOff');

alter table public.events add constraint events_category_check
  check (category is null or category in ('signature', 'series', 'oneOff'));

commit;
