"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatShortDate } from "@/lib/planner/dates";
import { applyTemplate, TASK_TEMPLATES } from "@/lib/planner/tasks";
import type {
  ChamberEvent,
  ISODate,
  Sponsor,
  StaffMember,
  Task,
  TaskInput,
} from "@/lib/planner/types";

/** Special dropdown value that means "nothing chosen". */
const NONE = "none";

/**
 * Which form is open: "create" (with a starting due date), "edit" (an existing
 * task) or null (closed). This is stored in PlannerApp.
 */
export type TaskFormState =
  | { mode: "create"; defaultDate: ISODate }
  | { mode: "edit"; task: Task };

/** The information TaskFormDialog needs. onSubmit only gets a taskId when editing. */
interface TaskFormDialogProps {
  state: TaskFormState | null;
  events: ChamberEvent[];
  sponsors: Sponsor[];
  staff: StaffMember[];
  onClose: () => void;
  onSubmit: (input: TaskInput, taskId?: string) => void;
}

/**
 * The pop-up window. It opens when `state` is not null and puts a fresh
 * TaskForm inside.
 */
export function TaskFormDialog({
  state,
  onClose,
  ...rest
}: TaskFormDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {state && (
          // Keyed so the form resets each time it opens for a different task.
          <TaskForm
            key={state.mode === "edit" ? state.task.id : `new-${state.defaultDate}`}
            state={state}
            onClose={onClose}
            {...rest}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The information TaskForm needs (same as the dialog, but state is never null). */
interface TaskFormProps extends Omit<TaskFormDialogProps, "state"> {
  state: TaskFormState;
}

/** Error messages for fields that were filled in wrong. */
interface FormErrors {
  title?: string;
  dueDate?: string;
}

/**
 * The form for creating or editing a task. It shows the same few fields as the
 * Review tasks dialog: title, task information, sponsor, event and due date.
 * New tasks are assigned to the first staff member (the current user). It
 * checks that a title and due date were entered, passes the result to the
 * parent and closes.
 */
function TaskForm({
  state,
  events,
  sponsors,
  staff,
  onClose,
  onSubmit,
}: TaskFormProps) {
  const initial: TaskInput =
    state.mode === "edit"
      ? {
          title: state.task.title,
          dueDate: state.task.dueDate,
          assigneeId: state.task.assigneeId,
          eventId: state.task.eventId,
          sponsorId: state.task.sponsorId,
          notes: state.task.notes,
          startTime: state.task.startTime,
          endTime: state.task.endTime,
        }
      : {
          title: "",
          dueDate: state.defaultDate,
          assigneeId: staff[0]?.id ?? "",
        };

  const [values, setValues] = useState<TaskInput>(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [template, setTemplate] = useState<string | null>(null);

  const sortedEvents = [...events].sort((a, b) =>
    a.startDate.localeCompare(b.startDate)
  );

  /** Changes one field in the draft and clears that field's error message. */
  function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  /** Fills the title and notes from the picked template. They can still be edited after. */
  function pickTemplate(value: string) {
    setTemplate(value);
    setValues((v) => applyTemplate(v, value));
    setErrors((e) => ({ ...e, title: undefined }));
  }

  /**
   * Runs on Save. Checks the form, removes extra spaces, gives the task to the
   * parent and closes the pop-up.
   */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const title = values.title.trim();
    const next: FormErrors = {};
    if (!title) next.title = "Enter a task name.";
    if (!values.dueDate) next.dueDate = "Choose a due date.";
    if (next.title || next.dueDate) {
      setErrors(next);
      return;
    }
    onSubmit(
      {
        ...values,
        title,
        notes: values.notes?.trim() || undefined,
        // Times and assignee are not on the form; an edited task keeps the ones it had.
      },
      state.mode === "edit" ? state.task.id : undefined
    );
    onClose();
  }

  const isEdit = state.mode === "edit";

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{isEdit ? "Edit task" : "New task"}</DialogTitle>
        <DialogDescription>
          Give it a title and due date. Link a sponsor or event so the team can find it later.
        </DialogDescription>
      </DialogHeader>

      {!isEdit && (
        <div className="grid gap-2">
          <Label htmlFor="task-template">
            Start from a template <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Select
            value={template}
            onValueChange={(v) => v && pickTemplate(v)}
            items={TASK_TEMPLATES.map((t) => ({ value: t.value, label: t.label }))}
          >
            <SelectTrigger id="task-template" className="w-full">
              <SelectValue placeholder="Choose a common task" />
            </SelectTrigger>
            <SelectContent>
              {TASK_TEMPLATES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="grid gap-2">
        <Label htmlFor="task-title">Task title</Label>
        <Input
          id="task-title"
          value={values.title}
          onChange={(e) => update("title", e.target.value)}
          placeholder="e.g. Send logo files to printer"
          autoComplete="off"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "task-title-error" : undefined}
          autoFocus
        />
        {errors.title && (
          <p id="task-title-error" className="text-sm text-destructive">
            {errors.title}
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="task-notes">
          Task information <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="task-notes"
          value={values.notes ?? ""}
          onChange={(e) => update("notes", e.target.value)}
          placeholder="What needs to happen, contacts, file locations"
          rows={3}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid min-w-0 gap-2">
          <Label htmlFor="task-sponsor">Sponsor</Label>
          <Select
            value={values.sponsorId ?? NONE}
            items={[{ value: NONE, label: "No sponsor" }, ...sponsors.map((s) => ({ value: s.id, label: s.name }))]}
            onValueChange={(v) => update("sponsorId", v === NONE ? undefined : v)}
          >
            <SelectTrigger id="task-sponsor" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No sponsor</SelectItem>
              {sponsors.map((sponsor) => (
                <SelectItem key={sponsor.id} value={sponsor.id}>
                  {sponsor.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid min-w-0 gap-2">
          <Label htmlFor="task-event">Event</Label>
          <Select
            value={values.eventId ?? NONE}
            items={[
              { value: NONE, label: "No event" },
              ...sortedEvents.map((e) => ({ value: e.id, label: `${e.name} (${formatShortDate(e.startDate)})` })),
            ]}
            onValueChange={(v) => update("eventId", v === NONE ? undefined : v)}
          >
            <SelectTrigger id="task-event" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>No event</SelectItem>
              {sortedEvents.map((event) => (
                <SelectItem key={event.id} value={event.id}>
                  {event.name} ({formatShortDate(event.startDate)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid min-w-0 gap-2">
          <Label htmlFor="task-due">Due date</Label>
          <Input
            id="task-due"
            type="date"
            value={values.dueDate}
            onChange={(e) => update("dueDate", e.target.value)}
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? "task-due-error" : undefined}
          />
          {errors.dueDate && (
            <p id="task-due-error" className="text-sm text-destructive">
              {errors.dueDate}
            </p>
          )}
        </div>
      </div>

      <FormErrorSummary errors={errors} />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">{isEdit ? "Save changes" : "Add task"}</Button>
      </DialogFooter>
    </form>
  );
}
