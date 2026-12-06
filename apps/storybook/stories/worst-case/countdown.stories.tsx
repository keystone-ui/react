import { Countdown, type CountdownProps } from "@keystoneui/react/countdown";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LONG_DURATION_HOURS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * Countdown on a 320px phone, in a 280px sidebar, in RTL and at 200% text,
 * in both forms. The clock is fixed (`now`), so nothing ticks.
 *
 * What Countdown renders, and where it comes from:
 *
 * | Value        | Source                                   | Limit           |
 * | ------------ | ---------------------------------------- | --------------- |
 * | unit values  | `target` less `now`, 2-digit floor       | hours uncapped  |
 * | compact days | narrow unit ("53d")                      | none            |
 * | unit labels  | `labels`, else Days/Hours/Minutes/Seconds | none            |
 * | pending      | dashes for a missing or invalid target   | 2ch             |
 * | sr-only      | Intl long units joined by ListFormat     | none            |
 *
 * The labelled form is the documented hero (`size="lg"` in the labelled
 * and sizes demos); German labels are the longest of the defaults' usual
 * translations, and 1,284 hours is a deadline with no days unit to roll
 * into.
 */
const meta = {
  title: "Testing/Worst case/Countdown",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const NOW = Date.UTC(2026, 0, 15, 9, 0, 0);
const now = () => NOW;
const HOUR = 3_600_000;

/** The labelled demo's deadline: 1h 36m 53s. */
const DEMO_TARGET = NOW + (1 * 3600 + 36 * 60 + 53) * 1000;
const LONG_TARGET = NOW + LONG_DURATION_HOURS * HOUR + 59 * 60_000 + 59_000;

const GERMAN = {
  days: "Tage",
  hours: "Stunden",
  minutes: "Minuten",
  seconds: "Sekunden",
} as const;

function Clocks({ cases }: { cases: CountdownProps[] }) {
  return (
    <div className="flex flex-col items-center gap-6">
      {cases.map((props) => (
        <Countdown
          key={`${props.variant}-${props.size}-${props.units?.join()}`}
          now={now}
          {...props}
        />
      ))}
    </div>
  );
}

const DEMO: CountdownProps[] = [
  { target: DEMO_TARGET, variant: "labelled", size: "sm" },
  { target: DEMO_TARGET, variant: "labelled" },
  { target: DEMO_TARGET, variant: "labelled", size: "lg" },
  { target: DEMO_TARGET },
];

const WORST: CountdownProps[] = [
  {
    target: LONG_TARGET,
    variant: "labelled",
    size: "lg",
    labels: GERMAN,
    locale: "de-DE",
  },
  {
    target: LONG_TARGET,
    variant: "labelled",
    size: "lg",
    labels: GERMAN,
    locale: "de-DE",
    units: ["days", "hours", "minutes", "seconds"],
  },
  { target: LONG_TARGET, size: "lg" },
  { target: null, variant: "labelled", size: "lg" },
];

/** Rows of a clock: the distinct tops of its values. */
const rowsOf = (clock: Element) =>
  new Set(
    [...clock.querySelectorAll('[data-slot="countdown-value"]')].map((value) =>
      Math.round(value.getBoundingClientRect().top)
    )
  ).size;

/**
 * No spill; every value whole on one line, with its label directly above
 * it, so a clock that wraps between units still reads.
 */
async function expectClocksHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const group of root.querySelectorAll(
      '[data-slot="countdown-group"]'
    )) {
      const value = group.querySelector(
        '[data-slot="countdown-value"]'
      ) as HTMLElement;
      const lineHeight = Number.parseFloat(getComputedStyle(value).lineHeight);
      // biome-ignore lint/performance/noAwaitInLoops: one unit at a time
      await expect(value.getBoundingClientRect().height).toBeLessThan(
        lineHeight * 1.5
      );
      const label = group.querySelector('[data-slot="countdown-label"]');
      if (label) {
        const box = label.getBoundingClientRect();
        const valueBox = value.getBoundingClientRect();
        await expect(box.bottom).toBeLessThanOrEqual(valueBox.top + 1);
        await expect(
          Math.abs(
            box.left + box.width / 2 - (valueBox.left + valueBox.width / 2)
          )
        ).toBeLessThanOrEqual(1);
      }
    }
    await expect(strandedSeparators(root)).toEqual([]);
  }
}

/**
 * Separators that show with no value beside them on their line: a colon
 * ending a wrapped line, or starting the next. A separator outside its run
 * is clipped, so it does not show.
 */
function strandedSeparators(root: HTMLElement): string[] {
  const stranded: string[] = [];
  for (const separator of root.querySelectorAll<HTMLElement>(
    '[data-slot="countdown-separator"]'
  )) {
    const run = separator.closest('[dir="ltr"]') as HTMLElement;
    const box = separator.getBoundingClientRect();
    const runBox = run.getBoundingClientRect();
    if (box.right <= runBox.left + 1 || box.left >= runBox.right - 1) {
      continue;
    }
    const values = [
      ...run.querySelectorAll('[data-slot="countdown-value"]'),
    ].map((value) => value.getBoundingClientRect());
    const sameLine = values.filter(
      (value) => Math.abs(value.bottom - box.bottom) < value.height
    );
    const before = sameLine.some((value) => value.right <= box.left + 1);
    const after = sameLine.some((value) => value.left >= box.right - 1);
    if (!(before && after)) {
      const unit = separator
        .closest('[data-slot="countdown-group"]')
        ?.getAttribute("data-unit");
      stranded.push(
        `${separator.textContent} ${unit ? `before ${unit}` : ""} at ${Math.round(box.left)},${Math.round(box.top)}`
      );
    }
  }
  return stranded;
}

/**
 * The documented sizes. Given room (a 1280px content area) each clock is
 * one row; on a phone the lg clock wraps between units instead of running
 * off the screen.
 */
export const Demo: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Clocks cases={DEMO} />
      </WorstCaseFrame>
      <WorstCaseFrame width="wide">
        <Clocks cases={DEMO} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectClocksHold(canvasElement);
    const [phone, wide] = worstCaseRoots(canvasElement);
    const rows = (root: HTMLElement) =>
      [...root.querySelectorAll('[data-slot="countdown"]')].map(rowsOf);
    await expect(rows(wide)).toEqual([1, 1, 1, 1]);
    await expect(rows(phone)).toEqual([1, 1, 2, 1]);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Clocks cases={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Clocks cases={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Clocks cases={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectClocksHold(canvasElement);
    // 1,284 hours stays in hours when days is not listed (ungrouped, as a
    // clock is; the spoken text groups it), and the pending clock shows
    // dashes, not zeros.
    const [root] = worstCaseRoots(canvasElement);
    const clocks = root.querySelectorAll('[data-slot="countdown"]');
    const hours = clocks[0].querySelector(
      '[data-unit="hours"] [data-slot="countdown-value"]'
    );
    await expect(hours?.textContent).toBe("1284");
    await expect(clocks[0].querySelector(".sr-only")?.textContent).toContain(
      "1.284 Stunden"
    );
    await expect(clocks[3].textContent).toContain("--");
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Clocks cases={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectClocksHold(canvasElement);
  },
};
