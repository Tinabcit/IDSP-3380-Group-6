import { fromISODate } from "@/lib/planner/dates";
import type { ISODate } from "@/lib/planner/types";
import { cn } from "@/lib/utils";

/** One day in the strip: its date and what is due (leave `label` out when nothing is due). */
export interface DueDay {
  date: ISODate;
  label?: string;
}

interface DueDatesProps {
  /** The days to show, in order. Any number works; set `columnsClassName` to match. */
  days: DueDay[];
  title?: string;
  /** Small text after the month in the header, e.g. "Tasks per day". */
  caption?: string;
  /** Shown under a day that has no label. */
  emptyLabel?: string;
  /** Tailwind grid columns for the day list. Default fits 10 days: 5 per row on phones, one row from sm up. */
  columnsClassName?: string;
  className?: string;
}

function DayColumn({ day, emptyLabel }: { day: DueDay; emptyLabel: string }) {
  const date = fromISODate(day.date);
  return (
    <li className="flex min-w-0 flex-col items-center gap-1 text-center">
      <span className="text-xs text-muted-foreground">
        {date.toLocaleDateString("en-US", { weekday: "short" })}
      </span>
      <span className="text-2xl font-semibold leading-none">{date.getDate()}</span>
      {day.label ? (
        <span className="text-xs">&bull; {day.label}</span>
      ) : (
        <span className="text-xs text-muted-foreground">{emptyLabel}</span>
      )}
    </li>
  );
}

/** A row of days with what is due on each. Used on the dashboard and the landing page. */
export function DueDates({
  days,
  title = "Due dates at a glance",
  caption,
  emptyLabel = "Nothing due",
  columnsClassName = "grid-cols-5 sm:grid-cols-10",
  className,
}: DueDatesProps) {
  const monthLabel = days.length
    ? fromISODate(days[0].date).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-6 rounded-lg border bg-card p-4 text-card-foreground",
        className,
      )}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">
          {monthLabel}
          {caption && <> &middot; {caption}</>}
        </p>
      </header>
      {/* Wraps into rows instead of scrolling sideways. */}
      <ul className={cn("grid w-full gap-x-2 gap-y-4", columnsClassName)}>
        {days.map((day) => (
          <DayColumn key={day.date} day={day} emptyLabel={emptyLabel} />
        ))}
      </ul>
    </section>
  );
}
