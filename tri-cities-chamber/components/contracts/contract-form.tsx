
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, FileUp, Loader2, Plus, Sparkles, Ticket, Trash2 } from "lucide-react";

import { usePlannerData } from "@/components/app-shell/planner-provider";
import { useToast } from "@/components/app-shell/toast-provider";
import { Button } from "@/components/ui/button";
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
import { Card } from "@/components/ui/card";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import ReviewTasksDialog from "@/components/review-tasks-dialog/review-tasks-dialog";
import { buildDemoSummary, formatCurrency, simulateExtraction } from "@/lib/planner/contracts";
import {
  compTicketSummary,
  compTicketTotal,
  foundNothing,
  readContractText,
  ticketCountText,
  toContractGuess,
  type ContractGuess,
  type ReaderTicket,
} from "@/lib/planner/contract-reader";
import { formatShortDate, shiftISODate } from "@/lib/planner/dates";
import { suggestTasks, toTaskInput, type ProposedTask } from "@/lib/planner/proposed-tasks";
import type { PaymentInstalment } from "@/lib/planner/types";

/** Special dropdown value that means "no event chosen". */
const NONE = "none";
/** Special dropdown value that means "add a new partner using the name typed in". */
const NEW_PARTNER = "new";

/**
 * Makes a unique id for each payment row added in the form
 * (the form needs ids before the contract is saved).
 */
let rowCounter = 0;
const rowId = (prefix: string) => `${prefix}-${Date.now()}-${rowCounter++}`;

/** Scrolls a field into the middle of the screen and puts the cursor in it. */
function showField(id: string) {
  const field = document.getElementById(id);
  if (!field) return;
  field.scrollIntoView({ behavior: "smooth", block: "center" });
  field.focus({ preventScroll: true });
}

/** Error messages to show under fields that were filled in wrong. */
interface Errors {
  sponsor?: string;
  title?: string;
  amount?: string;
}

/**
 * The "New contract" page (/contracts/new).
 * You can upload a file (its text is read in the browser and pattern rules fill
 * the fields in; if nothing is found we fall back to guessing from the file name), then
 * check or edit the partner, event, amount and payments.
 * On save it creates the contract plus reminder tasks on the calendar, then
 * takes you to the new contract's page.
 */
