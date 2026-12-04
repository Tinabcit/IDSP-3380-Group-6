
"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { addDays, addMonths } from "date-fns";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  formatLongDate,
  fromISODate,
  toISODate,
} from "@/lib/planner/dates";

import {
  buildDayDetails,
  formatTimeRange,
  gmtOffsetLabel,
  sumScheduledHours,
  timetableLayout,
} from "@/lib/planner/day-details";

import {
  CATEGORY_STYLES,
  categoryOf,
} from "@/lib/planner/events";

import type {
  ChamberEvent,
  ISODate,
  Task,
} from "@/lib/planner/types";

import { cn } from "@/lib/utils";

import type { PlannerLookups } from "./lookups";

interface DayDetailsDialogProps {
  date: ISODate | null;
  events: ChamberEvent[];
  tasks: Task[];
  lookups: PlannerLookups;
  onClose: () => void;
  onChangeDate: (date: ISODate) => void;
  onAddEvent: (date: ISODate) => void;
  onToggle: (id: string) => void;
}

// Timezone information
const subscribeNever = () => () => {};

const getOffsetLabel = (): string =>
  gmtOffsetLabel(new Date().getTimezoneOffset());

const getServerOffsetLabel = (): string | null => null;

// Format scheduled hours
function formatHours(hours: number): string {
  return String(Math.round(hours * 10) / 10);
}

// Format timetable hour labels
function hourLabel(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;

  return `${h12} ${hour < 12 ? "AM" : "PM"}`;
}

interface WeeklyCalendarViewProps {
  selectedDate: Date;
  events: ChamberEvent[];
  tasks: Task[];
  lookups: PlannerLookups;
  onToggle: (id: string) => void;
}

