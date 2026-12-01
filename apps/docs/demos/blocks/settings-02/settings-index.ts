/**
 * The map of settings-02: which pages exist, which settings each page holds,
 * and how a URL hash and a search query resolve against them. No React here,
 * so the routing and the search ranking can be tested on their own.
 *
 * The URL hash is the only source of truth for where you are. `#preferences`
 * opens a page; `#preferences-theme` opens that page and points at the row.
 */

import {
  Bell as BellIcon,
  Blocks as BlocksIcon,
  Bot as BotIcon,
  Braces as BracesIcon,
  CircleDot as CircleDotIcon,
  CreditCard as CreditCardIcon,
  History as HistoryIcon,
  type LucideIcon,
  PanelLeft as PanelLeftIcon,
  Settings as SettingsIcon,
  ShieldCheck as ShieldCheckIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  Tag as TagIcon,
  User as UserIcon,
  Users as UsersIcon,
} from "lucide-react";

export type SettingsPageId =
  | "profile"
  | "preferences"
  | "notifications"
  | "general"
  | "people"
  | "security"
  | "billing"
  | "audit-log"
  | "api-keys"
  | "ai-agents"
  | "apps"
  | "statuses"
  | "sidebar"
  | "tags";

export type SettingsGroup =
  | "My settings"
  | "Workspace"
  | "Features"
  | "Integrations";

export interface SettingsPageInfo {
  description: string;
  group: SettingsGroup;
  icon: LucideIcon;
  id: SettingsPageId;
  /** The page's own search takes the "/" shortcut, so the nav hides its hint. */
  ownsSlash?: boolean;
  title: string;
  /** A grid page (the app library) takes 1024px instead of 768px. */
  wide?: boolean;
}

export interface SettingEntry {
  /** The row's element id, and the hash that points at it. Unique. */
  id: string;
  /** Other words people search for, such as "dark mode" for Theme. */
  keywords?: readonly string[];
  label: string;
  page: SettingsPageId;
}

export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  "My settings",
  "Workspace",
  "Features",
  "Integrations",
];

export const SETTINGS_PAGES: readonly SettingsPageInfo[] = [
  {
    description: "How you appear to your teammates.",
    group: "My settings",
    icon: UserIcon,
    id: "profile",
    title: "Profile",
  },
  {
    description: "How the app looks and behaves for you on every device.",
    group: "My settings",
    icon: SlidersHorizontalIcon,
    id: "preferences",
    title: "Preferences",
  },
  {
    description: "What reaches you, and where.",
    group: "My settings",
    icon: BellIcon,
    id: "notifications",
    title: "Notifications",
  },
  {
    description: "The workspace's name, address and defaults.",
    group: "Workspace",
    icon: SettingsIcon,
    id: "general",
    title: "General",
  },
  {
    description: "Who has access to the workspace, and what they can do.",
    group: "Workspace",
    icon: UsersIcon,
    id: "people",
    title: "People",
  },
  {
    description: "How everyone signs in, and from where.",
    group: "Workspace",
    icon: ShieldCheckIcon,
    id: "security",
    title: "Security",
  },
  {
    description: "Your plan, what you have used, and what you have paid.",
    group: "Workspace",
    icon: CreditCardIcon,
    id: "billing",
    title: "Billing",
  },
  {
    description: "Who changed what in the workspace, and when.",
    group: "Workspace",
    icon: HistoryIcon,
    id: "audit-log",
    title: "Audit log",
  },
  {
    description:
      "The labels records carry in tables, lists and filters. Hidden tags stay on records but are not shown.",
    group: "Features",
    icon: TagIcon,
    id: "tags",
    title: "Tags",
  },
  {
    description:
      "The stages a record moves through, in order, and why a record is lost.",
    group: "Features",
    icon: CircleDotIcon,
    id: "statuses",
    title: "Statuses",
  },
  {
    description:
      "Which pages the app's sidebar shows, and in what order. Home is always shown.",
    group: "Features",
    icon: PanelLeftIcon,
    id: "sidebar",
    title: "Sidebar",
  },
  {
    description:
      "Agents answer from your workspace. Turn one off and it leaves the agent picker; the default agent stays on.",
    group: "Features",
    icon: BotIcon,
    id: "ai-agents",
    title: "AI agents",
  },
  {
    description:
      "Tools the workspace connects to, and what agents may do in them.",
    group: "Integrations",
    icon: BlocksIcon,
    id: "apps",
    ownsSlash: true,
    title: "Apps",
    wide: true,
  },
  {
    description: "Keys for the API, and the addresses we send events to.",
    group: "Integrations",
    icon: BracesIcon,
    id: "api-keys",
    title: "API keys",
  },
];

