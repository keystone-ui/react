/**
 * The rules behind the Billing, API keys and Audit log pages, separate from
 * the UI so they can be tested. Money is in minor units (pence, cents) so
 * nothing rounds on the way.
 */

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------

export type PlanId = "free" | "team" | "business";
export type BillingCycle = "monthly" | "yearly";

export interface Plan {
  description: string;
  id: PlanId;
  /** Most people the plan holds; null for no limit. */
  maxSeats: number | null;
  name: string;
  /** Per seat, per month, billed monthly. */
  perSeatMonthly: number;
  /** Per seat, per year, billed yearly. */
  perSeatYearly: number;
}

export const PLANS: readonly Plan[] = [
  {
    description: "For trying things out with a few people.",
    id: "free",
    maxSeats: 3,
    name: "Free",
    perSeatMonthly: 0,
    perSeatYearly: 0,
  },
  {
    description: "Unlimited records, guests and integrations.",
    id: "team",
    maxSeats: 50,
    name: "Team",
    perSeatMonthly: 1000,
    perSeatYearly: 9600,
  },
  {
    description: "Audit log export, SSO and priority support.",
    id: "business",
    maxSeats: null,
    name: "Business",
    perSeatMonthly: 2000,
    perSeatYearly: 19_200,
  },
];

export function planById(id: PlanId): Plan {
  const plan = PLANS.find((p) => p.id === id);
  if (!plan) {
    throw new Error(`Unknown plan: ${id}`);
  }
  return plan;
}

/** What one bill comes to, for this many seats on this cycle. */
export function planCost(plan: Plan, cycle: BillingCycle, seats: number) {
  return (
    (cycle === "yearly" ? plan.perSeatYearly : plan.perSeatMonthly) * seats
  );
}

/** The per-seat monthly price, as paid on that cycle. */
export function perSeatPerMonth(plan: Plan, cycle: BillingCycle): number {
  return cycle === "yearly"
    ? Math.round(plan.perSeatYearly / 12)
    : plan.perSeatMonthly;
}

/** How much cheaper yearly is than twelve monthly bills, as a whole percent. */
export function yearlySavingPercent(plan: Plan): number {
  const monthlyYear = plan.perSeatMonthly * 12;
  if (monthlyYear === 0) {
    return 0;
  }
  return Math.round((1 - plan.perSeatYearly / monthlyYear) * 100);
}

/**
 * Why the workspace cannot move to a plan, or null when it can. A plan that
 * holds fewer people than the workspace has would lock someone out.
 */
export function planChangeError(target: Plan, seats: number): string | null {
  if (target.maxSeats !== null && seats > target.maxSeats) {
    const extra = seats - target.maxSeats;
    return `${target.name} holds ${target.maxSeats} people and you have ${seats}. Remove ${extra} ${extra === 1 ? "person" : "people"} first.`;
  }
  return null;
}

/** Whether moving between plans costs more ("upgrade") or less. */
export function planDirection(
  from: Plan,
  to: Plan
): "upgrade" | "downgrade" | "same" {
  if (from.id === to.id) {
    return "same";
  }
  return to.perSeatMonthly > from.perSeatMonthly ? "upgrade" : "downgrade";
}

/** "£1,234.50" for 123450 in GBP, in the given locale. */
export function formatMoney(
  minor: number,
  currency: string,
  locale = "en-GB"
): string {
  return new Intl.NumberFormat(locale, {
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
    style: "currency",
  }).format(minor / 100);
}

// ---------------------------------------------------------------------------
// Usage
// ---------------------------------------------------------------------------

export type UsageTone = "default" | "warning" | "destructive";

/** Amber from 80% of the limit, red at or over it. */
export function usageTone(used: number, limit: number): UsageTone {
  if (limit <= 0 || used >= limit) {
    return "destructive";
  }
  return used / limit >= 0.8 ? "warning" : "default";
}

/**
 * When the current pace reaches the limit, or null when it will not within
 * the billing period. Pace is the average since the period began.
 */
export function forecastLimitAt(
  used: number,
  limit: number,
  periodStart: number,
  periodEnd: number,
  now: number
): number | null {
  if (used >= limit) {
    return now;
  }
  const elapsed = now - periodStart;
  if (elapsed <= 0 || used <= 0) {
    return null;
  }
  const at = now + ((limit - used) / used) * elapsed;
  return at < periodEnd ? Math.round(at) : null;
}

