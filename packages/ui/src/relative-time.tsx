"use client";

import * as React from "react";

import { cn } from "./utils";

// Module-scoped, so the package needs no Node types; bundlers replace the
// literal `process.env.NODE_ENV`, as they do for Base UI's own checks.
declare const process: { env: { NODE_ENV?: string } };

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The units RelativeTime picks from, as `Intl.RelativeTimeFormat` names them. */
type RelativeTimeUnit =
  | "second"
  | "minute"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "year";

interface UseRelativeTimeOptions {
  /** The instant to describe; a number is epoch milliseconds and a string is parsed with `Date.parse`, so pass ISO 8601 with `Z` or an offset: without one it is local time, which differs between server and browser. `null` or `undefined` is pending. An unparseable string, an invalid `Date` or a non-finite number is pending too, and warns in development. */
  date: Date | number | string | null | undefined;
  /** Updates the value as time passes, on one timer shared by every mounted instance. Default `true`. */
  live?: boolean;
  /** The instant the server renders against. The server render and the hydrating render use it, so their markup matches; the device clock takes over after hydration unless `live` is `false`. */
  now?: Date | number;
}

type RelativeTimeSnapshot =
  | {
      readonly isPending: true;
      readonly value: null;
      readonly unit: null;
    }
  | {
      readonly isPending: false;
      /** Negative in the past, positive in the future; `0` with `"second"` under a minute either way. */
      readonly value: number;
      readonly unit: RelativeTimeUnit;
    };

interface RelativeTimeProps
  extends Omit<
      React.ComponentProps<"time">,
      "children" | "dangerouslySetInnerHTML" | "dateTime"
    >,
    UseRelativeTimeOptions {
  /** The text and the default `title`. Defaults to `en-US`. For consistent server and client markup, pass the same locale and use compatible Intl locale data. */
  locale?: Intl.LocalesArgument;
  /** `"always"`: "1 day ago". `"auto"`: Intl's natural wording, "yesterday" or "last week". Default `"always"`. */
  numeric?: "always" | "auto";
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
/** The average Gregorian year, 365.2425 days, so 12 months make a year. */
const YEAR = 31_556_952_000;
const MONTH = YEAR / 12;

interface Step {
  /** The distance below which this unit applies. */
  readonly below: number;
  readonly size: number;
  readonly unit: RelativeTimeUnit;
}

/** The first step whose bound exceeds the distance wins. Under a minute is "now". */
const STEPS: readonly Step[] = [
  { unit: "second", size: MINUTE, below: MINUTE },
  { unit: "minute", size: MINUTE, below: HOUR },
  { unit: "hour", size: HOUR, below: DAY },
  { unit: "day", size: DAY, below: WEEK },
  { unit: "week", size: WEEK, below: 5 * WEEK },
  { unit: "month", size: MONTH, below: YEAR },
  { unit: "year", size: YEAR, below: Number.POSITIVE_INFINITY },
];

/** The largest distance from the epoch a `Date` can represent, in ms. */
const MAX_EPOCH_MS = 8.64e15;

/** Epoch ms of a valid instant, or null. A `Date` from another realm counts. */
function epochOf(value: Date | number | string | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }
  let ms: number;
  if (typeof value === "number") {
    ms = value;
  } else if (typeof value === "string") {
    ms = Date.parse(value);
  } else {
    try {
      ms = Date.prototype.getTime.call(value);
    } catch {
      ms = Number.NaN;
    }
  }
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_EPOCH_MS) {
    return null;
  }
  return ms === 0 ? 0 : ms;
}

const PENDING: RelativeTimeSnapshot = Object.freeze({
  isPending: true,
  value: null,
  unit: null,
});

const stepIndex = (distance: number) =>
  STEPS.findIndex((step) => distance < step.below);

