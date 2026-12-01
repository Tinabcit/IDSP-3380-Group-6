"use client";

import { Star, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { hasActiveFilters } from "@/lib/planner/selectors";
import {
  EMPTY_FILTERS,
  type ChamberEvent,
  type PlannerFilters,
  type Sponsor,
} from "@/lib/planner/types";
import { cn } from "@/lib/utils";

/** Special dropdown value that means "no filter" (the dropdown can't hold null). */
const ALL = "all";

/** The information FilterBar needs. */
interface FilterBarProps {
  filters: PlannerFilters;
  sponsors: Sponsor[];
  /** Pass events to show the "All events" dropdown (the calendar does). */
  events?: ChamberEvent[];
  /** Set to false to hide the "Signature events" button (the calendar does). */
  showSignature?: boolean;
  onChange: (filters: PlannerFilters) => void;
  label?: string;
}

/**
 * The row of filters: a "Signature events" button (unless `showSignature` is
 * false), a sponsor dropdown, an event dropdown (only when `events` is passed)
 * and a "Clear filters" button. It does not remember the filters itself; the
 * parent passes them in and gets told when they change.
 * Used on the calendar, contracts and events pages.
 */
export function FilterBar({
  filters,
  sponsors,
  events,
  showSignature = true,
  onChange,
  label = "Filter calendar",
}: FilterBarProps) {
  const active = hasActiveFilters(filters);

  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {showSignature && (
        <Button
          variant="outline"
          size="sm"
          aria-pressed={filters.signatureOnly}
          onClick={() =>
            onChange({ ...filters, signatureOnly: !filters.signatureOnly })
          }
          className={cn(
            "shrink-0",
            filters.signatureOnly &&
              "border-signature bg-signature-soft text-signature-foreground hover:bg-signature-soft",
          )}
        >
          <Star className={cn(filters.signatureOnly && "fill-current")} />
          Signature events
        </Button>
      )}

      <Select
        value={filters.sponsorId ?? ALL}
        items={[
          { value: ALL, label: "All sponsors" },
          ...sponsors.map((s) => ({ value: s.id, label: s.name })),
        ]}
        onValueChange={(v) =>
          onChange({ ...filters, sponsorId: v === ALL ? null : v })
        }
      >
        <SelectTrigger
          aria-label="Sponsor"
          className={cn(
            "h-9 w-auto shrink-0 gap-2",
            filters.sponsorId && "border-primary",
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All sponsors</SelectItem>
          {sponsors.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {events && (
        <Select
          value={filters.eventId ?? ALL}
          items={[
            { value: ALL, label: "All events" },
            ...events.map((e) => ({ value: e.id, label: e.name })),
          ]}
          onValueChange={(v) =>
            onChange({ ...filters, eventId: v === ALL ? null : v })
          }
        >
          <SelectTrigger
            aria-label="Event"
            className={cn(
              "h-9 w-auto shrink-0 gap-2",
              filters.eventId && "border-primary",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All events</SelectItem>
            {events.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {active && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="shrink-0 text-muted-foreground"
        >
          <X />
          Clear filters
        </Button>
      )}
    </div>
  );
}