// ---------------------------------------------------------------------------
// API keys and webhooks
// ---------------------------------------------------------------------------

const KEY_ALPHABET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/**
 * An API key from random bytes, so the randomness comes from the caller
 * (`crypto.getRandomValues`) and the format can be tested. 32 characters
 * after the prefix. In an app, the server creates the key, not the browser.
 */
export function apiKeyFromBytes(
  bytes: Uint8Array,
  prefix = "ks_live_"
): string {
  let body = "";
  for (const byte of bytes.slice(0, 32)) {
    body += KEY_ALPHABET[byte % KEY_ALPHABET.length];
  }
  return `${prefix}${body}`;
}

/** "ks_live_…a1B2" or "whsec_…a1B2": enough to tell keys apart, never enough to use one. */
export function maskSecret(secret: string): string {
  const prefix = secret.match(SECRET_PREFIX)?.[0] ?? "";
  return `${prefix}…${secret.slice(-4)}`;
}

const SECRET_PREFIX = /^[a-z]+_(?:[a-z]+_)?/;

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\])/;

/** Why a webhook endpoint cannot be used, or null when it can. */
export function webhookUrlError(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return "Enter a full address, like https://example.com/webhooks.";
  }
  if (url.protocol !== "https:") {
    return "Use an https:// address, so events travel encrypted.";
  }
  if (PRIVATE_HOST.test(url.hostname)) {
    return "Use an address reachable from the internet, not a local one.";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export type AuditKind = "member" | "security" | "billing" | "settings" | "api";

export const AUDIT_KIND_LABELS: Record<AuditKind, string> = {
  api: "API",
  billing: "Billing",
  member: "People",
  security: "Security",
  settings: "Settings",
};

export interface AuditEvent {
  /** What happened, as a sentence fragment: "changed the role of". */
  action: string;
  /** Who did it: a member's name, or "System". */
  actor: string;
  /** Epoch milliseconds. */
  at: number;
  /** Field-level detail, when there is any. */
  changes?: { after: string; before: string; field: string }[];
  id: string;
  ip?: string;
  kind: AuditKind;
  target: string;
}

export interface AuditFilter {
  actor: string | null;
  kind: AuditKind | null;
  query: string;
}

/** The events that match every filter set, newest first. */
export function filterAuditEvents(
  events: readonly AuditEvent[],
  filter: AuditFilter
): AuditEvent[] {
  const q = filter.query.trim().toLowerCase();
  return events
    .filter((e) => !filter.actor || e.actor === filter.actor)
    .filter((e) => !filter.kind || e.kind === filter.kind)
    .filter(
      (e) =>
        !q || `${e.actor} ${e.action} ${e.target}`.toLowerCase().includes(q)
    )
    .sort((a, b) => b.at - a.at);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const utcDay = (ms: number) => Math.floor(ms / DAY_MS);

export interface AuditDay {
  events: AuditEvent[];
  /** "Today", "Yesterday", or a date such as "Sunday, 25 October". */
  label: string;
}

/**
 * Events grouped by the UTC day they happened on, newest day first. Pass
 * events already sorted newest first (as `filterAuditEvents` returns them).
 */
export function groupAuditByDay(
  events: readonly AuditEvent[],
  now: number
): AuditDay[] {
  const today = utcDay(now);
  const format = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    weekday: "long",
  });
  const days: AuditDay[] = [];
  let current: number | null = null;
  for (const event of events) {
    const day = utcDay(event.at);
    if (day !== current) {
      current = day;
      let label = format.format(event.at);
      if (day === today) {
        label = "Today";
      } else if (day === today - 1) {
        label = "Yesterday";
      }
      days.push({ events: [], label });
    }
    days.at(-1)?.events.push(event);
  }
  return days;
}

/** How many events of each kind, for the counts on the filter chips. */
export function countAuditKinds(
  events: readonly AuditEvent[]
): Record<AuditKind, number> {
  const counts: Record<AuditKind, number> = {
    api: 0,
    billing: 0,
    member: 0,
    security: 0,
    settings: 0,
  };
  for (const event of events) {
    counts[event.kind] += 1;
  }
  return counts;
}