/** The value and unit for `dateMs` seen from `nowMs`, rounded toward zero. */
function snapshotOf(dateMs: number, nowMs: number): RelativeTimeSnapshot {
  const diff = dateMs - nowMs;
  const distance = Math.abs(diff);
  const step = STEPS[stepIndex(distance)] as Step;
  const count = step.unit === "second" ? 0 : Math.floor(distance / step.size);
  return Object.freeze({
    isPending: false,
    // `+ 0` turns a negative zero into zero.
    value: (diff < 0 ? -count : count) + 0,
    unit: step.unit,
  });
}

/** The first instant after `nowMs` at which `snapshotOf` gives another value. */
function nextChangeAt(dateMs: number, nowMs: number): number {
  const diff = dateMs - nowMs;
  const distance = Math.abs(diff);
  const index = stepIndex(distance);
  const step = STEPS[index] as Step;
  if (step.unit === "second") {
    // "now" lasts until a minute after the date, on either side of it.
    return dateMs + MINUTE;
  }
  const count = Math.floor(distance / step.size);
  if (diff <= 0) {
    // Past: the count grows, or the next unit up takes over.
    return dateMs + Math.min((count + 1) * step.size, step.below);
  }
  // Future: the count shrinks, or the next unit down takes over. The `+ 1`
  // moves past the instant at which the distance equals the bound.
  const lower = (STEPS[index - 1] as Step).below;
  return dateMs - Math.max(count * step.size, lower) + 1;
}

const sameSnapshot = (a: RelativeTimeSnapshot, b: RelativeTimeSnapshot) =>
  a.isPending === b.isPending && a.value === b.value && a.unit === b.unit;

// ---------------------------------------------------------------------------
// The shared clock
// ---------------------------------------------------------------------------

interface Subscriber {
  readonly dateMs: number;
  readonly listener: () => void;
}

/** A wake at least this often lets a changed system clock catch up. */
const MAX_WAIT = HOUR;

/**
 * One timer for every live RelativeTime on the page. It sleeps until the
 * earliest instant at which any subscriber's text changes, bumps `version`
 * and tells them all; each resamples the clock once and re-renders only if
 * its own value changed. The timer and the page listeners exist only while
 * something is subscribed.
 */
const clock = {
  listening: false,
  subscribers: new Set<Subscriber>(),
  timer: undefined as ReturnType<typeof setTimeout> | undefined,
  version: 0,
};

function onVisibility() {
  if (document.visibilityState === "visible") {
    tick();
  }
}

function listen(on: boolean) {
  if (on === clock.listening) {
    return;
  }
  clock.listening = on;
  if (on) {
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", tick);
  } else {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pageshow", tick);
  }
}

function schedule() {
  clearTimeout(clock.timer);
  clock.timer = undefined;
  if (clock.subscribers.size === 0) {
    listen(false);
    return;
  }
  listen(true);
  const nowMs = Date.now();
  let due = Number.POSITIVE_INFINITY;
  for (const { dateMs } of clock.subscribers) {
    due = Math.min(due, nextChangeAt(dateMs, nowMs));
  }
  clock.timer = setTimeout(tick, Math.min(Math.max(1, due - nowMs), MAX_WAIT));
}

function tick() {
  clock.version += 1;
  for (const { listener } of [...clock.subscribers]) {
    listener();
  }
  schedule();
}

function subscribeToClock(dateMs: number, listener: () => void) {
  const subscriber: Subscriber = { dateMs, listener };
  clock.subscribers.add(subscriber);
  schedule();
  return () => {
    clock.subscribers.delete(subscriber);
    schedule();
  };
}

const noop = () => undefined;
const subscribeToNothing = () => noop;

// ---------------------------------------------------------------------------
// useRelativeTime
// ---------------------------------------------------------------------------

/** The last snapshot one instance returned, and the inputs it came from. */
interface Cache {
  key: string;
  snapshot: RelativeTimeSnapshot;
}

