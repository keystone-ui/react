import { act, render } from "@testing-library/react";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  RelativeTime,
  type RelativeTimeSnapshot,
  type UseRelativeTimeOptions,
  useRelativeTime,
} from "./relative-time";

// Time, wording and DOM only. Layout inside a sentence is measured in a real
// browser: apps/storybook/stories/relative-time.stories.tsx.

const T0 = Date.UTC(2026, 10, 19, 12, 0, 0);
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const YEAR = 31_556_952_000;
const MONTH = YEAR / 12;

const ROOT = '[data-slot="relative-time"]';
const COLOUR_CLASS = /text-(muted|foreground)/;
const root = (c: ParentNode = document) => c.querySelector(ROOT) as HTMLElement;
const text = (c: ParentNode = document) => root(c).textContent;
const fullDate = (ms: number, locale = "en-US") =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeStyle: "short",
  }).format(ms);

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** The text for a date `ago` ms before the clock. */
function wordingAgo(ago: number, props: { numeric?: "always" | "auto" } = {}) {
  const { unmount } = render(<RelativeTime date={T0 - ago} {...props} />);
  const out = text();
  unmount();
  return out;
}

// ---------------------------------------------------------------------------
// Wording
// ---------------------------------------------------------------------------

describe("thresholds", () => {
  it.each([
    [0, "now"],
    [59 * SECOND, "now"],
    [MINUTE, "1 minute ago"],
    [5 * MINUTE + 59 * SECOND, "5 minutes ago"],
    [59 * MINUTE + 59 * SECOND, "59 minutes ago"],
    [HOUR, "1 hour ago"],
    [23 * HOUR + 59 * MINUTE, "23 hours ago"],
    [DAY, "1 day ago"],
    [6 * DAY + 23 * HOUR, "6 days ago"],
    [WEEK, "1 week ago"],
    [2 * WEEK, "2 weeks ago"],
    [5 * WEEK - 1, "4 weeks ago"],
    [5 * WEEK, "1 month ago"],
    [11 * MONTH, "11 months ago"],
    [YEAR - 1, "11 months ago"],
    [YEAR, "1 year ago"],
    [3 * YEAR, "3 years ago"],
  ])("%d ms ago reads %s", (ago, expected) => {
    expect(wordingAgo(ago)).toBe(expected);
  });

  it("rounds down: never more time than has passed", () => {
    expect(wordingAgo(HOUR + 59 * MINUTE)).toBe("1 hour ago");
  });
});

describe("numeric", () => {
  it('"always" by default: 1 day ago, 1 week ago', () => {
    expect(wordingAgo(DAY)).toBe("1 day ago");
    expect(wordingAgo(WEEK)).toBe("1 week ago");
  });

  it('"auto" uses Intl\'s natural wording', () => {
    expect(wordingAgo(DAY, { numeric: "auto" })).toBe("yesterday");
    expect(wordingAgo(WEEK, { numeric: "auto" })).toBe("last week");
    expect(wordingAgo(5 * WEEK, { numeric: "auto" })).toBe("last month");
    expect(wordingAgo(YEAR, { numeric: "auto" })).toBe("last year");
    expect(wordingAgo(2 * DAY, { numeric: "auto" })).toBe("2 days ago");
  });

  it('under a minute reads "now" in both modes, never "0 seconds ago"', () => {
    expect(wordingAgo(10 * SECOND)).toBe("now");
    expect(wordingAgo(10 * SECOND, { numeric: "auto" })).toBe("now");
  });
});

describe("future dates", () => {
  it("read in N units, rounded down", () => {
    const { rerender } = render(<RelativeTime date={T0 + 3 * DAY + HOUR} />);
    expect(text()).toBe("in 3 days");
    rerender(<RelativeTime date={T0 + 30 * SECOND} />);
    expect(text()).toBe("now");
    rerender(<RelativeTime date={T0 + DAY} numeric="auto" />);
    expect(text()).toBe("tomorrow");
  });

  it("count down to now, then up", () => {
    render(<RelativeTime date={T0 + 2 * MINUTE} />);
    expect(text()).toBe("in 2 minutes");
    advance(1);
    expect(text()).toBe("in 1 minute");
    advance(MINUTE);
    expect(text()).toBe("now");
    advance(2 * MINUTE - 2);
    expect(text()).toBe("now");
    advance(1);
    expect(text()).toBe("1 minute ago");
  });
});

