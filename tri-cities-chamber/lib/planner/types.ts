/**
 * Domain types for the planner.
 *
 * Shapes are kept flat with id references so they map directly onto
 * relational tables (Supabase/Prisma) when the backend is added.
 * Dates are stored as ISO date strings ("yyyy-MM-dd") to avoid timezone drift.
 */

export type ISODate = string;

export interface Pillar {
  id: string;
  name: string;
}

/** How much a sponsor is giving. Sponsors saved before levels existed have none. */
export type SponsorLevel = "platinum" | "gold" | "silver" | "bronze";

/** A sponsor is a draft until it is published. Sponsors saved before this existed count as active. */
export type SponsorStatus = "draft" | "active";

/** One checklist line on a sponsor, kept on the sponsor itself (not a calendar task). */
export interface SponsorTodo {
  id: string;
  title: string;
  done: boolean;
}

export interface Sponsor {
  id: string;
  name: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  level?: SponsorLevel;
  notes?: string;
  status?: SponsorStatus;
  todos?: SponsorTodo[];
}

/** The values the sponsor form produces: everything on a sponsor except its id. */
export type SponsorInput = Omit<Sponsor, "id">;

export interface StaffMember {
  id: string;
  name: string;
  initials: string;
}

/**
 * The type of event: one of the Chamber's main signature events, part of a
 * repeating series, or a one-off. Events without one count as "oneOff"
 * (or "signature" when isSignature is set).
 */
export type EventCategory = "signature" | "series" | "oneOff";

export interface ChamberEvent {
  id: string;
  name: string;
  startDate: ISODate;
  /** Inclusive. Equal to startDate for single-day events. */
  endDate: ISODate;
  pillarId: string;
  isSignature: boolean;
  location?: string;
  /** Start time as 24-hour "HH:mm". Missing means an all-day event. */
  startTime?: string;
  /** End time as 24-hour "HH:mm". Only used when startTime is set. */
  endTime?: string;
  description?: string;
  /** Missing on events saved before types existed; read it with categoryOf. */
  category?: EventCategory;
  /** Free-text sponsor names typed on the Add Event page, joined with ", ". */
  sponsorName?: string;
  /** Every sponsor typed on the Add Event page (the page allows as many as needed). */
  sponsorNames?: string[];
  /** Contact email for the event. */
  email?: string;
  /** Contact phone number for the event. */
  phone?: string;
  /** Street address of the event. */
  address?: string;
  /** Name of the PDF uploaded with the event (the file itself is not stored). */
  fileName?: string;
  /** How many people are expected. Missing means unknown. */
  attendees?: number;
}

/** Fields the user can set when creating or editing an event. */
export type EventInput = Omit<ChamberEvent, "id">;

/** How urgent a task is. */
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  dueDate: ISODate;
  completed: boolean;
  assigneeId: string;
  eventId?: string;
  sponsorId?: string;
  /** Set when the task was generated from a contract payment. */
  contractId?: string;
  /** The payment this task mirrors, kept in sync both ways. */
  contractItemId?: string;
  notes?: string;
  /** How urgent the task is. Missing means it has not been set. */
  priority?: TaskPriority;
  /** Start time as 24-hour "HH:mm". Missing means the task has no set time. */
  startTime?: string;
  /** End time as 24-hour "HH:mm". Only used when startTime is set. */
  endTime?: string;
  createdAt: string;
}

export type ContractStatus = "draft" | "active" | "completed";

export interface PaymentInstalment {
  id: string;
  label: string;
  dueDate: ISODate;
  amount: number;
  paid: boolean;
}

export interface ContractSummary {
  overview: string;
  keyTerms: string[];
  /** Things staff should double-check, shown separately from key terms. */
  watchouts: string[];
}


/** A sponsorship agreement between a partner and (usually) one event. */
export interface Contract {
  id: string;
  title: string;
  sponsorId: string;
  eventId?: string;
  /** Total sponsorship value in CAD. */
  amount: number;
  status: ContractStatus;
  signedDate?: ISODate;

  /** Date when the sponsorship contract expires. */
  expirationDate?: ISODate;

  /** Date when staff should review the contract for renewal. */
  renewalDate?: ISODate;

  fileName?: string;
  payments: PaymentInstalment[];
  summary?: ContractSummary;
  notes?: string;
  createdAt: string;
}


export type ContractInput = Omit<Contract, "id" | "createdAt">;

/** A line in the shared history so everyone can see who changed what. */
export interface ActivityEntry {
  id: string;
  at: string;
  userId: string;
  message: string;
  contractId?: string;
}

export type ContractGroupBy = "none" | "event" | "partner";
export type ContractSortBy = "nextDue" | "amount" | "title" | "partner";

export type TaskStatus = "pending" | "overdue" | "completed";

/** Fields the user can set when creating or editing a task. */
export type TaskInput = Omit<Task, "id" | "createdAt" | "completed">;

export interface PlannerFilters {
  signatureOnly: boolean;
  pillarId: string | null;
  sponsorId: string | null;
  /** One specific event (calendar only). */
  eventId: string | null;
}

export const EMPTY_FILTERS: PlannerFilters = {
  signatureOnly: false,
  pillarId: null,
  sponsorId: null,
  eventId: null,
};