function useRelativeTime({
  date,
  live = true,
  now,
}: UseRelativeTimeOptions): RelativeTimeSnapshot {
  const [cache] = React.useState<Cache>(() => ({ key: "", snapshot: PENDING }));
  const dateMs = epochOf(date);
  const nowMs = epochOf(now ?? null);
  // `live={false}` with a `now` stays on it; without one, on its first reading.
  const frozenAt = live ? null : nowMs;

  const invalid = dateMs === null && date !== null && date !== undefined;
  React.useEffect(() => {
    if (invalid && process.env.NODE_ENV !== "production") {
      console.warn(
        "RelativeTime: `date` is not a valid Date, a finite number or a string Date.parse understands; it renders pending."
      );
    }
  }, [invalid]);

  const subscribe = React.useCallback(
    (listener: () => void) =>
      live && dateMs !== null
        ? subscribeToClock(dateMs, listener)
        : subscribeToNothing(),
    [live, dateMs]
  );

  // Equal inputs return the cached snapshot and read no clock; an equal value
  // keeps the same object, so a wake that changes nothing re-renders nothing.
  const read = (key: string, at: () => number) => {
    if (cache.key !== key) {
      const next = snapshotOf(dateMs as number, at());
      cache.key = key;
      cache.snapshot = sameSnapshot(cache.snapshot, next)
        ? cache.snapshot
        : next;
    }
    return cache.snapshot;
  };

  const getSnapshot = () => {
    if (dateMs === null) {
      return PENDING;
    }
    if (frozenAt !== null) {
      return read(`at:${dateMs}:${frozenAt}`, () => frozenAt);
    }
    return read(`clock:${dateMs}:${live ? clock.version : "-"}`, Date.now);
  };

  // The server never reads the clock: it renders against `now`, or pending.
  const getServerSnapshot = () =>
    dateMs === null || nowMs === null
      ? PENDING
      : read(`at:${dateMs}:${nowMs}`, () => nowMs);

  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// ---------------------------------------------------------------------------
// RelativeTime
// ---------------------------------------------------------------------------

const FULL_DATE: Intl.DateTimeFormatOptions = {
  dateStyle: "long",
  timeStyle: "short",
};

/** `false` on the server and while hydrating, `true` from then on. */
const useHydrated = () =>
  React.useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );

function formatSnapshot(
  snapshot: RelativeTimeSnapshot,
  locale: Intl.LocalesArgument,
  numeric: "always" | "auto"
) {
  if (snapshot.isPending) {
    return "";
  }
  // Under a minute is Intl's "now" in either mode, never "in 0 seconds".
  if (snapshot.unit === "second") {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      0,
      "second"
    );
  }
  return new Intl.RelativeTimeFormat(locale, { numeric }).format(
    snapshot.value,
    snapshot.unit
  );
}

function RelativeTime({
  className,
  date,
  live,
  locale = "en-US",
  now,
  numeric = "always",
  title,
  ...props
}: RelativeTimeProps) {
  const snapshot = useRelativeTime({ date, live, now });
  const hydrated = useHydrated();
  const dateMs = epochOf(date);

  // The full date depends on the time zone, which the server can't know, so
  // the default title appears only after hydration.
  const defaultTitle =
    hydrated && dateMs !== null
      ? new Intl.DateTimeFormat(locale, FULL_DATE).format(dateMs)
      : undefined;

  // Text only: phrasing content, so it can sit in a paragraph or a heading.
  // No colour of its own; it inherits the surrounding text's.
  return (
    <time
      // While empty (pending), a zero-size inline-block keeps the line: a
      // line holding only an empty `<time>` has no height, so a timestamp on
      // a line of its own (under a name in a feed) collapsed in the server
      // HTML and pushed everything below it down when the text arrived.
      // Without `now` the width still arrives with the text; with `now` the
      // server renders it.
      className={cn(
        "empty:before:inline-block empty:before:content-['']",
        className
      )}
      data-pending={snapshot.isPending ? "" : undefined}
      data-slot="relative-time"
      dateTime={dateMs === null ? undefined : new Date(dateMs).toISOString()}
      title={title ?? defaultTitle}
      {...props}
    >
      {formatSnapshot(snapshot, locale, numeric)}
    </time>
  );
}

export type {
  RelativeTimeProps,
  RelativeTimeSnapshot,
  RelativeTimeUnit,
  UseRelativeTimeOptions,
};
export { RelativeTime, useRelativeTime };
