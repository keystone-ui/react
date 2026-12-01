/**
 * The rules behind the workspace pages (General, People, Security) and the
 * Notifications page, separate from the UI so they can be tested.
 */

/** The keys whose values differ, ignoring whitespace nobody can see. */
export function changedKeys<T extends { [K in keyof T]: string }>(
  saved: T,
  draft: T
): (keyof T)[] {
  return (Object.keys(saved) as (keyof T)[]).filter(
    (key) => saved[key].trim() !== draft[key].trim()
  );
}

/**
 * A destructive action asks for a name typed back, ignoring case and outer
 * whitespace, so the button is a deliberate act rather than a reflex.
 */
export function confirmationMatches(expected: string, typed: string): boolean {
  return typed.trim().toLowerCase() === expected.trim().toLowerCase();
}

// ---------------------------------------------------------------------------
// General
// ---------------------------------------------------------------------------

export interface WorkspaceDetails {
  currency: string;
  fiscalYearStart: string;
  name: string;
  slug: string;
}

const SLUG_CHARS = /^[a-z0-9-]+$/;
const NOT_SLUG = /[^a-z0-9]+/g;
const EDGE_HYPHENS = /^-+|-+$/g;

/** Addresses the app itself uses, which no workspace can take. */
export const RESERVED_SLUGS: readonly string[] = [
  "admin",
  "api",
  "app",
  "help",
  "settings",
  "www",
];

/** A workspace URL suggested from its name: "Acme & Co." becomes "acme-co". */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(NOT_SLUG, "-")
    .replace(EDGE_HYPHENS, "")
    .slice(0, 32);
}

/** Why a workspace URL cannot be used, or null when it can. */
export function slugError(
  slug: string,
  taken: readonly string[]
): string | null {
  const value = slug.trim();
  if (value.length < 3 || value.length > 32) {
    return "Use 3 to 32 characters.";
  }
  if (!SLUG_CHARS.test(value)) {
    return "Use lowercase letters, numbers and hyphens only.";
  }
  if (value.startsWith("-") || value.endsWith("-")) {
    return "Start and end with a letter or a number.";
  }
  if (RESERVED_SLUGS.includes(value)) {
    return `“${value}” is reserved. Try another address.`;
  }
  if (taken.includes(value)) {
    return `Another workspace already uses “${value}”.`;
  }
  return null;
}

export type WorkspaceErrors = Partial<Record<keyof WorkspaceDetails, string>>;

export function workspaceErrors(
  draft: WorkspaceDetails,
  taken: readonly string[]
): WorkspaceErrors {
  const errors: WorkspaceErrors = {};
  if (draft.name.trim().length === 0) {
    errors.name = "Enter a name for the workspace.";
  }
  const slug = slugError(draft.slug, taken);
  if (slug) {
    errors.slug = slug;
  }
  return errors;
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export type Role = "owner" | "admin" | "member" | "guest";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  guest: "Guest",
  member: "Member",
  owner: "Owner",
};

/** The roles an admin can give here. Ownership moves only from General. */
export const ASSIGNABLE_ROLES: readonly Exclude<Role, "owner">[] = [
  "admin",
  "member",
  "guest",
];

export interface Member {
  email: string;
  id: string;
  /** Last activity, in epoch milliseconds. */
  lastActiveAt: number;
  name: string;
  role: Role;
  twoFactor: boolean;
}

const manages = (role: Role) => role === "owner" || role === "admin";

/**
 * Why a member's role cannot change, or null when it can. The owner's role
 * moves only by transferring ownership, and the workspace always keeps at
 * least one person who can manage it.
 */
export function roleChangeError(
  members: readonly Member[],
  memberId: string,
  next: Role
): string | null {
  const member = members.find((m) => m.id === memberId);
  if (!member) {
    return "This person is no longer in the workspace.";
  }
  if (member.role === "owner" || next === "owner") {
    return "Transfer ownership from General instead.";
  }
  const managers = members.filter((m) => manages(m.role));
  if (manages(member.role) && !manages(next) && managers.length <= 1) {
    return "Someone has to manage the workspace. Make another admin first.";
  }
  return null;
}

