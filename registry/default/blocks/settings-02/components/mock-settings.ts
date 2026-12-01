import type { AccountProfile, Preferences } from "@/components/account-model";
import type {
  Channel,
  Member,
  QuietHours,
  Role,
  Session,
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
  summary: true,
  summaryAt: 480,
};
