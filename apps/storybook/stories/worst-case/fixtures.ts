/**
 * Worst-case fixtures for the hidden `Testing/Worst case/…` stories.
 *
 * Every value is something a real user produces (or the longest a backend
 * plausibly accepts), never random filler: a designer can wave away
 * "aaaaaaaa…", not "Aleksandra Wiśniewska-Kowalczyk". Groups follow the
 * break-ui catalog: people and names, emails/URLs/ids, labels and copy,
 * numbers and money, collections, time, images, states.
 *
 * Rules for this file:
 * - Emails and URLs use `example.com`, `example.org` or `.test` only.
 * - Images never reach the network: inline `data:` URIs, and a same-origin
 *   path that 404s for the broken one.
 * - Never import these into `apps/docs/demos`: demos are installable source.
 */

// ---------------------------------------------------------------------------
// People and names
// ---------------------------------------------------------------------------

/** Names that break layout, initials, sorting or direction. */
export const NAMES = {
  /** Long, hyphenated, diacritics; the hyphen is a line-break point. */
  longHyphenated: "Aleksandra Wiśniewska-Kowalczyk",
  /** Long with a suffix; naive first + last initials give "CI". */
  withSuffix: "Christopher Alexander Montgomery III",
  /** Long and compound; overflows single-line rows. */
  longCompound: "Konstantin Oberhauser-Wettstein",
  /** Two letters; leaves a name column mostly empty. */
  twoLetters: "Jo",
  /** One letter; one-character initials, a tiny click target. */
  oneLetter: "J",
  /** Leading accented capital; initials "ÓÓ". */
  accentedCapital: "Ólafur Darri Ólafsson",
  /** Stacked Vietnamese diacritics; clipped by a tight line-height. */
  stackedDiacritics: "Đặng Thị Ngọc Hân",
  /** CJK, no spaces; breaks anywhere, one "word" for initials. */
  cjk: "王秀英",
  /** Right-to-left script. */
  rtl: "نور الهدى عبد الرحمن",
  /** Apostrophe and accents; escaping, initials, search. */
  apostrophe: "Seán O'Brien-Ó Súilleabháin",
  /** Lowercase particles; initials and "last name" sorting. */
  particles: "María José de la Cruz y Fernández",
  /** All lowercase; initials should still be uppercase. */
  lowercase: "dana",
  /** Emoji first; `.charAt(0)` returns half a surrogate pair. */
  emojiFirst: "🦊 Fox",
  /** ZWJ emoji sequence; `.length` is 7, slicing breaks it apart. */
  zwjEmoji: "👩🏽‍💻 Priya",
  /** Leading, trailing and repeated spaces. */
  extraSpaces: "  Sam   Lee ",
} as const;

/**
 * Initials as a careful app derives them (grapheme clusters, first and last
 * word, suffixes skipped), for parts such as `AvatarFallback` that render
 * whatever initials they are given. `widest` is the widest Latin pair.
 */
export const INITIALS = {
  widest: "MW",
  longHyphenated: "AW",
  withSuffix: "CM",
  oneLetter: "J",
  accentedCapital: "ÓÓ",
  stackedDiacritics: "ĐH",
  cjk: "王",
  /** Arabic names rarely take Latin-style initials: the first letter. */
  rtl: "ن",
  emojiFirst: "🦊",
  zwjEmoji: "👩🏽‍💻",
} as const;

export type WorstCaseStatus = "active" | "invited" | "expired" | "suspended";

export interface WorstCasePerson {
  avatarUrl?: string;
  email: string;
  id: string;
  initials?: string;
  /** Missing for an invite that has only an email. */
  name?: string;
  role?: string;
  status: WorstCaseStatus;
}

// ---------------------------------------------------------------------------
// Emails, URLs, identifiers
// ---------------------------------------------------------------------------

/** Unbreakable strings: no spaces, so the browser has nowhere to wrap. */
export const EMAILS = {
  long: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
  shortest: "a@b.test",
  plusAddressed: "first.last+billing-notifications@example.com",
  manySubdomains: "ops@sub.department.region.example.test",
} as const;

export const URLS = {
  long: "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved",
} as const;

export const IDS = {
  uuid: "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f",
} as const;

export const FILE_NAMES = {
  /** End-truncation hides the version and the extension. */
  document: "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf",
  /** Unbreakable, uppercase extension. */
  camera: "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC",
} as const;

export const HANDLES = {
  shortest: "@a",
  longest: "@thisisaverylongusernamethatisallowed",
} as const;

// ---------------------------------------------------------------------------
// Labels, titles and copy from data
// ---------------------------------------------------------------------------

export const LABELS = {
  longJobTitle: "Senior Product Design Engineer, Platform Infrastructure",
  longStatus: "Invitation expired 12 days ago",
  /** German compound, 30 characters, no break opportunity. */
  germanCompound: "Benachrichtigungseinstellungen",
  /** "Privacy & security" in French: translated copy runs about 30% longer. */
  frenchExpansion: "Paramètres de confidentialité et de sécurité",
  /** One tag wider than its container. */
  longTag: "customer-feedback-from-enterprise-onboarding",
  untitled: "Untitled",
  empty: "",
  blank: "   ",
  /** Must render as literal text, never as markup. */
  markup: "<script>alert(1)</script>",
  entity: "&amp;",
  markdown: "**bold**",
  /** A newline in a single-line field. */
  multiline: "Line one\nLine two",
} as const;