const LEADING_HASH = /^#/;

export const DEFAULT_PAGE: SettingsPageId = "profile";

export const SETTINGS_INDEX: readonly SettingEntry[] = [
  { id: "profile-name", label: "Full name", page: "profile" },
  {
    id: "profile-job-title",
    keywords: ["role", "position"],
    label: "Job title",
    page: "profile",
  },
  {
    id: "profile-email",
    keywords: ["address", "login"],
    label: "Email",
    page: "profile",
  },
  {
    id: "profile-phone",
    keywords: ["mobile", "number"],
    label: "Phone",
    page: "profile",
  },
  {
    id: "profile-delete",
    keywords: ["close account", "remove", "danger"],
    label: "Delete account",
    page: "profile",
  },
  {
    id: "preferences-theme",
    keywords: ["dark mode", "light mode", "appearance", "colour", "color"],
    label: "Theme",
    page: "preferences",
  },
  {
    id: "preferences-density",
    keywords: ["compact", "spacing", "comfortable"],
    label: "Density",
    page: "preferences",
  },
  {
    id: "preferences-layout",
    keywords: ["sidebar", "panel", "classic", "modern", "appearance"],
    label: "Layout style",
    page: "preferences",
  },
  {
    id: "preferences-language",
    keywords: ["locale", "translation"],
    label: "Language",
    page: "preferences",
  },
  {
    id: "preferences-time-zone",
    keywords: ["timezone", "region", "clock"],
    label: "Time zone",
    page: "preferences",
  },
  {
    id: "preferences-date-format",
    keywords: ["calendar", "day month year"],
    label: "Date format",
    page: "preferences",
  },
  {
    id: "preferences-week-start",
    keywords: ["monday", "sunday", "calendar"],
    label: "First day of the week",
    page: "preferences",
  },
  {
    id: "preferences-reduce-motion",
    keywords: ["animation", "accessibility"],
    label: "Reduce motion",
    page: "preferences",
  },
  {
    id: "preferences-shortcut-hints",
    keywords: ["keyboard", "hotkeys"],
    label: "Shortcut hints",
    page: "preferences",
  },
  {
    id: "notifications-channels",
    keywords: ["email", "push", "mentions", "alerts"],
    label: "Where notifications go",
    page: "notifications",
  },
  {
    id: "notifications-slack",
    keywords: ["slack", "channel", "chat", "integration"],
    label: "Slack",
    page: "notifications",
  },
  {
    id: "notifications-summary",
    keywords: ["digest", "daily email", "recap"],
    label: "Daily summary",
    page: "notifications",
  },
  {
    id: "notifications-quiet-hours",
    keywords: ["do not disturb", "dnd", "snooze", "night"],
    label: "Quiet hours",
    page: "notifications",
  },
  {
    id: "general-name",
    keywords: ["company", "organisation", "organization", "rename"],
    label: "Workspace name",
    page: "general",
  },
  {
    id: "general-url",
    keywords: ["address", "slug", "domain", "link"],
    label: "Workspace URL",
    page: "general",
  },
  {
    id: "general-icon",
    keywords: ["logo", "emoji", "avatar"],
    label: "Workspace icon",
    page: "general",
  },
  {
    id: "general-currency",
    keywords: ["money", "usd", "eur", "gbp"],
    label: "Default currency",
    page: "general",
  },
  {
    id: "general-fiscal-year",
    keywords: ["financial year", "accounting", "quarter"],
    label: "Fiscal year starts in",
    page: "general",
  },
  {
    id: "general-transfer",
    keywords: ["owner", "hand over"],
    label: "Transfer ownership",
    page: "general",
  },
  {
    id: "general-delete",
    keywords: ["remove workspace", "close", "danger"],
    label: "Delete workspace",
    page: "general",
  },
  {
    id: "people-members",
    keywords: ["team", "users", "roles", "remove", "admin"],
    label: "Members",
    page: "people",
  },
  {
    id: "people-invites",
    keywords: ["invite", "add people", "pending", "resend"],
    label: "Invitations",
    page: "people",
  },
  {
    id: "security-two-factor",
    keywords: ["2fa", "mfa", "authenticator", "two-factor"],
    label: "Require two-factor authentication",
    page: "security",
  },
  {
    id: "security-domains",
    keywords: ["allowed domains", "email domain", "invite"],
    label: "Allowed email domains",
    page: "security",
  },
  {
    id: "security-timeout",
    keywords: ["sign out", "idle", "session length"],
    label: "Session timeout",
    page: "security",
  },
  {
    id: "security-sso",
    keywords: ["saml", "sso", "okta", "scim", "single sign-on"],
    label: "Single sign-on",
    page: "security",
  },
  {
    id: "security-sessions",
    keywords: ["devices", "signed in", "log out"],
    label: "Your sessions",
    page: "security",
  },
  {
    id: "billing-plan",
    keywords: ["upgrade", "downgrade", "pricing", "subscription", "yearly"],
    label: "Current subscription",
    page: "billing",
  },
  {
    id: "billing-usage",
    keywords: ["limits", "storage", "seats", "quota", "api calls"],
    label: "Usage",
    page: "billing",
  },
  {
    id: "billing-upcoming",
    keywords: ["next invoice", "next bill", "renewal", "charge"],
    label: "Upcoming bill",
    page: "billing",
  },
  {
    id: "billing-payment",
    keywords: ["card", "credit card", "visa", "add card"],
    label: "Payment methods",
    page: "billing",
  },
  {
    id: "billing-email",
    keywords: ["receipts", "invoice email", "accounts"],
    label: "Billing email",
    page: "billing",
  },
  {
    id: "billing-invoices",
    keywords: ["receipts", "history", "payments"],
    label: "Invoices",
    page: "billing",
  },
  {
    id: "audit-log-events",
    keywords: ["history", "activity", "changes", "who changed"],
    label: "Events",
    page: "audit-log",
  },
  {
    id: "tags-list",
    keywords: ["labels", "categories", "colour", "color", "hide"],
    label: "Tags",
    page: "tags",
  },
  {
    id: "statuses-stages",
    keywords: [
      "pipeline",
      "stage",
      "status",
      "workflow",
      "won",
      "lost",
      "order",
    ],
    label: "Stages",
    page: "statuses",
  },
  {
    id: "statuses-lost-reasons",
    keywords: ["lost", "reason", "churn", "why"],
    label: "Lost reasons",
    page: "statuses",
  },
  {
    id: "sidebar-pages",
    keywords: ["navigation", "nav", "menu", "hide", "order", "reorder"],
    label: "Sidebar pages",
    page: "sidebar",
  },
  {
    id: "ai-agents-list",
    keywords: ["ai", "assistant", "bot", "model", "instructions", "prompt"],
    label: "Agents",
    page: "ai-agents",
  },
  {
    id: "ai-agents-memory",
    keywords: ["history", "conversations", "retention", "chat"],
    label: "Agent memory",
    page: "ai-agents",
  },
  {
    id: "apps-library",
    keywords: ["integrations", "connect", "marketplace", "slack", "stripe"],
    label: "App library",
    page: "apps",
  },
  {
    id: "api-keys-list",
    keywords: ["token", "developer", "integration", "revoke"],
    label: "Keys",
    page: "api-keys",
  },
  {
    id: "api-keys-webhooks",
    keywords: ["webhook", "endpoint", "events", "callback", "signing secret"],
    label: "Webhooks",
    page: "api-keys",
  },
];