describe("locale", () => {
  it("defaults to en-US and follows locale for the text and the title", () => {
    render(<RelativeTime date={T0 - DAY} locale="de-DE" numeric="auto" />);
    expect(text()).toBe("gestern");
    expect(root()).toHaveAttribute("title", fullDate(T0 - DAY, "de-DE"));
  });

  it("constructs its formatters with en-US when no locale is passed", () => {
    const rtf = vi.spyOn(Intl, "RelativeTimeFormat");
    const dtf = vi.spyOn(Intl, "DateTimeFormat");
    render(<RelativeTime date={T0 - DAY} />);
    expect(rtf).toHaveBeenCalled();
    expect(dtf).toHaveBeenCalled();
    for (const [locale] of [...rtf.mock.calls, ...dtf.mock.calls]) {
      expect(locale).toBe("en-US");
    }
  });
});

// ---------------------------------------------------------------------------
// Date input
// ---------------------------------------------------------------------------

describe("date", () => {
  it("accepts a Date, epoch milliseconds and an ISO string alike", () => {
    const ms = T0 - 2 * HOUR;
    for (const date of [new Date(ms), ms, new Date(ms).toISOString()]) {
      const { unmount } = render(<RelativeTime date={date} />);
      expect(text()).toBe("2 hours ago");
      expect(root()).toHaveAttribute("datetime", new Date(ms).toISOString());
      unmount();
    }
  });

  it("is pending for null and undefined: no text, no dateTime, no timer", () => {
    for (const date of [null, undefined]) {
      const { unmount } = render(<RelativeTime date={date} />);
      expect(text()).toBe("");
      expect(root()).toHaveAttribute("data-pending");
      expect(root()).not.toHaveAttribute("datetime");
      expect(root()).not.toHaveAttribute("title");
      expect(vi.getTimerCount()).toBe(0);
      unmount();
    }
  });

  it("is pending for an unparseable string or an invalid Date, and warns in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const date of ["not a date", new Date(Number.NaN), Number.NaN]) {
      const { unmount } = render(<RelativeTime date={date} />);
      expect(text()).toBe("");
      expect(root()).toHaveAttribute("data-pending");
      unmount();
    }
    expect(warn).toHaveBeenCalledTimes(3);
  });
});

// ---------------------------------------------------------------------------
// Attributes
// ---------------------------------------------------------------------------

describe("root", () => {
  it("is a <time> with data-slot, dateTime and a full-date title", () => {
    render(<RelativeTime date={T0 - 3 * HOUR} />);
    expect(root().tagName).toBe("TIME");
    expect(root()).toHaveAttribute(
      "datetime",
      new Date(T0 - 3 * HOUR).toISOString()
    );
    expect(root()).toHaveAttribute("title", fullDate(T0 - 3 * HOUR));
    expect(root()).not.toHaveAttribute("data-pending");
  });

  it("a passed title replaces the default, an empty one included", () => {
    const { rerender } = render(
      <RelativeTime date={T0 - HOUR} title="Edited by Ana" />
    );
    expect(root()).toHaveAttribute("title", "Edited by Ana");
    rerender(<RelativeTime date={T0 - HOUR} title="" />);
    expect(root()).toHaveAttribute("title", "");
  });

  it("merges className, forwards ref and other props, and sets no colour", () => {
    const ref = React.createRef<HTMLTimeElement>();
    render(
      <RelativeTime
        className="font-medium"
        date={T0 - HOUR}
        id="rt"
        ref={ref}
      />
    );
    expect(root()).toHaveClass("font-medium");
    expect(root()).toHaveAttribute("id", "rt");
    expect(ref.current).toBe(root());
    expect(root().className).not.toMatch(COLOUR_CLASS);
  });

  it("contains only text, so it can sit inside a paragraph", () => {
    render(
      <p>
        Last active <RelativeTime date={T0 - 2 * WEEK} />
      </p>
    );
    expect(root().children).toHaveLength(0);
    expect(root().parentElement?.tagName).toBe("P");
    expect(document.querySelector("p")?.textContent).toBe(
      "Last active 2 weeks ago"
    );
  });
});

