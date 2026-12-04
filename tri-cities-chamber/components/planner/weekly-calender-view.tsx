
"use client";

import { useState } from "react";
import {
  addWeeks,
  subWeeks,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isToday,
} from "date-fns";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Circle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";

interface WeeklyEvent {
  id: string;
  title: string;
  date: string;
  startTime?: string;
  endTime?: string;
}

interface WeeklyActivity {
  id: string;
  title: string;
  date: string;
  assignee?: string;
  completed?: boolean;
}

interface WeeklyCalendarViewProps {
  selectedDate: Date;
  events: WeeklyEvent[];
  activities: WeeklyActivity[];
  onEventClick?: (event: WeeklyEvent) => void;
  onActivityClick?: (activity: WeeklyActivity) => void;
}

export default function WeeklyCalendarView({
  selectedDate,
  events,
  activities,
  onEventClick,
  onActivityClick,
}: WeeklyCalendarViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  const currentWeek = addWeeks(selectedDate, weekOffset);

  // Start and end of the selected week
  const weekStart = startOfWeek(currentWeek, {
    weekStartsOn: 1,
  });

  const weekEnd = endOfWeek(currentWeek, {
    weekStartsOn: 1,
  });

  // Generate all seven days
  const weekDays = eachDayOfInterval({
    start: weekStart,
    end: weekEnd,
  });

  const weekDates = weekDays.map((day) =>
    format(day, "yyyy-MM-dd")
  );

  // Filter events and activities for the selected week
  const weeklyEvents = events.filter((event) =>
    weekDates.includes(event.date)
  );

  const weeklyActivities = activities.filter((activity) =>
    weekDates.includes(activity.date)
  );

  const completedActivities = weeklyActivities.filter(
    (activity) => activity.completed
  ).length;

  // Weekly navigation
  function handlePreviousWeek() {
    setWeekOffset((previous) => previous - 1);
  }

  function handleNextWeek() {
    setWeekOffset((previous) => previous + 1);
  }

  function handleCurrentWeek() {
    setWeekOffset(0);
  }

  return (
    <div className="space-y-6 text-foreground">

      {/* Weekly Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">
          <CalendarDays className="h-6 w-6" />

          <div>
            <h2 className="text-lg font-semibold">
              Weekly Overview
            </h2>

            <p className="text-sm text-muted-foreground">
              Your events and activities for the week.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          onClick={handleCurrentWeek}
        >
          Selected Week
        </Button>
      </div>

      {/* Weekly Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-4">

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            <strong>{weeklyEvents.length}</strong> events
          </span>

          <span className="text-muted-foreground">|</span>

          <span>
            <strong>{weeklyActivities.length}</strong> activities
          </span>

          <span className="text-muted-foreground">|</span>

          <span>
            <strong>{completedActivities}</strong> completed
          </span>
        </div>

        {/* Previous and Next Week */}
        <div className="flex items-center gap-2">

          <Button
            variant="ghost"
            size="icon"
            onClick={handlePreviousWeek}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <span className="text-sm font-medium">
            {format(weekStart, "MMM d")} –{" "}
            {format(weekEnd, "MMM d, yyyy")}
          </span>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleNextWeek}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

        </div>
      </div>

      {/* Weekly Calendar */}
      <div className="overflow-x-auto rounded-lg border">

        <div className="grid min-w-[980px] grid-cols-7">

          {weekDays.map((day) => {
            const date = format(day, "yyyy-MM-dd");

            const dayEvents = weeklyEvents.filter(
              (event) => event.date === date
            );

            const dayActivities = weeklyActivities.filter(
              (activity) => activity.date === date
            );

            const today = isToday(day);

            return (
              <div
                key={date}
                className={`min-h-[420px] border-r last:border-r-0 ${
                  today ? "bg-primary/5" : "bg-card"
                }`}
              >

                {/* Day Header */}
                <div className="border-b p-3 text-center">

                  <p className="text-sm text-muted-foreground">
                    {format(day, "EEE")}
                  </p>

                  <div
                    className={`mx-auto mt-2 flex h-9 w-9 items-center justify-center rounded-full text-lg font-semibold ${
                      today
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground"
                    }`}
                  >
                    {format(day, "d")}
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {dayEvents.length + dayActivities.length} items
                  </p>

                </div>

                <div className="space-y-4 p-2">

                  {/* Events */}
                  {dayEvents.length > 0 && (
                    <div className="space-y-2">

                      <h3 className="text-xs font-semibold text-muted-foreground">
                        Events
                      </h3>

                      {dayEvents.map((event) => (
                        <button
                          type="button"
                          key={event.id}
                          onClick={() => onEventClick?.(event)}
                          className="w-full break-words rounded-md border border-primary/20 bg-primary/10 p-2 text-left transition-colors hover:bg-primary/20"
                        >

                          <p className="text-sm font-medium">
                            {event.title}
                          </p>

                          {event.startTime && (
                            <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">

                              <Clock className="h-3 w-3 shrink-0" />

                              <span>
                                {event.startTime}
                                {event.endTime
                                  ? ` – ${event.endTime}`
                                  : ""}
                              </span>

                            </div>
                          )}

                        </button>
                      ))}

                    </div>
                  )}

                  {/* Activities */}
                  {dayActivities.length > 0 && (
                    <div className="space-y-2">

                      <h3 className="text-xs font-semibold text-muted-foreground">
                        Activities
                      </h3>

                      {dayActivities.map((activity) => (
                        <button
                          type="button"
                          key={activity.id}
                          onClick={() =>
                            onActivityClick?.(activity)
                          }
                          className="flex w-full items-start gap-2 rounded-md border bg-background p-2 text-left transition-colors hover:bg-muted"
                        >

                          {activity.completed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                          ) : (
                            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                          )}

                          <div className="min-w-0">

                            <p
                              className={`break-words text-sm font-medium ${
                                activity.completed
                                  ? "text-muted-foreground line-through"
                                  : ""
                              }`}
                            >
                              {activity.title}
                            </p>

                            {activity.assignee && (
                              <p className="mt-1 break-words text-xs text-muted-foreground">
                                {activity.assignee}
                              </p>
                            )}

                          </div>

                        </button>
                      ))}

                    </div>
                  )}

                  {/* Empty Day */}
                  {dayEvents.length === 0 &&
                    dayActivities.length === 0 && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        Nothing scheduled
                      </p>
                    )}

                </div>
              </div>
            );
          })}

        </div>
      </div>

      {/* Calendar Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-primary" />
          Event
        </div>

        <div className="flex items-center gap-2">
          <Circle className="h-3 w-3" />
          Activity
        </div>

        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-3 w-3 text-green-600 dark:text-green-400" />
          Completed
        </div>

      </div>

      <p className="text-xs text-muted-foreground">
        All times shown in your local timezone.
      </p>

    </div>
  );
}
