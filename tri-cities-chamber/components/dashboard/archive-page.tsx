"use client";

import { useState } from "react";

import { usePlannerData } from "@/components/app-shell/planner-provider";
import { FilterSelect } from "@/components/tasks/filter-select";
import { NameCell } from "@/components/tasks/task-table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  countEvents,
  countSponsors,
  getCompletedTasks,
} from "@/lib/planner/archive";
import { formatOrdinalDate } from "@/lib/planner/dates";
import { CardInfoGroup } from "./cardInfo";
import { DashboardHeader } from "./dashboard-header";

import "./archive-page.css";

export function ArchivePage() {
  const { tasks, events, sponsors, lookups, toggleTask } = usePlannerData();
  const [query, setQuery] = useState("");
  const [sponsorId, setSponsorId] = useState("all");
  const [eventId, setEventId] = useState("all");

  const { eventsById, sponsorsById } = lookups;
  const allCompleted = getCompletedTasks(tasks, eventsById, sponsorsById);
  const completed = getCompletedTasks(
    tasks,
    eventsById,
    sponsorsById,
    query,
    eventId,
    sponsorId,
  );

  const stats = [
    { title: "Completed tasks", trackerData: allCompleted.length },
    { title: "Completed Events", trackerData: countEvents(allCompleted) },
    { title: "Completed Sponsors", trackerData: countSponsors(allCompleted) },
  ];
  const eventOptions = [
    { value: "all", label: "All events" },
    ...events.map((e) => ({ value: e.id, label: e.name })),
  ];
  const sponsorOptions = [
    { value: "all", label: "All sponsors" },
    ...sponsors.map((s) => ({ value: s.id, label: s.name })),
  ];

  return (
    <div className='archive'>
      <DashboardHeader
        title='Completed tasks'
        subtitle='Every task marked as done in your workspace.'
      />

      <CardInfoGroup items={stats} />

      <div className='archive__filters'>
        <Input
          type='search'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Search completed tasks'
          aria-label='Search completed tasks'
          className='archive__search'
        />
        <FilterSelect
          label='Filter by event'
          value={eventId}
          onChange={setEventId}
          options={eventOptions}
        />
        <FilterSelect
          label='Filter by sponsor'
          value={sponsorId}
          onChange={setSponsorId}
          options={sponsorOptions}
        />
      </div>

      <Card className='archive__card'>
        <CardHeader>
          <CardTitle className='archive__title'>
            Completed to-do list{" "}
            <Badge
              variant='secondary'
              className='archive__count'
            >
              {completed.length}
            </Badge>
          </CardTitle>
          <CardDescription className='archive__description'>
            Latest due date first &middot; Untick a task to move it back to the
            active list
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table className='archive__table'>
            <TableHeader className='archive__table-head'>
              <TableRow className='archive__row'>
                <TableHead className='archive__heading archive__heading--check'>
                  <span className='archive__visually-hidden'>Done</span>
                </TableHead>
                <TableHead className='archive__heading'>
                  To-do task name
                </TableHead>
                {/* Event and sponsor get their own columns from 768px up; below that they sit under the task name. */}
                <TableHead className='archive__heading archive__heading--wide'>
                  Event
                </TableHead>
                <TableHead className='archive__heading archive__heading--wide'>
                  Sponsor
                </TableHead>
                <TableHead className='archive__heading'>Due date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {completed.length === 0 && (
                <TableRow className='archive__row archive__row--empty'>
                  <TableCell
                    colSpan={5}
                    className='archive__empty'
                  >
                    No completed tasks match these filters.
                  </TableCell>
                </TableRow>
              )}
              {completed.map((t) => {
                const eventName =
                  t.eventId ? eventsById.get(t.eventId)?.name : undefined;
                const sponsorName =
                  t.sponsorId ? sponsorsById.get(t.sponsorId)?.name : undefined;

                return (
                  <TableRow
                    key={t.id}
                    className='archive__row'
                  >
                    <TableCell className='archive__cell archive__cell--check'>
                      <Checkbox
                        checked
                        onCheckedChange={() => toggleTask(t.id)}
                        aria-label={`Mark "${t.title}" as not done`}
                      />
                    </TableCell>
                    <TableCell className='archive__cell archive__cell--name'>
                      {t.title}
                      <ArchiveRowNames
                        eventName={eventName}
                        sponsorName={sponsorName}
                      />
                    </TableCell>
                    <TableCell className='archive__cell archive__cell--wide'>
                      <NameCell name={eventName} />
                    </TableCell>
                    <TableCell className='archive__cell archive__cell--wide'>
                      <NameCell name={sponsorName} />
                    </TableCell>
                    <TableCell className='archive__cell archive__cell--due'>
                      {formatOrdinalDate(t.dueDate)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter className='archive__footer'>
          Showing {completed.length} of {allCompleted.length} completed tasks
        </CardFooter>
      </Card>
    </div>
  );
}

/** On phones the Event and Sponsor columns are hidden, so their names show in small text under the task name. */
function ArchiveRowNames({
  eventName,
  sponsorName,
}: {
  eventName?: string;
  sponsorName?: string;
}) {
  const names = [eventName, sponsorName].filter(Boolean);
  if (names.length === 0) return null;
  return <span className='archive__row-names'>{names.join(" · ")}</span>;
}
