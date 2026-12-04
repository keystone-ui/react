import {
  RelativeTime,
  type RelativeTimeProps,
} from "@keystoneui/react/relative-time";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { worstCaseTimes } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * RelativeTime in a "Last active" line, the activity-feed demo's use, on a
 * 280px sidebar, in RTL and at 200% text. `now` is fixed, so nothing
 * ticks.
 *
 * What RelativeTime renders, and where it comes from:
 *
 * | Value    | Source                                     | Limit           |
 * | -------- | ------------------------------------------ | --------------- |
 * | phrase   | `Intl.RelativeTimeFormat` of date less now | the Date range  |
 * | title    | long date and short time, after hydration  | none            |
 * | dateTime | ISO of `date`                              | none            |
 * | pending  | nullish or invalid `date`: empty, by docs  | none            |
 *
 * Epoch 0 is a real instant (1 January 1970), so a zeroed timestamp reads
 * "56 years ago": a component cannot tell a zeroed field from 1970, so the
 * guard is the consumer's. Pending is empty by contract (the docs' Usage),
 * with `data-pending` to style a placeholder.
 */
const meta = {
  title: "Testing/Worst case/RelativeTime",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const NOW = new Date("2026-01-15T09:00:00Z");
const TIMES = worstCaseTimes(NOW);

interface Row {
  date: RelativeTimeProps["date"];
  locale?: string;
  who: string;
}

const DEMO: Row[] = [
  { who: "Ana Moreno", date: NOW.getTime() - 12 * 60_000 },
  { who: "Jonas Klein", date: NOW.getTime() - 30 * 3_600_000 },
];

/**
 * Eleven months and three years back in German (the longest phrases of the
 * usual locales), a deadline in three days, Egyptian Arabic, a zeroed
 * timestamp, a timezone-edge instant, and no date yet.
 */
const WORST: Row[] = [
  { who: "Bartholomew", date: TIMES.elevenMonthsAgo, locale: "de-DE" },
  { who: "Wilhelmina", date: TIMES.threeYearsAgo, locale: "de-DE" },
  { who: "Jonas Klein", date: TIMES.inThreeDays },
  { who: "أحمد", date: TIMES.twelveDaysAgo, locale: "ar-EG" },
  { who: "Imported user", date: TIMES.epoch },
  { who: "Ana Moreno", date: TIMES.timezoneEdge },
  { who: "Invited user", date: null },
];

function Lines({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {rows.map((row) => (
        <li key={`${row.who}-${String(row.date)}`}>
          <span className="font-medium">{row.who}</span>
          <br />
          <span className="text-muted-foreground text-xs">
            Last active{" "}
            <RelativeTime
              date={row.date}
              // Off the device clock, so `now` holds after hydration.
              live={false}
              locale={row.locale}
              now={NOW}
              numeric="auto"
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** No spill, and the phrase, ISO time and title Intl gives each row. */
async function expectLinesHold(canvasElement: HTMLElement, rows: Row[]) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const times = [
      ...root.querySelectorAll<HTMLTimeElement>('[data-slot="relative-time"]'),
    ];
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await expect(times).toHaveLength(rows.length);
    for (const [index, row] of rows.entries()) {
      const time = times[index];
      if (row.date === null) {
        // biome-ignore lint/performance/noAwaitInLoops: one row at a time
        await expect(time.textContent).toBe("");
        await expect(time.hasAttribute("data-pending")).toBe(true);
        continue;
      }
      const date = new Date(row.date as Date | number);
      await expect(time.dateTime).toBe(date.toISOString());
      await expect(time.title).toBe(
        new Intl.DateTimeFormat(row.locale ?? "en-US", {
          dateStyle: "long",
          timeStyle: "short",
        }).format(date)
      );
      await expect(time.textContent?.length).toBeGreaterThan(0);
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <Lines rows={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectLinesHold(canvasElement, DEMO);
    const [root] = worstCaseRoots(canvasElement);
    const phrases = [
      ...root.querySelectorAll('[data-slot="relative-time"]'),
    ].map((time) => time.textContent);
    await expect(phrases).toEqual(["12 minutes ago", "yesterday"]);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame width="sidebar">
        <Lines rows={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl" width="sidebar">
        <Lines rows={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectLinesHold(canvasElement, WORST);
    const [root] = worstCaseRoots(canvasElement);
    const phrases = [
      ...root.querySelectorAll('[data-slot="relative-time"]'),
    ].map((time) => time.textContent);
    // Eleven calendar months back is 334 days, under eleven average months,
    // and values round down by contract (the docs' Usage).
    await expect(phrases.slice(0, 3)).toEqual([
      "vor 10 Monaten",
      "vor 3 Jahren",
      "in 3 days",
    ]);
    // A zeroed timestamp is a real instant: 1970, by contract.
    await expect(phrases[4]).toBe("56 years ago");
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2} width="sidebar">
      <Lines rows={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectLinesHold(canvasElement, WORST);
  },
};
