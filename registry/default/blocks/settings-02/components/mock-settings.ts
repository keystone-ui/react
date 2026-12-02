import type { AccountProfile, Preferences } from "@/components/account-model";
import type {
  AuditEvent,
  BillingCycle,
  PlanId,
} from "@/components/billing-model";
import type {
  Channel,
  Member,
  QuietHours,
  Role,
  Session,
  SlackUpdate,
  Tag,
  WorkspaceDetails,
} from "@/components/workspace-model";

/**
 * The demo's "now", fixed so examples read the same on every visit and the
 * server and the browser render the same text. In an app, use the real date.
 */
export const DEMO_NOW = new Date(Date.UTC(2026, 10, 29, 12));
export const DEMO_NOW_MS = DEMO_NOW.getTime();

export const SAVED_PROFILE: AccountProfile = {
  email: "ada@keystoneui.io",
  jobTitle: "Head of Engineering",
  name: "Ada Lovelace",
  phone: "",
};

export const SAVED_PREFERENCES: Preferences = {
  dateFormat: "dmy",
  density: "comfortable",
  language: "en-GB",
  layout: "modern",
  reduceMotion: false,
  shortcutHints: true,
  theme: "system",
  timeZone: "Europe/London",
  weekStart: "monday",
};

export const LANGUAGES: Record<string, string> = {
  de: "Deutsch",
  "en-GB": "English (UK)",
  "en-US": "English (US)",
  es: "Español",
  fr: "Français",
  ja: "日本語",
  pt: "Português",
  ro: "Română",
};

