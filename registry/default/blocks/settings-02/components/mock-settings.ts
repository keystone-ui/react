import type { AccountProfile, Preferences } from "@/components/account-model";

/**
 * The demo's "now", fixed so examples read the same on every visit and the
 * server and the browser render the same text. In an app, use the real date.
 */
export const DEMO_NOW = new Date(Date.UTC(2026, 10, 29, 12));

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