function WeeklyCalendarView({
  selectedDate,
  events,
  tasks,
  onToggle,
}: WeeklyCalendarViewProps) {
  const weekStart = addDays(selectedDate, -((selectedDate.getDay() + 6) % 7));

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 7 }, (_, index) => {
        const dayDate = addDays(weekStart, index);
        const dayKey = toISODate(dayDate);
        const day = buildDayDetails(events, tasks, dayKey);

        return (
          <section key={dayKey} className="min-h-36 rounded-md border p-3">
            <h3 className="mb-2 font-semibold">{formatLongDate(dayKey)}</h3>
            {day.events.length === 0 && day.tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events or activities.</p>
            ) : (
              <ul className="grid gap-2">
                {day.events.map((event) => (
                  <li key={event.id} className="rounded bg-primary/10 px-2 py-1 text-sm">
                    <span className="font-medium">{event.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatTimeRange(event.startTime, event.endTime)}
                    </span>
                  </li>
                ))}
                {day.tasks.map((task) => (
                  <li key={task.id} className="flex items-start gap-2 rounded bg-muted px-2 py-1 text-sm">
                    <Checkbox
                      checked={task.completed}
                      onCheckedChange={() => onToggle(task.id)}
                      aria-label={`Mark "${task.title}" ${task.completed ? "not done" : "done"}`}
                    />
                    <span className={task.completed ? "text-muted-foreground line-through" : ""}>
                      {task.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function DayDetailsDialog({
  date,
  events,
  tasks,
  lookups,
  onClose,
  onChangeDate,
  onAddEvent,
  onToggle,
}: DayDetailsDialogProps) {

  // Switch between daily and weekly views
  const [view, setView] = useState<"daily" | "weekly">(
    "daily"
  );

  const offsetLabel = useSyncExternalStore(
    subscribeNever,
    getOffsetLabel,
    getServerOffsetLabel,
  );

  const day = useMemo(
    () => (date ? buildDayDetails(events, tasks, date) : null),
    [events, tasks, date],
  );

  const layout = useMemo(
    () => (day ? timetableLayout(day.events, day.tasks) : null),
    [day],
  );

  // Reset to daily view when the dialog closes
  function handleClose() {
    setView("daily");
    onClose();
  }

  return (
    <Dialog
      open={date !== null}
      onOpenChange={(open) => !open && handleClose()}
    >

      <DialogContent
        className={cn(
          "max-h-[95vh] overflow-y-auto",
          view === "weekly"
            ? "sm:max-w-7xl"
            : "sm:max-w-5xl"
        )}
      >

        {date && day && layout && (
          <>

            {/* Dialog Header */}
            <DialogHeader className="pr-8">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                  <CalendarDays
                    className="h-6 w-6 text-primary"
                    aria-hidden
                  />

                  <div>

                    <DialogTitle>
                      {view === "daily"
                        ? formatLongDate(date)
                        : "Weekly Calendar"}
                    </DialogTitle>

                    <DialogDescription>
                      {view === "daily"
                        ? `${fromISODate(date).getFullYear()} - Your events and activities for the day.`
                        : "View your events and activities for the selected week."}
                    </DialogDescription>

                  </div>
                </div>

                {view === "daily" && (
                  <Button onClick={() => onAddEvent(date)}>
                    <Plus aria-hidden />
                    Add event
                  </Button>
                )}

              </div>
            </DialogHeader>

            {/* Daily and Weekly View Toggle */}
            <div className="flex items-center gap-2 border-b pb-3">

              <Button
                variant={
                  view === "daily" ? "default" : "outline"
                }
                onClick={() => setView("daily")}
                aria-pressed={view === "daily"}
              >
                Daily
              </Button>

              <Button
                variant={
                  view === "weekly" ? "default" : "outline"
                }
                onClick={() => setView("weekly")}
                aria-pressed={view === "weekly"}
              >
                Weekly
              </Button>

            </div>

            {/* Weekly View */}
            {view === "weekly" ? (

              <WeeklyCalendarView
                key={date}
                selectedDate={fromISODate(date)}
                events={events}
                tasks={tasks}
                lookups={lookups}
                onToggle={onToggle}
              />

            ) : (

              <>

                {/* Daily Summary */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm">

                  <p>
                    <strong>{day.events.length}</strong> events
                    {" | "}
                    <strong>{day.tasks.length}</strong> activities
                    {" | "}
                    <strong>
                      {formatHours(
                        sumScheduledHours(
                          day.events,
                          day.tasks
                        )
                      )}
                    </strong>{" "}
                    hours scheduled
                  </p>

                  {/* Month Navigation */}
                  <div className="flex items-center gap-1">

                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Previous month"
                      onClick={() =>
                        onChangeDate(
                          toISODate(
                            addMonths(fromISODate(date), -1)
                          )
                        )
                      }
                    >
                      <ChevronLeft />
                    </Button>

                    <span className="min-w-28 text-center font-medium">
                      {fromISODate(date).toLocaleString(
                        "en-US",
                        {
                          month: "long",
                          year: "numeric",
                        }
                      )}
                    </span>

                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Next month"
                      onClick={() =>
                        onChangeDate(
                          toISODate(
                            addMonths(fromISODate(date), 1)
                          )
                        )
                      }
                    >
                      <ChevronRight />
                    </Button>

                  </div>
                </div>

                {/* Daily Content */}
                <div className="grid gap-6 md:grid-cols-2">

                  <div className="grid content-start gap-5">

                    {/* Daily Events */}
                    <section aria-labelledby="day-details-events">

                      <h3
                        id="day-details-events"
                        className="mb-2 flex items-center gap-2 font-semibold"
                      >
                        Events

                        <Badge variant="outline">
                          {day.events.length}
                        </Badge>
                      </h3>

                      {day.events.length === 0 ? (

                        <p className="text-sm text-muted-foreground">
                          No events on this day.
                        </p>

                      ) : (

                        <ul className="grid gap-2">

                          {day.events.map((event) => (

                            <li
                              key={event.id}
                              className={cn(
                                "rounded-md px-3 py-2.5 text-sm",
                                event.isSignature
                                  ? "bg-signature-soft text-signature-foreground"
                                  : CATEGORY_STYLES[
                                      categoryOf(event)
                                    ]
                              )}
                            >

                              <p className="text-xs font-medium text-primary">
                                {formatTimeRange(
                                  event.startTime,
                                  event.endTime
                                )}
                              </p>

                              <p className="font-semibold">
                                {event.name}
                              </p>

                              <p className="text-[13px] opacity-80">
                                {[
                                  event.location,
                                  event.attendees !== undefined
                                    ? `${event.attendees} attendees`
                                    : undefined,
                                ]
                                  .filter(Boolean)
                                  .join(" - ")}
                              </p>

                            </li>

                          ))}

                        </ul>

                      )}

                    </section>

                    {/* Daily Activities */}
                    <section aria-labelledby="day-details-activities">

                      <h3
                        id="day-details-activities"
                        className="mb-2 flex items-center gap-2 font-semibold"
                      >
                        Activities

                        <Badge variant="outline">
                          {day.completedCount} of{" "}
                          {day.tasks.length} complete
                        </Badge>

                      </h3>

                      {day.tasks.length === 0 ? (

                        <p className="text-sm text-muted-foreground">
                          No activities due.
                        </p>

                      ) : (

                        <ul className="grid gap-2">

                          {day.tasks.map((task) => (

                            <li
                              key={task.id}
                              className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm"
                            >

                              <Checkbox
                                checked={task.completed}
                                onCheckedChange={() =>
                                  onToggle(task.id)
                                }
                                aria-label={`Mark "${task.title}" ${
                                  task.completed
                                    ? "not done"
                                    : "done"
                                }`}
                              />

                              <div className="min-w-0">

                                <p
                                  className={cn(
                                    "font-medium",
                                    task.completed &&
                                      "text-muted-foreground line-through"
                                  )}
                                >
                                  {task.title}
                                </p>

                                <p className="text-[13px] text-muted-foreground">

                                  {task.startTime
                                    ? `${formatTimeRange(
                                        task.startTime,
                                        task.endTime
                                      )} - `
                                    : ""}

                                  {lookups.staffById.get(
                                    task.assigneeId
                                  )?.name ?? "Unassigned"}

                                </p>

                              </div>

                            </li>

                          ))}

                        </ul>

                      )}

                    </section>

                  </div>

                  {/* Daily Timetable */}
                  <section
                    aria-labelledby="day-details-timetable"
                    className="rounded-md border p-3"
                  >

                    <div className="mb-2 flex items-center justify-between">

                      <h3
                        id="day-details-timetable"
                        className="font-semibold"
                      >
                        Timetable
                      </h3>

                      <span className="text-xs text-muted-foreground">
                        {offsetLabel}
                      </span>

                    </div>

                    <div
                      className="relative ml-12"
                      style={{
                        height: `${
                          (layout.endHour -
                            layout.startHour) * 3.5
                        }rem`,
                      }}
                    >

                      {Array.from(
                        {
                          length:
                            layout.endHour - layout.startHour,
                        },
                        (_, i) => (

                          <div
                            key={i}
                            className="relative h-14 border-t text-xs text-muted-foreground"
                          >

                            <span className="absolute -left-12 -top-2 w-10 text-right">
                              {hourLabel(
                                layout.startHour + i
                              )}
                            </span>

                          </div>

                        )
                      )}

                      {layout.blocks.map((block) => (

                        <div
                          key={`${block.kind}-${block.id}`}
                          className={cn(
                            "absolute inset-x-1 overflow-hidden rounded px-2 py-1 text-xs font-medium",
                            block.kind === "event"
                              ? "bg-primary/20 text-primary"
                              : "bg-muted text-muted-foreground"
                          )}
                          style={{
                            top: `${block.topPct}%`,
                            height: `${block.heightPct}%`,
                          }}
                        >
                          {block.label}
                        </div>

                      ))}

                    </div>

                    {/* Timetable Legend */}
                    <ul className="mt-3 flex gap-4 text-xs text-muted-foreground">

                      <li className="flex items-center gap-1.5">

                        <span
                          aria-hidden
                          className="h-2 w-2 rounded-sm bg-primary/40"
                        />

                        Event

                      </li>

                      <li className="flex items-center gap-1.5">

                        <span
                          aria-hidden
                          className="h-2 w-2 rounded-sm bg-muted-foreground/40"
                        />

                        Activity

                      </li>

                      <li>Local time</li>

                    </ul>

                  </section>

                </div>

              </>

            )}

            {/* Dialog Footer */}
            <DialogFooter className="items-center sm:justify-between">

              <p className="text-xs text-muted-foreground">
                All times shown in your local timezone.
              </p>

              <DialogClose
                render={<Button variant="outline" />}
              >
                Close
              </DialogClose>

            </DialogFooter>

          </>
        )}

      </DialogContent>

    </Dialog>
  );
}