// ---------------------------------------------------------------------------
// Live updates and the shared timer
// ---------------------------------------------------------------------------

describe("live updates", () => {
  it("changes on the boundary: now, then 1 minute ago, then 2 minutes ago", () => {
    render(<RelativeTime date={T0 - 30 * SECOND} />);
    expect(text()).toBe("now");
    advance(30 * SECOND - 1);
    expect(text()).toBe("now");
    advance(1);
    expect(text()).toBe("1 minute ago");
    advance(MINUTE);
    expect(text()).toBe("2 minutes ago");
  });

  it("moves from minutes to hours and from hours to days", () => {
    render(<RelativeTime date={T0 - 59 * MINUTE} />);
    advance(MINUTE);
    expect(text()).toBe("1 hour ago");
    advance(23 * HOUR);
    expect(text()).toBe("1 day ago");
  });

  it("runs one timer for every mounted instance and stops when the last unmounts", () => {
    const { unmount } = render(
      <>
        <RelativeTime date={T0 - 30 * SECOND} />
        <RelativeTime date={T0 - 2 * HOUR} />
        <RelativeTime date={T0 - 3 * DAY} />
      </>
    );
    expect(vi.getTimerCount()).toBe(1);
    advance(30 * SECOND);
    const texts = [...document.querySelectorAll(ROOT)].map(
      (el) => el.textContent
    );
    expect(texts).toEqual(["1 minute ago", "2 hours ago", "3 days ago"]);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps one timer while some instances unmount", () => {
    function Two({ both }: { both: boolean }) {
      return (
        <>
          <RelativeTime date={T0 - 10 * SECOND} />
          {both && <RelativeTime date={T0 - HOUR} />}
        </>
      );
    }
    const { rerender } = render(<Two both />);
    expect(vi.getTimerCount()).toBe(1);
    rerender(<Two both={false} />);
    expect(vi.getTimerCount()).toBe(1);
    advance(50 * SECOND);
    expect(text()).toBe("1 minute ago");
  });

  it("wakes only when the text can change: a date a day old waits an hour", () => {
    const rendered: string[] = [];
    function Probe() {
      const snap = useRelativeTime({ date: T0 - DAY - 30 * MINUTE });
      rendered.push(`${snap.value} ${snap.unit}`);
      return null;
    }
    render(<Probe />);
    const before = rendered.length;
    advance(HOUR - 1);
    expect(rendered.length).toBe(before);
  });

  it("resamples when the page becomes visible again", () => {
    render(<RelativeTime date={T0 - 30 * SECOND} />);
    vi.setSystemTime(T0 + 10 * MINUTE);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(text()).toBe("10 minutes ago");
  });

  it("live={false} starts no timer and keeps its first value", () => {
    render(<RelativeTime date={T0 - 30 * SECOND} live={false} />);
    expect(vi.getTimerCount()).toBe(0);
    advance(5 * MINUTE);
    expect(text()).toBe("now");
  });

  it("a new date restarts nothing else and shows its own value at once", () => {
    const { rerender } = render(<RelativeTime date={T0 - HOUR} />);
    rerender(<RelativeTime date={T0 - 2 * DAY} />);
    expect(text()).toBe("2 days ago");
    expect(vi.getTimerCount()).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// Server rendering
// ---------------------------------------------------------------------------

async function hydrate(ui: React.ReactElement, html: string) {
  const recoverable = vi.fn();
  const errorSpy = vi.spyOn(console, "error");
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  let hydrated: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    hydrated = hydrateRoot(host, ui, { onRecoverableError: recoverable });
  });
  return {
    host,
    recoverable,
    errorSpy,
    cleanup: () => {
      act(() => hydrated?.unmount());
      host.remove();
    },
  };
}

describe("server render", () => {
  it("without now: an empty pending <time> with its dateTime, then the value after hydration", async () => {
    const ui = <RelativeTime date={T0 - 3 * HOUR} />;
    const nowSpy = vi.spyOn(Date, "now");
    const html = renderToString(ui);
    expect(nowSpy).not.toHaveBeenCalled();
    expect(html).toContain("data-pending");
    expect(html).toContain(
      `dateTime="${new Date(T0 - 3 * HOUR).toISOString()}"`
    );
    expect(html).not.toContain("title=");
    nowSpy.mockRestore();

    const h = await hydrate(ui, html);
    try {
      expect(h.recoverable).not.toHaveBeenCalled();
      expect(h.errorSpy).not.toHaveBeenCalled();
      expect(text(h.host)).toBe("3 hours ago");
      expect(root(h.host)).toHaveAttribute("title", fullDate(T0 - 3 * HOUR));
      expect(root(h.host)).not.toHaveAttribute("data-pending");
    } finally {
      h.cleanup();
    }
  });

  it("with now: the server and hydrating render use it, then the device clock takes over", async () => {
    const serverNow = T0 - 2 * HOUR;
    const ui = <RelativeTime date={T0 - 3 * HOUR} now={serverNow} />;
    const html = renderToString(ui);
    expect(html).toContain(">1 hour ago<");
    expect(html).not.toContain("data-pending");
    expect(html).not.toContain("title=");

    const h = await hydrate(ui, html);
    try {
      expect(h.recoverable).not.toHaveBeenCalled();
      expect(h.errorSpy).not.toHaveBeenCalled();
      expect(text(h.host)).toBe("3 hours ago");
      expect(root(h.host)).toHaveAttribute("title", fullDate(T0 - 3 * HOUR));
    } finally {
      h.cleanup();
    }
  });

  it("with now and live={false}: stays on now after hydration", async () => {
    const ui = (
      <RelativeTime date={T0 - 3 * HOUR} live={false} now={T0 - 2 * HOUR} />
    );
    const h = await hydrate(ui, renderToString(ui));
    try {
      expect(h.recoverable).not.toHaveBeenCalled();
      expect(text(h.host)).toBe("1 hour ago");
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      h.cleanup();
    }
  });

  it("a RelativeTime first mounted on the client shows its value on its first render", () => {
    const seen: RelativeTimeSnapshot[] = [];
    function Probe(props: UseRelativeTimeOptions) {
      seen.push(useRelativeTime(props));
      return null;
    }
    render(<Probe date={T0 - 5 * MINUTE} />);
    expect(seen[0]).toEqual({ isPending: false, value: -5, unit: "minute" });
  });
});

// ---------------------------------------------------------------------------
// useRelativeTime
// ---------------------------------------------------------------------------

describe("useRelativeTime", () => {
  function Probe(
    props: UseRelativeTimeOptions & { out: RelativeTimeSnapshot[] }
  ) {
    const { out, ...options } = props;
    out.push(useRelativeTime(options));
    return null;
  }

  it("returns a signed value and a unit to pass to Intl.RelativeTimeFormat", () => {
    const out: RelativeTimeSnapshot[] = [];
    const { rerender } = render(<Probe date={T0 - 2 * WEEK} out={out} />);
    expect(out.at(-1)).toEqual({ isPending: false, value: -2, unit: "week" });
    rerender(<Probe date={T0 + 3 * DAY} out={out} />);
    expect(out.at(-1)).toEqual({ isPending: false, value: 3, unit: "day" });
    rerender(<Probe date={T0 - 10 * SECOND} out={out} />);
    expect(out.at(-1)).toEqual({ isPending: false, value: 0, unit: "second" });
    expect(Object.is(out.at(-1)?.value, -0)).toBe(false);
  });

  it("is pending with null fields for a nullish date", () => {
    const out: RelativeTimeSnapshot[] = [];
    render(<Probe date={null} out={out} />);
    expect(out.at(-1)).toEqual({ isPending: true, value: null, unit: null });
  });

  it("returns the same snapshot object until the value changes", () => {
    const out: RelativeTimeSnapshot[] = [];
    const { rerender } = render(<Probe date={T0 - 2 * HOUR} out={out} />);
    rerender(<Probe date={T0 - 2 * HOUR} out={out} />);
    expect(out.at(-1)).toBe(out[0]);
  });
});