export function ContractForm() {
  const data = usePlannerData();
  const toast = useToast();
  const { today } = data;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const readErrorBox = useRef<HTMLDivElement>(null);

  const [fileName, setFileName] = useState<string | undefined>();
  const [reading, setReading] = useState(false);
  // How the fields were filled from the file: read from its text, or guessed from its name.
  const [autoFilled, setAutoFilled] = useState<"read" | "guessed" | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  // Comp tickets found in the file: how many go to each event.
  const [compTickets, setCompTickets] = useState<ReaderTicket[]>([]);
  // The file mentions complimentary tickets that the reader could not count.
  const [ticketsNeedCheck, setTicketsNeedCheck] = useState(false);
  const [proposed, setProposed] = useState<ProposedTask[]>([]);
  const [kept, setKept] = useState<ProposedTask[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);

  const [sponsorId, setSponsorId] = useState<string>("");
  const [newPartner, setNewPartner] = useState("");
  const [eventId, setEventId] = useState<string>(NONE);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [signedDate, setSignedDate] = useState<string>(today);

  // New: dates used for contract expiration and renewal reminders.
  const [expirationDate, setExpirationDate] = useState<string>("");
  const [renewalDate, setRenewalDate] = useState<string>("");

  const [payments, setPayments] = useState<PaymentInstalment[]>([]);
  const [assigneeId, setAssigneeId] = useState(data.currentUserId);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const sortedEvents = [...data.events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const amountNumber = Number(amount);
  const scheduled = payments.reduce((n, p) => n + p.amount, 0);

  /** Puts what Claude found into the form, then opens Review tasks if it found any. */
  function applyGuess(guess: ContractGuess) {
    if (guess.sponsorId) setSponsorId(guess.sponsorId);
    else if (guess.newPartnerName) {
      setSponsorId(NEW_PARTNER);
      setNewPartner(guess.newPartnerName);
    }
    if (guess.eventId) setEventId(guess.eventId);
    if (guess.title) setTitle(guess.title);
    if (guess.amount) setAmount(String(guess.amount));
    if (guess.signedDate) setSignedDate(guess.signedDate);
    if (guess.expirationDate) setExpirationDate(guess.expirationDate);
    if (guess.renewalDate) setRenewalDate(guess.renewalDate);
    setPayments(guess.payments.map((p) => ({ ...p, id: rowId("pay"), paid: false })));
    // Keep the comp ticket counts with the contract, even if some ticket tasks are dismissed.
    setCompTickets(guess.compTickets);
    setTicketsNeedCheck(guess.ticketsNeedCheck);
    const summary = compTicketSummary(guess.compTickets);
    if (summary) setNotes((current) => (current.trim() ? `${current.trim()}\n\n${summary}` : summary));
    setProposed(guess.tasks);
    setKept([]);
    if (guess.tasks.length > 0) setReviewOpen(true);
  }

  /** The old stand-in: fills the form with best guesses from the file name only. */
  function applyFileNameGuess(fileName: string) {
    setCompTickets([]);
    setTicketsNeedCheck(false);
    const guess = simulateExtraction(fileName, data.sponsors, data.events, {
      today,
      deposit: shiftISODate(today, 14),
      balance: shiftISODate(today, 45),
    });
    if (guess.sponsorId) setSponsorId(guess.sponsorId);
    if (guess.eventId) setEventId(guess.eventId);
    if (guess.title) setTitle(guess.title);
    if (guess.amount) setAmount(String(guess.amount));
    if (guess.payments) {
      setPayments(guess.payments.map((p) => ({ ...p, id: rowId("pay") })));
    }
    const guessedSponsor = data.sponsors.find((s) => s.id === guess.sponsorId);
    const guessedEvent = data.events.find((e) => e.id === guess.eventId);
    setProposed(
      suggestTasks({
        fileName,
        eventName: guessedEvent?.name ?? guess.title ?? "",
        sponsorName: guessedSponsor?.name ?? "",
        eventDate: guessedEvent?.startDate ?? shiftISODate(today, 45),
      })
    );
    setKept([]);
    setReviewOpen(true);
  }

  /**
   * Runs when a file is chosen. Reads the file's text in the browser and fills
   * the form from it (see readContractText). If the file cannot be read, or no
   * details are found (for example a scanned PDF), it says so and falls back
   * to guessing from the file name.
   */
  async function handleFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setReading(true);
    setReadError(null);
    setErrors({});
    try {
      const { contractFileText } = await import("./contract-file-text");
      const text = await contractFileText(file);
      const result = readContractText(text, data.sponsors, data.events, file.name, today);
      if (foundNothing(result)) {
        throw new Error(
          "No payment details were found in this file (scanned PDFs have no text to read), so the fields were guessed from the file name."
        );
      }
      applyGuess(toContractGuess(result, data.sponsors, data.events, today));
      setAutoFilled("read");
    } catch (error) {
      setReadError(
        error instanceof Error && error.message
          ? error.message
          : "The file could not be read, so the fields were guessed from the file name."
      );
      applyFileNameGuess(file.name);
      setAutoFilled("guessed");
    } finally {
      setReading(false);
    }
  }

  // When a file cannot be read, bring the message into view so it is not missed.
  useEffect(() => {
    if (readError) readErrorBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [readError]);

  /** Closes the dialog and remembers the saved tasks until the contract is saved. */
  function handleReviewDone(saved: ProposedTask[]) {
    setKept(saved);
    setReviewOpen(false);
  }

  /** Adds an empty payment row, due in 30 days. */
  function addPayment() {
    setPayments((rows) => [
      ...rows,
      {
        id: rowId("pay"),
        label: rows.length === 0 ? "Full payment" : `Instalment ${rows.length + 1}`,
        dueDate: shiftISODate(today, 30),
        amount: 0,
        paid: false,
      },
    ]);
  }

  /**
   * Runs when you press Save. Checks that a partner, a title and an amount were
   * entered. If so, it adds the new partner (if needed), tidies the rows,
   * saves the contract and opens it.
   */
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    const creatingPartner = sponsorId === NEW_PARTNER;
    if (!sponsorId || (creatingPartner && !newPartner.trim())) {
      next.sponsor = creatingPartner ? "Enter the partner's name." : "Choose a partner.";
    }
    if (!title.trim()) next.title = "Enter a contract title.";
    if (!(amountNumber > 0)) next.amount = "Enter the total sponsorship amount.";
    if (next.sponsor || next.title || next.amount) {
      setErrors(next);
      // Take the user to the first field that needs fixing.
      if (next.sponsor) showField(creatingPartner ? "c-new-partner" : "c-partner");
      else if (next.title) showField("c-title");
      else showField("c-amount");
      return;
    }

    const finalSponsorId = creatingPartner
      ? data.addSponsor({ name: newPartner.trim() })
      : sponsorId;
    const sponsorName = creatingPartner
      ? newPartner.trim()
      : (data.lookups.sponsorsById.get(sponsorId)?.name ?? "The partner");
    const event = eventId === NONE ? undefined : data.lookups.eventsById.get(eventId);

    const cleanPayments = payments.map((p, i) => ({
      ...p,
      label: p.label.trim() || `Payment ${i + 1}`,
    }));
    const input = {
      title: title.trim(),
      sponsorId: finalSponsorId,
      eventId: event?.id,
      amount: amountNumber,
      status: signedDate ? ("active" as const) : ("draft" as const),
      signedDate: signedDate || undefined,

      // New: save the optional contract deadline dates.
      expirationDate: expirationDate || undefined,
      renewalDate: renewalDate || undefined,

      fileName,
      payments: cleanPayments,
      notes: notes.trim() || undefined,
    };

    const id = data.addContract(
      { ...input, summary: buildDemoSummary(input, sponsorName, event?.name) },
      { assigneeId }
    );
    for (const task of kept) {
      data.addTask(toTaskInput(task, { assigneeId, eventId: event?.id, sponsorId: finalSponsorId }));
    }
    toast({
      title: "Contract created",
      description:
        kept.length > 0
          ? `${input.title} and ${kept.length} ${kept.length === 1 ? "task" : "tasks"}`
          : input.title,
    });
    router.push(`/contracts/${id}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto grid max-w-2xl gap-6">
      <div>
        <Button render={<Link href="/contracts" />} nativeButton={false} variant="ghost" size="sm" className="-ml-3 mb-1 text-muted-foreground">
            <ArrowLeft />
            Contracts
          </Button>
        <h1 className="text-xl font-bold leading-tight">New contract</h1>
        <p className="text-sm text-muted-foreground">
          Upload the signed file and check what we found, or fill it in by hand. Reminders for
          every payment are added to the calendar for you.
        </p>
      </div>

      <section aria-label="Upload" className="grid gap-3">
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.doc,.docx"
          className="sr-only"
          aria-label="Contract file"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInput.current?.click()}
          disabled={reading}
          className="h-auto w-full flex-col gap-1.5 whitespace-normal rounded-lg border-2 border-dashed border-border px-4 py-8 text-center font-normal hover:border-primary/50 hover:bg-card hover:text-foreground disabled:opacity-70 [&_svg]:size-6"
        >
          {reading ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          ) : (
            <FileUp className="h-6 w-6 text-primary" aria-hidden />
          )}
          <span className="font-medium">
            {reading
              ? "Reading contract"
              : fileName
                ? fileName
                : "Upload the contract (PDF or Word)"}
          </span>
          <span className="text-sm text-muted-foreground">
            {fileName && !reading ? "Choose a different file" : "Tap to choose a file"}
          </span>
        </Button>
        {readError && (
          <div
            ref={readErrorBox}
            role="alert"
            className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">We couldn&rsquo;t read this file</p>
              <p className="mt-1">{readError}</p>
              <p className="mt-1">
                Check every field below before saving, or try a different PDF or Word (.docx) file.
              </p>
            </div>
          </div>
        )}
        {autoFilled && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-md bg-signature-soft px-3 py-2 text-sm text-signature-foreground"
          >
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              {autoFilled === "read"
                ? "We read the contract and filled in what we found. Check every field before saving, since unusual wording can be missed."
                : "Demo: these fields were guessed from the file name. Check every one before saving."}
            </span>
          </p>
        )}
        {ticketsNeedCheck && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-md border border-overdue/40 bg-overdue/10 px-3 py-2 text-sm text-overdue"
          >
            <Ticket className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              This contract mentions complimentary tickets, but we could not tell how many go to
              each event. Check the contract and add the comp ticket tasks by hand.
            </span>
          </p>
        )}
        {compTickets.length > 0 && (
          <section className="rounded-md border bg-card px-3 py-3 text-sm" aria-labelledby="comp-tickets-title">
            <h2 id="comp-tickets-title" className="flex items-center gap-2 font-semibold">
              <Ticket className="h-4 w-4 text-primary" aria-hidden />
              Comp tickets in this contract
            </h2>
            <ul className="mt-2 divide-y">
              {compTickets.map((t) => (
                <li key={`${t.unit}-${t.event}-${t.timesPerYear ?? 1}`} className="flex items-baseline justify-between gap-3 py-1.5">
                  <span>{t.event}</span>
                  <span className="shrink-0 text-right font-semibold tabular-nums">
                    {ticketCountText(t)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 flex justify-between gap-3 border-t pt-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{compTicketTotal(compTickets)}</span>
            </p>
            <p className="mt-2 text-muted-foreground">
              Each one is also a task in Review tasks, and this list is added to the notes below.
            </p>
          </section>
        )}
        {proposed.length > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-md border bg-card px-3 py-2 text-sm">
            <p role="status">
              {kept.length > 0
                ? `${kept.length} ${kept.length === 1 ? "task" : "tasks"} from the file will be added with this contract.`
                : "No tasks from the file saved yet."}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => setReviewOpen(true)}>
              Review tasks
            </Button>
          </div>
        )}
      </section>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-base font-semibold">Details</legend>

        <div className="grid gap-2">
          <Label htmlFor="c-partner">Partner</Label>
          <Select
            value={sponsorId || null}
            onValueChange={setSponsorId}
            items={[
              ...data.sponsors.map((s) => ({ value: s.id, label: s.name })),
              { value: NEW_PARTNER, label: "Add a new partner" },
            ]}
          >
            <SelectTrigger id="c-partner" aria-invalid={Boolean(errors.sponsor)}>
              <SelectValue placeholder="Choose a partner" />
            </SelectTrigger>
            <SelectContent>
              {data.sponsors.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
              <SelectItem value={NEW_PARTNER}>Add a new partner</SelectItem>
            </SelectContent>
          </Select>
          {sponsorId === NEW_PARTNER && (
            <Input
              id="c-new-partner"
              value={newPartner}
              onChange={(e) => setNewPartner(e.target.value)}
              placeholder="New partner name"
              aria-label="New partner name"
              autoComplete="off"
            />
          )}
          {errors.sponsor && <p className="text-sm text-destructive">{errors.sponsor}</p>}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="c-event">Event</Label>
          <Select
            value={eventId}
            onValueChange={setEventId}
            items={[
              { value: NONE, label: "Not tied to one event" },
              ...sortedEvents.map((e) => ({ value: e.id, label: `${e.name} (${formatShortDate(e.startDate)})` })),
            ]}
          >
            <SelectTrigger id="c-event">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Not tied to one event</SelectItem>
              {sortedEvents.map((event) => (
                <SelectItem key={event.id} value={event.id}>
                  {event.name} ({formatShortDate(event.startDate)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="c-title">Contract title</Label>
          <Input
            id="c-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Gala Presenting Sponsor"
            autoComplete="off"
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="c-amount">Total amount (CAD)</Label>
            <Input
              id="c-amount"
              type="number"
              inputMode="decimal"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5000"
              aria-invalid={Boolean(errors.amount)}
            />
            {errors.amount && <p className="text-sm text-destructive">{errors.amount}</p>}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-signed">
              Date signed <span className="font-normal text-muted-foreground">(blank = draft)</span>
            </Label>
            <Input
              id="c-signed"
              type="date"
              value={signedDate}
              onChange={(e) => setSignedDate(e.target.value)}
            />
          </div>
        </div>

        {/* New: contract expiration and renewal date fields. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="c-expiration">
              Contract expiration date (optional)
            </Label>
            <Input
              id="c-expiration"
              type="date"
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="c-renewal">
              Contract renewal review date (optional)
            </Label>
            <Input
              id="c-renewal"
              type="date"
              value={renewalDate}
              onChange={(e) => setRenewalDate(e.target.value)}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-base font-semibold">Payments</legend>
        {payments.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Add each instalment so a reminder lands on the calendar.
          </p>
        )}
        {payments.map((p, i) => (
          <Card key={p.id} className="grid gap-2 rounded-md p-3 sm:grid-cols-[1fr_9rem_7rem_auto] sm:items-end">
            <div className="grid gap-1.5">
              <Label htmlFor={`pay-label-${p.id}`} className="text-xs">Label</Label>
              <Input
                id={`pay-label-${p.id}`}
                value={p.label}
                onChange={(e) =>
                  setPayments((rows) => rows.map((r) => (r.id === p.id ? { ...r, label: e.target.value } : r)))
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`pay-date-${p.id}`} className="text-xs">Due</Label>
              <Input
                id={`pay-date-${p.id}`}
                type="date"
                value={p.dueDate}
                onChange={(e) =>
                  setPayments((rows) => rows.map((r) => (r.id === p.id ? { ...r, dueDate: e.target.value } : r)))
                }
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`pay-amt-${p.id}`} className="text-xs">Amount</Label>
              <Input
                id={`pay-amt-${p.id}`}
                type="number"
                inputMode="decimal"
                min={0}
                value={p.amount || ""}
                onChange={(e) =>
                  setPayments((rows) => rows.map((r) => (r.id === p.id ? { ...r, amount: Number(e.target.value) } : r)))
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove payment ${i + 1}`}
              onClick={() => setPayments((rows) => rows.filter((r) => r.id !== p.id))}
            >
              <Trash2 />
            </Button>
          </Card>
        ))}
        {payments.length > 0 && amountNumber > 0 && scheduled !== amountNumber && (
          <p role="status" className="text-sm text-overdue">
            Payments add up to {formatCurrency(scheduled)}, but the contract total is{" "}
            {formatCurrency(amountNumber)}.
          </p>
        )}
        <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={addPayment}>
          <Plus />
          Add payment
        </Button>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-base font-semibold">Follow-up</legend>
        <div className="grid gap-2">
          <Label htmlFor="c-assignee">Who gets the reminders</Label>
          <Select
            value={assigneeId}
            onValueChange={setAssigneeId}
            items={data.staff.map((p) => ({ value: p.id, label: p.name }))}
          >
            <SelectTrigger id="c-assignee">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.staff.map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="c-notes">
            Notes <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea id="c-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </div>
      </fieldset>

      <FormErrorSummary errors={errors} />

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button render={<Link href="/contracts" />} nativeButton={false} variant="outline">Cancel</Button>
        <Button type="submit" disabled={reading}>
          Save contract
        </Button>
      </div>
      <ReviewTasksDialog
        open={reviewOpen}
        tasks={proposed}
        onDone={handleReviewDone}
        onClose={() => setReviewOpen(false)}
      />
    </form>
  );
}
