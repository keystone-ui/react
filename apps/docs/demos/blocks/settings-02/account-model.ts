/**
 * The rules behind the Profile and Preferences pages, separate from the UI.
 */

export interface AccountProfile {
  email: string;
  jobTitle: string;
  name: string;
  phone: string;
}

export type ProfileErrors = Partial<Record<keyof AccountProfile, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;
const NON_DIGITS = /\D/g;

/** Field errors for a profile draft; an empty object means it can be saved. */
export function profileErrors(profile: AccountProfile): ProfileErrors {
  const errors: ProfileErrors = {};
  if (profile.name.trim().length === 0) {
    errors.name = "Enter your name.";
  }
  if (!EMAIL_RE.test(profile.email.trim())) {
    errors.email = "Enter an email address like name@example.com.";
  }
  const phone = profile.phone.trim();
  if (
    phone &&
    !(PHONE_RE.test(phone) && phone.replace(NON_DIGITS, "").length >= 7)
  ) {
    errors.phone =
      "Enter a phone number with at least 7 digits, or leave it empty.";
  }
  return errors;
}

/** The fields a draft changes, ignoring whitespace nobody can see. */
export function profileChanges(
  saved: AccountProfile,
  draft: AccountProfile
): (keyof AccountProfile)[] {
  return (Object.keys(saved) as (keyof AccountProfile)[]).filter(
    (key) => saved[key].trim() !== draft[key].trim()
  );
}

/** The draft as it is stored: every field trimmed. */
export function cleanProfile(draft: AccountProfile): AccountProfile {
  return {
    email: draft.email.trim(),
    jobTitle: draft.jobTitle.trim(),
    name: draft.name.trim(),
    phone: draft.phone.trim(),
  };
}

const NAME_SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);
const WHITESPACE = /\s+/;
const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

/**
 * The first character as the reader sees it: a whole emoji or accented
 * letter, where `text[0]` would take half of a surrogate pair.
 */
export function firstGrapheme(text: string): string {
  if (graphemes) {
    for (const { segment } of graphemes.segment(text)) {
      return segment;
    }
  }
  return Array.from(text)[0] ?? "";
}

/**
 * Up to two initials for the avatar fallback: first and last name, skipping a
 * suffix, so "Christopher Alexander Montgomery III" is CM and "María José de
 * la Cruz y Fernández" is MF. A script without case (CJK, Arabic) or an
 * emoji gets its first character alone. Splits on any run of whitespace, so
 * a no-break space or a double space still separates the names.
 */
export function nameInitials(name: string): string {
  const words = name
    .trim()
    .split(WHITESPACE)
    .filter((word) => !NAME_SUFFIXES.has(word.toLowerCase().replace(".", "")));
  const first = firstGrapheme(words[0] ?? "");
  if (first.toUpperCase() === first.toLowerCase() || words.length < 2) {
    return first.toUpperCase();
  }
  return `${first}${firstGrapheme(words.at(-1) ?? "")}`.toUpperCase();
}

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------

export type ThemePreference = "light" | "dark" | "system";
export type DensityPreference = "comfortable" | "compact";
export type LayoutPreference = "modern" | "classic";
export type DateFormatPreference = "dmy" | "mdy" | "ymd";
export type WeekStartPreference = "monday" | "sunday" | "saturday";

export interface Preferences {
  dateFormat: DateFormatPreference;
  density: DensityPreference;
  language: string;
  layout: LayoutPreference;
  reduceMotion: boolean;
  shortcutHints: boolean;
  theme: ThemePreference;
  timeZone: string;
  weekStart: WeekStartPreference;
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A date written in the chosen format, for the example beside the select.
 * Reads the UTC parts, so the server and the browser print the same text.
 */
export function formatDateExample(
  format: DateFormatPreference,
  date: Date
): string {
  const d = pad(date.getUTCDate());
  const m = pad(date.getUTCMonth() + 1);
  const y = date.getUTCFullYear();
  if (format === "mdy") {
    return `${m}/${d}/${y}`;
  }
  if (format === "ymd") {
    return `${y}-${m}-${d}`;
  }
  return `${d}/${m}/${y}`;
}

/**
 * A time zone's offset from UTC at a given moment, as "UTC+5:30". Computed at
 * that moment so daylight saving is right; unknown zones read as "UTC".
 */
export function timeZoneOffsetLabel(timeZone: string, at: Date): string {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(at);
  } catch {
    return "UTC";
  }
  const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  // Engines disagree on zero: some print "GMT", others "GMT+0".
  const label = name.replace("GMT", "UTC");
  return label === "UTC+0" ? "UTC" : label;
}
