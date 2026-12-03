"use client";

import { CalendarDays, CheckSquare, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/planner/dates";
import type { CalendarSearchResult } from "@/lib/planner/tasks";
import type { ISODate } from "@/lib/planner/types";

/** How many matches to list before saying "and N more". */
const MAX_SHOWN = 10;

/** The information SearchResults needs. The buttons call functions given by the parent. */
interface SearchResultsProps {
  query: string;
  results: CalendarSearchResult[];
  onPick: (date: ISODate) => void;
  onClear: () => void;
}

/**
 * The list shown above the calendar while the sidebar search has text in it.
 * Each match is a button that jumps the calendar to that day.
 */
export function SearchResults({ query, results, onPick, onClear }: SearchResultsProps) {
  const shown = results.slice(0, MAX_SHOWN);
  const hidden = results.length - shown.length;

  return (
    <section aria-label="Search results" className="rounded-md border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium" aria-live="polite">
          {results.length === 0
            ? `No tasks or events match "${query}".`
            : `${results.length} ${results.length === 1 ? "match" : "matches"} for "${query}"`}
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <X />
          Clear search
        </Button>
      </div>

      {shown.length > 0 && (
        <ul className="mt-2 grid gap-1">
          {shown.map((result) => (
            <li key={`${result.kind}-${result.id}`}>
              <button
                type="button"
                onClick={() => onPick(result.date)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {result.kind === "event" ? (
                  <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Event" />
                ) : (
                  <CheckSquare className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Task" />
                )}
                <span className="min-w-0 flex-1 truncate">{result.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatShortDate(result.date)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {hidden > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          And {hidden} more. Type more words to narrow it down.
        </p>
      )}
    </section>
  );
}
