/**
 * The map of settings-02: which pages exist, which settings each page holds,
 * and how a URL hash and a search query resolve against them. No React here,
 * so the routing and the search ranking can be tested on their own.
 *
 * The URL hash is the only source of truth for where you are. `#preferences`
 * opens a page; `#preferences-theme` opens that page and points at the row.
 */

import {
  type LucideIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
  User as UserIcon,
} from "lucide-react";

export type SettingsPageId = "profile" | "preferences";

export type SettingsGroup = "My settings";

export interface SettingsPageInfo {
  description: string;
  group: SettingsGroup;
  icon: LucideIcon;
  id: SettingsPageId;
  title: string;
}

export interface SettingEntry {
  /** The row's element id, and the hash that points at it. Unique. */
  id: string;
  /** Other words people search for, such as "dark mode" for Theme. */
  keywords?: readonly string[];
  label: string;
  page: SettingsPageId;
}

export const SETTINGS_GROUPS: readonly SettingsGroup[] = ["My settings"];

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
  const key = decodeURIComponent(hash.replace(LEADING_HASH, "")).trim();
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