/** Twelve tags on one item: a row that wraps into a wall without a "+8". */
export const TAGS = [
  "design",
  "frontend",
  "q3",
  "urgent",
  "needs-review",
  "accessibility",
  "mobile",
  "customer-feedback",
  "blocked",
  "onboarding",
  "billing",
  "release-2.4",
] as const;

/** A pasted description of about 2,000 characters. */
export const LONG_DESCRIPTION = [
  "Following Thursday's incident review, we agreed to move the EU billing workers onto the new queue before the Q3 launch. The current workers retry failed invoices every 30 seconds without backoff, which is what turned a 4-minute payment-provider outage into 47 minutes of duplicate charge attempts and 1,284 support tickets.",
  "Scope for this ticket: introduce exponential backoff with jitter (base 2s, cap 5m), move the retry state from the worker's memory into the invoices table so a deploy no longer resets it, and add an idempotency key per invoice and attempt so the provider rejects duplicates on its side as well. The dashboard gets a new panel for queue depth and the age of the oldest message, with an alert at 10 minutes.",
  "Out of scope: the US workers (tracked separately, they already use the shared queue), the refund flow, and any change to customer-facing emails. Legal has approved the wording of the apology credit, which finance will issue manually from the list attached to this ticket.",
  "Testing: replay last Thursday's provider responses against staging with the fault injector, including the 502s with an empty body that the old client parsed as success. Load test at three times the end-of-month peak, and confirm that a worker killed mid-attempt leaves the invoice retryable rather than stuck in processing.",
  "Open questions for the review: do we cap the total number of attempts per invoice, or only the delay? Who owns the alert after hours while the payments rotation is short-staffed? Should the queue panel live on the billing dashboard or the platform one?",
  "Rollout: dark-launch behind the billing-queue-v2 flag for internal workspaces on Monday, 5% of EU workspaces on Wednesday, 100% the following Tuesday if the error budget holds. Rollback is flipping the flag; the old workers stay deployed until the end of the quarter. Please leave review comments on the design doc rather than here, so the discussion stays in one place.",
].join("\n\n");

// ---------------------------------------------------------------------------
// Numbers and money
// ---------------------------------------------------------------------------

export const NUMBERS = {
  zero: 0,
  one: 1,
  /** Needs a thousands separator. */
  thousands: 1284,
  /** Count badge width; compact form "1M" where precision doesn't matter. */
  million: 1_000_000,
  /** As currency: $12,345,678.90, which overflows totals columns. */
  currency: 12_345_678.9,
  negative: -42.5,
  /** 0.30000000000000004 when rendered raw. */
  floatSum: 0.1 + 0.2,
  /** Progress past its bounds. */
  overPercent: 142,
  negativePercent: -3,
} as const;

/** Values that render literally when nothing guards them. */
export const MISSING_NUMBERS = [null, undefined, Number.NaN] as const;

/** Locales whose separators differ: 1,284 / 1.284 / ١٬٢٨٤. */
export const LOCALES = ["en-US", "de-DE", "ar-EG"] as const;

/** A value that changes live and gains a digit. */
export const LIVE_VALUES = [99, 100] as const;

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

/** List lengths that break: none, one, a page, a page plus one, unpaginated. */
export const COUNTS = {
  empty: 0,
  one: 1,
  pageSize: 40,
  pageSizePlusOne: 41,
  huge: 1284,
} as const;