export const TIME_ZONES: Record<string, string> = {
  "America/Los_Angeles": "Los Angeles",
  "America/New_York": "New York",
  "America/Sao_Paulo": "São Paulo",
  "Asia/Kolkata": "Kolkata",
  "Asia/Singapore": "Singapore",
  "Asia/Tokyo": "Tokyo",
  "Australia/Sydney": "Sydney",
  "Europe/Berlin": "Berlin",
  "Europe/Bucharest": "Bucharest",
  "Europe/London": "London",
  UTC: "Coordinated Universal Time",
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = DEMO_NOW.getTime();

/** Who "you" are in the demo: the owner, so every admin control shows. */
export const CURRENT_MEMBER_ID = "m1";

export const MEMBERS: Member[] = [
  {
    email: "ada@keystoneui.io",
    id: "m1",
    lastActiveAt: NOW,
    name: "Ada Lovelace",
    role: "owner",
    twoFactor: true,
  },
  {
    email: "grace@keystoneui.io",
    id: "m2",
    lastActiveAt: NOW - 2 * HOUR,
    name: "Grace Hopper",
    role: "admin",
    twoFactor: true,
  },
  {
    email: "alan@keystoneui.io",
    id: "m3",
    lastActiveAt: NOW - 26 * HOUR,
    name: "Alan Turing",
    role: "member",
    twoFactor: false,
  },
  {
    email: "katherine@keystoneui.io",
    id: "m4",
    lastActiveAt: NOW - 3 * DAY,
    name: "Katherine Johnson",
    role: "member",
    twoFactor: true,
  },
  {
    email: "edsger@keystoneui.io",
    id: "m5",
    lastActiveAt: NOW - 9 * DAY,
    name: "Edsger Dijkstra",
    role: "member",
    twoFactor: false,
  },
  {
    email: "margaret.hamilton.consulting@outlook.com",
    id: "m6",
    lastActiveAt: NOW - 34 * DAY,
    name: "Margaret Hamilton",
    role: "guest",
    twoFactor: false,
  },
];

export interface Invite {
  email: string;
  id: string;
  role: Exclude<Role, "owner">;
  /** When it was sent, in epoch milliseconds. */
  sentAt: number;
}

export const INVITES: Invite[] = [
  {
    email: "barbara@keystoneui.io",
    id: "i1",
    role: "member",
    sentAt: NOW - 2 * DAY,
  },
  {
    email: "linus@keystoneui.io",
    id: "i2",
    role: "admin",
    sentAt: NOW - 6 * HOUR,
  },
];

export const SAVED_WORKSPACE: WorkspaceDetails = {
  currency: "GBP",
  fiscalYearStart: "april",
  name: "Analytical Engines",
  slug: "analytical-engines",
};

export const SAVED_WORKSPACE_ICON = "settings blue";

/** Addresses other workspaces already hold, for the URL check. */
export const TAKEN_SLUGS = ["acme", "globex", "initech"];

export const CURRENCIES: Record<string, string> = {
  AUD: "Australian dollar (AUD)",
  CAD: "Canadian dollar (CAD)",
  EUR: "Euro (EUR)",
  GBP: "Pound sterling (GBP)",
  JPY: "Japanese yen (JPY)",
  RON: "Romanian leu (RON)",
  USD: "US dollar (USD)",
};

export const MONTHS: Record<string, string> = {
  january: "January",
  february: "February",
  march: "March",
  april: "April",
  may: "May",
  june: "June",
  july: "July",
  august: "August",
  september: "September",
  october: "October",
  november: "November",
  december: "December",
};

export interface SecuritySettings {
  allowedDomains: string[];
  requireTwoFactor: boolean;
  /** Minutes of inactivity before sign-out; 0 means never. */
  sessionTimeout: number;
}

export const SAVED_SECURITY: SecuritySettings = {
  allowedDomains: ["keystoneui.io"],
  requireTwoFactor: false,
  sessionTimeout: 7 * 24 * 60,
};

export const SESSION_TIMEOUTS: Record<string, string> = {
  "0": "Never",
  "60": "After 1 hour",
  "480": "After 8 hours",
  "1440": "After 1 day",
  "10080": "After 7 days",
  "43200": "After 30 days",
};

export const SESSIONS: Session[] = [
  {
    current: true,
    device: "Chrome on macOS",
    id: "s1",
    lastActiveAt: NOW,
    location: "London, UK",
  },
  {
    current: false,
    device: "Safari on iPhone",
    id: "s2",
    lastActiveAt: NOW - 2 * HOUR,
    location: "London, UK",
  },
  {
    current: false,
    device: "Firefox on Windows",
    id: "s3",
    lastActiveAt: NOW - 3 * DAY,
    location: "Bucharest, RO",
  },
];

export type NotificationEvent =
  | "mentions"
  | "assigned"
  | "comments"
  | "status"
  | "security";

export const NOTIFICATION_EVENTS: {
  description: string;
  id: NotificationEvent;
  label: string;
  /** Channels that stay on whatever you choose. */
  locked?: readonly Channel[];
}[] = [
  {
    description: "Someone @mentions you.",
    id: "mentions",
    label: "Mentions",
  },
  {
    description: "A task or record is assigned to you.",
    id: "assigned",
    label: "Assigned to you",
  },
  {
    description: "Replies on things you created or follow.",
    id: "comments",
    label: "Comments",
  },
  {
    description: "Something you follow changes status.",
    id: "status",
    label: "Status changes",
  },
  {
    description: "Sign-ins from a new device, and password changes.",
    id: "security",
    label: "Security alerts",
    locked: ["email"],
  },
];

export interface NotificationSettings {
  channels: Record<NotificationEvent, Channel[]>;
  quietHours: QuietHours;
  slack: { channel: string; enabled: boolean; updates: SlackUpdate[] };
  summary: boolean;
  /** Minutes after midnight. */
  summaryAt: number;
}

export const SAVED_NOTIFICATIONS: NotificationSettings = {
  channels: {
    assigned: ["inApp", "email", "push"],
    comments: ["inApp"],
    mentions: ["inApp", "email", "push"],
    security: ["inApp", "email"],
    status: ["inApp"],
  },
  quietHours: { days: [1, 2, 3, 4, 5], enabled: true, from: 1320, until: 420 },
  slack: {
    channel: "#renewals",
    enabled: true,
    updates: ["mentions", "replies"],
  },
  summary: true,
  summaryAt: 480,
};

// ---------------------------------------------------------------------------
// Billing
// ---------------------------------------------------------------------------

export interface BillingSettings {
  billingEmail: string;
  cycle: BillingCycle;
  plan: PlanId;
}

export const SAVED_BILLING: BillingSettings = {
  billingEmail: "accounts@keystoneui.io",
  cycle: "monthly",
  plan: "team",
};

/** The current billing period: 1 to 30 November in the demo. */
export const BILLING_PERIOD = {
  end: Date.UTC(2026, 11, 1),
  start: Date.UTC(2026, 10, 1),
};

export const USAGE = {
  apiCalls: { limit: 100_000, used: 96_500 },
  storageGb: { limit: 50, used: 21.6 },
};

export type CardBrand = "visa" | "mastercard" | "amex";

export interface PaymentCard {
  brand: CardBrand;
  default: boolean;
  /** MM/YY */
  expires: string;
  id: string;
  last4: string;
}

export const PAYMENT_CARDS: PaymentCard[] = [
  { brand: "visa", default: true, expires: "01/31", id: "c1", last4: "0323" },
  {
    brand: "mastercard",
    default: false,
    expires: "09/30",
    id: "c2",
    last4: "9686",
  },
  { brand: "amex", default: false, expires: "08/30", id: "c3", last4: "1008" },
];

export type InvoiceStatus = "paid" | "due" | "failed";

export interface Invoice {
  amount: number;
  /** Epoch milliseconds. */
  issuedAt: number;
  number: string;
  status: InvoiceStatus;
}

export const INVOICES: Invoice[] = [
  {
    amount: 6000,
    issuedAt: Date.UTC(2026, 10, 1),
    number: "KS-0042",
    status: "due",
  },
  {
    amount: 6000,
    issuedAt: Date.UTC(2026, 9, 1),
    number: "KS-0041",
    status: "paid",
  },
  {
    amount: 5000,
    issuedAt: Date.UTC(2026, 8, 1),
    number: "KS-0040",
    status: "failed",
  },
  {
    amount: 5000,
    issuedAt: Date.UTC(2026, 7, 1),
    number: "KS-0039",
    status: "paid",
  },
];

// ---------------------------------------------------------------------------
// API keys and webhooks
// ---------------------------------------------------------------------------

export type ApiScope = "read" | "write";

export interface ApiKey {
  createdAt: number;
  id: string;
  /** Last request made with the key, or null if never used. */
  lastUsedAt: number | null;
  name: string;
  scope: ApiScope;
  /** The key itself. In an app the server keeps only a hash of it. */
  secret: string;
}

export const API_KEYS: ApiKey[] = [
  {
    createdAt: NOW - 120 * DAY,
    id: "k1",
    lastUsedAt: NOW - 4 * 60 * 1000,
    name: "Production sync",
    scope: "write",
    secret: "ks_live_Q7rTz2mWb9XcK4pLs8VnYd3HfJ6aGe1u",
  },
  {
    createdAt: NOW - 14 * DAY,
    id: "k2",
    lastUsedAt: null,
    name: "Reporting dashboard",
    scope: "read",
    secret: "ks_live_m3NcB8vQx1ZsR5tYk7WpL2hDg9Ja4FeU",
  },
];

export const WEBHOOK_EVENTS: Record<string, string> = {
  "invoice.paid": "Invoice paid",
  "member.joined": "Member joined",
  "member.removed": "Member removed",
  "record.created": "Record created",
  "record.updated": "Record updated",
};

export interface Webhook {
  events: string[];
  id: string;
  /** Signs each delivery so the receiver can check it came from us. */
  signingSecret: string;
  url: string;
}

export const WEBHOOKS: Webhook[] = [
  {
    events: ["record.created", "record.updated"],
    id: "w1",
    signingSecret: "whsec_9fK2mQ7xR4tB8nV1cZ5wL3",
    url: "https://hooks.analytical-engines.com/keystone",
  },
];

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export const AUDIT_EVENTS: AuditEvent[] = [
  {
    action: "changed the role of",
    actor: "Grace Hopper",
    at: NOW - 25 * 60 * 1000,
    changes: [{ after: "Admin", before: "Member", field: "Role" }],
    id: "e1",
    ip: "81.2.69.160",
    kind: "member",
    target: "Alan Turing",
  },
  {
    action: "turned on",
    actor: "Ada Lovelace",
    at: NOW - 3 * HOUR,
    changes: [{ after: "On", before: "Off", field: "Require two-factor" }],
    id: "e2",
    ip: "81.2.69.142",
    kind: "security",
    target: "Require two-factor authentication",
  },
  {
    action: "created the API key",
    actor: "Ada Lovelace",
    at: NOW - 14 * DAY,
    id: "e3",
    ip: "81.2.69.142",
    kind: "api",
    target: "Reporting dashboard",
  },
  {
    action: "invited",
    actor: "Grace Hopper",
    at: NOW - 2 * DAY,
    id: "e4",
    ip: "81.2.69.160",
    kind: "member",
    target: "barbara@keystoneui.io",
  },
  {
    action: "changed the plan to",
    actor: "Ada Lovelace",
    at: NOW - 61 * DAY,
    changes: [
      { after: "Team", before: "Free", field: "Plan" },
      { after: "Monthly", before: "None", field: "Billing cycle" },
    ],
    id: "e5",
    ip: "81.2.69.142",
    kind: "billing",
    target: "Team",
  },
  {
    action: "renamed the workspace to",
    actor: "Ada Lovelace",
    at: NOW - 90 * DAY,
    changes: [
      {
        after: "Analytical Engines",
        before: "Difference Engine",
        field: "Name",
      },
    ],
    id: "e6",
    ip: "81.2.69.142",
    kind: "settings",
    target: "Analytical Engines",
  },
  {
    action: "signed out every session of",
    actor: "System",
    at: NOW - 5 * DAY,
    id: "e7",
    kind: "security",
    target: "Margaret Hamilton",
  },
];

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

export const TAGS: Tag[] = [
  { color: "#4ade80", count: 25, hidden: false, id: "t1", name: "B2B" },
  { color: "#38bdf8", count: 25, hidden: false, id: "t2", name: "B2C" },
  { color: "#f87171", count: 50, hidden: false, id: "t3", name: "Education" },
  { color: "#facc15", count: 25, hidden: false, id: "t4", name: "Enterprise" },
  { color: "#f9a8d4", count: 13, hidden: false, id: "t5", name: "Pre-seed" },
  { color: "#6366f1", count: 12, hidden: true, id: "t6", name: "Seed" },
  { color: "#a1a1aa", count: 0, hidden: false, id: "t7", name: "Partner" },
];