export function pageInfo(id: SettingsPageId): SettingsPageInfo {
  const page = SETTINGS_PAGES.find((p) => p.id === id);
  if (!page) {
    throw new Error(`Unknown settings page: ${id}`);
  }
  return page;
}

export interface SettingsLocation {
  page: SettingsPageId;
  /** The row the hash points at, or null for the top of the page. */
  setting: string | null;
}

/**
 * Where a URL hash points. Resolved by lookup, never by splitting on "-",
 * because page ids such as `api-keys` contain one. Anything unknown opens the
 * default page rather than an empty screen.
 */
export function resolveSettingsHash(hash: string): SettingsLocation {
  let key: string;
  try {
    key = decodeURIComponent(hash.replace(LEADING_HASH, "")).trim();
  } catch {
    // A malformed escape such as "#%" must not take the page down.
    return { page: DEFAULT_PAGE, setting: null };
  }
  const page = SETTINGS_PAGES.find((p) => p.id === key);
  if (page) {
    return { page: page.id, setting: null };
  }
  const entry = SETTINGS_INDEX.find((s) => s.id === key);
  if (entry) {
    return { page: entry.page, setting: entry.id };
  }
  return { page: DEFAULT_PAGE, setting: null };
}

/** The hash for a page, or for one setting on it. */
export function settingsHref(target: SettingsPageId | string): string {
  return `#${target}`;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * How well a setting matches a query; 0 means it does not. Higher wins:
 * a label that starts with the query beats one with a word that starts with
 * it, which beats a match anywhere in the label, then a keyword, then only
 * the page's title.
 */
export function scoreSetting(entry: SettingEntry, query: string): number {
  const q = normalize(query);
  if (!q) {
    return 0;
  }
  const label = normalize(entry.label);
  if (label.startsWith(q)) {
    return 5;
  }
  if (label.split(" ").some((word) => word.startsWith(q))) {
    return 4;
  }
  if (label.includes(q)) {
    return 3;
  }
  if ((entry.keywords ?? []).some((k) => normalize(k).includes(q))) {
    return 2;
  }
  if (normalize(pageInfo(entry.page).title).startsWith(q)) {
    return 1;
  }
  return 0;
}

export interface SettingsSearchGroup {
  entries: SettingEntry[];
  page: SettingsPageInfo;
}

/**
 * The search results, grouped by page in nav order and ranked within each
 * page. Pages with no match are left out; an empty query returns nothing, so
 * the search shows the page list instead.
 */
export function searchSettings(query: string): SettingsSearchGroup[] {
  const scored = SETTINGS_INDEX.map((entry, index) => ({
    entry,
    index,
    score: scoreSetting(entry, query),
  })).filter((s) => s.score > 0);

  return SETTINGS_PAGES.map((page) => ({
    entries: scored
      .filter((s) => s.entry.page === page.id)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((s) => s.entry),
    page,
  })).filter((group) => group.entries.length > 0);
}

/**
 * Whether a "/" keypress should open the search: not while typing in a field,
 * not with a modifier held, and not when something else already handled it.
 */
export function opensSearch(event: {
  altKey: boolean;
  ctrlKey: boolean;
  defaultPrevented: boolean;
  key: string;
  metaKey: boolean;
  target: EventTarget | null;
}): boolean {
  if (event.key !== "/" || event.defaultPrevented) {
    return false;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return false;
  }
  const target = event.target as HTMLElement | null;
  if (!target || typeof target.closest !== "function") {
    return true;
  }
  return !target.closest(
    "input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='dialog'], [role='alertdialog']"
  );
}