/** `count` items made by `make`, for lists that need a realistic length. */
export function manyItems<T>(count: number, make: (index: number) => T): T[] {
  return Array.from({ length: count }, (_, index) => make(index));
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/** An SVG data URI with intrinsic `width` and `height`. */
function svgImage(width: number, height: number, body: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const IMAGE_SIZES = {
  panorama: { width: 4000, height: 200 },
  tall: { width: 200, height: 4000 },
} as const;

export const IMAGES = {
  /** Same origin, 404s: the fallback must replace the broken-image icon. */
  missing: "/__worst-case-missing.png",
  /** A 4000×200 panorama: distorts without `object-fit: cover`. */
  panorama: svgImage(
    IMAGE_SIZES.panorama.width,
    IMAGE_SIZES.panorama.height,
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2e5"/><stop offset="1" stop-color="#f3d9b1"/></linearGradient></defs><rect width="4000" height="200" fill="url(#sky)"/><path d="M0 150 L600 90 L1100 140 L1700 70 L2300 130 L2900 80 L3500 135 L4000 100 L4000 200 L0 200 Z" fill="#3f5a4a"/>'
  ),
  /** A 200×4000 tall image, such as a long screenshot. */
  tall: svgImage(
    IMAGE_SIZES.tall.width,
    IMAGE_SIZES.tall.height,
    '<rect width="200" height="4000" fill="#e8e4dc"/><rect x="20" y="20" width="160" height="40" rx="6" fill="#2f3b52"/><rect x="20" y="80" width="160" height="3860" rx="6" fill="#ffffff"/>'
  ),
  /** A dark mark on a transparent background: invisible in dark mode. */
  darkLogoOnTransparent: svgImage(
    64,
    64,
    '<path d="M8 56 L32 8 L56 56 Z" fill="#111827"/>'
  ),
} as const;

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;

/**
 * Dates around `now` that break relative-time thresholds, plus the zero
 * timestamp and an instant that falls on a different day in UTC.
 */
export function worstCaseTimes(now: Date = new Date()) {
  const monthsAgo = (months: number) => {
    const date = new Date(now);
    date.setMonth(date.getMonth() - months);
    return date;
  };
  return {
    now,
    twelveDaysAgo: new Date(now.getTime() - 12 * DAY),
    elevenMonthsAgo: monthsAgo(11),
    threeYearsAgo: monthsAgo(36),
    inThreeDays: new Date(now.getTime() + 3 * DAY),
    epoch: new Date(0),
    /** 31 Dec in Los Angeles, 1 Jan in UTC. */
    timezoneEdge: new Date("2025-12-31T23:30:00-08:00"),
  };
}

/** A duration that never rolls up to days: 1,284 hours. */
export const LONG_DURATION_HOURS = 1284;

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------

/** Every status at once, so badge widths vary in one list. */
export const STATUSES: readonly WorstCaseStatus[] = [
  "active",
  "invited",
  "expired",
  "suspended",
];

/** What an unhandled API error looks like when shown raw. */
export const RAW_ERROR =
  "TypeError: Cannot read properties of undefined (reading 'members')";

// ---------------------------------------------------------------------------
// People lists
// ---------------------------------------------------------------------------

/** The kind data most demos are built against. */
export const DEMO_PEOPLE: readonly WorstCasePerson[] = [
  {
    id: "demo-1",
    name: "Olivia Martin",
    email: "olivia.martin@example.com",
    initials: "OM",
    role: "Designer",
    status: "active",
  },
  {
    id: "demo-2",
    name: "Jackson Lee",
    email: "jackson.lee@example.com",
    initials: "JL",
    role: "Engineer",
    status: "active",
  },
  {
    id: "demo-3",
    name: "Isabella Nguyen",
    email: "isabella.nguyen@example.com",
    initials: "IN",
    role: "Product manager",
    status: "invited",
  },
];

/**
 * One dataset, many failures, spread across rows the way real data is: the
 * long name, the long email, the one-letter name, the missing avatar and the
 * broken one, the missing name, every status. The first rows matter most,
 * because they are what is on screen.
 */
export const WORST_CASE_PEOPLE: readonly WorstCasePerson[] = [
  {
    id: "person-1",
    name: NAMES.longHyphenated,
    email: "aleksandra.wisniewska-kowalczyk@example.com",
    initials: INITIALS.longHyphenated,
    role: LABELS.longJobTitle,
    avatarUrl: IMAGES.missing,
    status: "active",
  },
  {
    id: "person-2",
    name: "Bartholomew Fitzgerald",
    email: EMAILS.long,
    initials: "BF",
    avatarUrl: IMAGES.panorama,
    status: "invited",
  },
  {
    id: "person-3",
    name: NAMES.oneLetter,
    email: EMAILS.shortest,
    initials: INITIALS.oneLetter,
    status: "expired",
  },
  {
    id: "person-4",
    name: NAMES.withSuffix,
    email: "c.montgomery@example.com",
    initials: INITIALS.withSuffix,
    role: "CFO",
    avatarUrl: IMAGES.tall,
    status: "suspended",
  },
  {
    id: "person-5",
    name: NAMES.zwjEmoji,
    email: EMAILS.plusAddressed,
    initials: INITIALS.zwjEmoji,
    role: "Staff engineer",
    status: "active",
  },
  {
    id: "person-6",
    name: NAMES.cjk,
    email: "wang.xiuying@example.com",
    initials: INITIALS.cjk,
    status: "active",
  },
  {
    id: "person-7",
    name: NAMES.rtl,
    email: "nour.abdelrahman@example.test",
    initials: INITIALS.rtl,
    role: "مديرة المنتج",
    status: "active",
  },
  {
    id: "person-8",
    email: EMAILS.manySubdomains,
    status: "invited",
  },
];

/**
 * `count` people for long lists: the worst-case rows repeated, each repeat
 * plus-addressed so ids and emails stay unique, as an import would make them.
 */
export function manyPeople(count: number): WorstCasePerson[] {
  return manyItems(count, (index) => {
    const person = WORST_CASE_PEOPLE[index % WORST_CASE_PEOPLE.length];
    const round = Math.floor(index / WORST_CASE_PEOPLE.length);
    if (round === 0) {
      return person;
    }
    const [local, domain] = person.email.split("@");
    return {
      ...person,
      id: `${person.id}-${round}`,
      email: `${local}+${round}@${domain}`,
    };
  });
}