/** Why a member cannot be removed, or null when they can. */
export function removalError(
  members: readonly Member[],
  memberId: string
): string | null {
  const member = members.find((m) => m.id === memberId);
  if (!member) {
    return "This person is no longer in the workspace.";
  }
  if (member.role === "owner") {
    return "Transfer ownership before removing the owner.";
  }
  return null;
}

/** Members whose name or email contains the query, ignoring case. */
export function filterMembers(
  members: readonly Member[],
  query: string
): Member[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [...members];
  }
  return members.filter(
    (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIST_SEPARATORS = /[\s,;]+/;

export interface ParsedInvites {
  /** Already in the workspace or already invited. */
  alreadyIn: string[];
  /** Valid addresses outside the allowed domains. */
  blockedDomain: string[];
  invalid: string[];
  /** Ready to invite: valid, new, on an allowed domain. */
  valid: string[];
}

/**
 * Splits pasted addresses on commas, semicolons, spaces or new lines, drops
 * repeats (ignoring case), and sorts each into what can be invited and why
 * the rest cannot. An empty `allowedDomains` allows every domain.
 */
export function parseInvites(
  text: string,
  existing: readonly string[],
  allowedDomains: readonly string[]
): ParsedInvites {
  const result: ParsedInvites = {
    alreadyIn: [],
    blockedDomain: [],
    invalid: [],
    valid: [],
  };
  const known = new Set(existing.map((e) => e.toLowerCase()));
  const seen = new Set<string>();
  for (const raw of text.split(LIST_SEPARATORS)) {
    const email = raw.trim().toLowerCase();
    if (!email || seen.has(email)) {
      continue;
    }
    seen.add(email);
    if (!EMAIL_RE.test(email)) {
      result.invalid.push(raw.trim());
    } else if (known.has(email)) {
      result.alreadyIn.push(email);
    } else if (
      allowedDomains.length > 0 &&
      !allowedDomains.includes(email.split("@")[1] ?? "")
    ) {
      result.blockedDomain.push(email);
    } else {
      result.valid.push(email);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Security
// ---------------------------------------------------------------------------

const DOMAIN_RE =
  /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const LEADING_AT = /^@+/;
const URL_PREFIX = /^https?:\/\//;
const TRAILING_PATH = /\/.*$/;

/**
 * An email domain as typed ("@Acme.com", "https://acme.com/") reduced to
 * "acme.com", or null when it is not a domain.
 */
export function normalizeDomain(input: string): string | null {
  const domain = input
    .trim()
    .toLowerCase()
    .replace(URL_PREFIX, "")
    .replace(TRAILING_PATH, "")
    .replace(LEADING_AT, "");
  return DOMAIN_RE.test(domain) ? domain : null;
}

export interface Session {
  current: boolean;
  device: string;
  id: string;
  /** Last use, in epoch milliseconds. */
  lastActiveAt: number;
  location: string;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type Channel = "inApp" | "email" | "push";

export const CHANNEL_LABELS: Record<Channel, string> = {
  email: "Email",
  inApp: "In app",
  push: "Push",
};

/** Days as `Date#getDay()` numbers them: 0 is Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface QuietHours {
  days: Weekday[];
  enabled: boolean;
  /** Minutes after midnight. */
  from: number;
  /** Minutes after midnight; earlier than `from` means overnight. */
  until: number;
}

/**
 * Whether notifications are held at a moment, given as a weekday and minutes
 * after midnight. An overnight window belongs to the day it starts on, so
 * Friday 22:00 to 07:00 holds Saturday 06:00 too.
 */
export function isQuietAt(
  quiet: QuietHours,
  day: Weekday,
  minutes: number
): boolean {
  if (!quiet.enabled || quiet.from === quiet.until) {
    return false;
  }
  if (quiet.from < quiet.until) {
    return (
      quiet.days.includes(day) && minutes >= quiet.from && minutes < quiet.until
    );
  }
  const previous = ((day + 6) % 7) as Weekday;
  return (
    (quiet.days.includes(day) && minutes >= quiet.from) ||
    (quiet.days.includes(previous) && minutes < quiet.until)
  );
}

/** "22:00" for 1320. */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Slack
// ---------------------------------------------------------------------------

/** What a channel can be told about, in the order the picker lists them. */
export const SLACK_UPDATES = [
  { id: "mentions", label: "Mentions" },
  { id: "assigned", label: "Assigned to you" },
  { id: "replies", label: "Replies from customers" },
  { id: "deals", label: "Deals won or lost" },
  { id: "renewals", label: "Renewals coming up" },
  { id: "digest", label: "Daily digest" },
] as const;

export type SlackUpdate = (typeof SLACK_UPDATES)[number]["id"];

export type SlackPreset = "recommended" | "mine" | "customers" | "custom";

/** Named sets of updates. "custom" is whatever set matches none of them. */
export const SLACK_PRESETS: Record<
  Exclude<SlackPreset, "custom">,
  { description: string; label: string; updates: readonly SlackUpdate[] }
> = {
  customers: {
    description: "Only what customers send you",
    label: "Customer replies",
    updates: ["replies"],
  },
  mine: {
    description: "Things that need you, nothing else",
    label: "Just mine",
    updates: ["mentions", "assigned"],
  },
  recommended: {
    description: "What most teams start with",
    label: "Recommended",
    updates: ["mentions", "assigned", "replies", "deals"],
  },
};

/** The preset a set of updates matches, ignoring order; else "custom". */
export function slackPresetFor(updates: readonly SlackUpdate[]): SlackPreset {
  const chosen = new Set(updates);
  for (const [id, preset] of Object.entries(SLACK_PRESETS)) {
    if (
      preset.updates.length === chosen.size &&
      preset.updates.every((u) => chosen.has(u))
    ) {
      return id as SlackPreset;
    }
  }
  return "custom";
}

// ---------------------------------------------------------------------------
// Tags
// ---------------------------------------------------------------------------

/**
 * Tag colours are the chart slots, so a tag reads the same in a chart as in
 * a list, and the palette keeps its tested separation under colour-vision
 * deficiency. Names follow the default theme's hues.
 */
export const TAG_COLORS = {
  blue: { dot: "bg-(--chart-1)", fill: "fill-(--chart-1)", label: "Blue" },
  gray: {
    dot: "bg-muted-foreground",
    fill: "fill-muted-foreground",
    label: "Gray",
  },
  green: { dot: "bg-(--chart-2)", fill: "fill-(--chart-2)", label: "Green" },
  pink: { dot: "bg-(--chart-4)", fill: "fill-(--chart-4)", label: "Pink" },
  red: { dot: "bg-(--chart-3)", fill: "fill-(--chart-3)", label: "Red" },
  yellow: { dot: "bg-(--chart-5)", fill: "fill-(--chart-5)", label: "Yellow" },
} as const;

export type TagColor = keyof typeof TAG_COLORS;

export interface Tag {
  color: TagColor;
  /** Records carrying the tag. */
  count: number;
  /** Hidden tags stay on records but are not shown in lists or filters. */
  hidden: boolean;
  id: string;
  name: string;
}

const MAX_TAG_NAME = 24;

/**
 * Why a tag name cannot be used, or null when it can. Names are unique
 * ignoring case and outer spaces; `editingId` lets a tag keep its own name.
 */
export function tagNameError(
  name: string,
  tags: readonly Tag[],
  editingId: string | null = null
): string | null {
  const value = name.trim();
  if (!value) {
    return "Name the tag.";
  }
  if (value.length > MAX_TAG_NAME) {
    return `Keep it to ${MAX_TAG_NAME} characters.`;
  }
  const clash = tags.find(
    (t) =>
      t.id !== editingId && t.name.trim().toLowerCase() === value.toLowerCase()
  );
  return clash ? `There is already a tag called “${clash.name}”.` : null;
}
