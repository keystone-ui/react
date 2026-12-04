import { Card, CardContent } from "@keystoneui/react/card";
import {
  StatDelta,
  type StatDirection,
  StatValue,
} from "@keystoneui/react/stat";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { textRects } from "./geometry";

/**
 * StatValue and StatDelta in the documented KPI tile (a small outline Card),
 * on a 320px phone, in a 280px sidebar, four up beside a 16rem app sidebar
 * at 1280px (the admin-01 and dashboard-01 overview), in RTL and at 200%
 * text.
 *
 * What a stat tile renders, and where it comes from:
 *
 * | Value  | Source                             | Limit                    |
 * | ------ | ---------------------------------- | ------------------------ |
 * | value  | `StatValue` children, preformatted | none found               |
 * | delta  | `StatDelta` children, preformatted | none found               |
 * | arrow  | sign of `value`                    | 12px                     |
 * | tone   | `value` and `direction`            | colour, sr-only word     |
 *
 * Formatting is the consumer's by design, so the worst case is a formatted
 * money figure, a delta with a unit and a space, and a long metric name.
 * The Card is `overflow-hidden`, so a spill is clipped rather than painted
 * past the edge.
 */
const meta = {
  title: "Testing/Worst case/Stat",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Metric {
  delta: number | null;
  deltaLabel?: string;
  direction: StatDirection;
  label: string;
  sublabel: string;
  value: string;
}

/** The KPI row demo's tiles. */
const DEMO: Metric[] = [
  {
    delta: 0.12,
    deltaLabel: "+12%",
    direction: "up-is-good",
    label: "Merged PRs",
    sublabel: "94 opened",
    value: "128",
  },
  {
    delta: -0.08,
    deltaLabel: "-8%",
    direction: "down-is-good",
    label: "Pickup p50",
    sublabel: "time to first review",
    value: "3h 12m",
  },
  {
    delta: 0.04,
    deltaLabel: "+4%",
    direction: "down-is-good",
    label: "Review wait p50",
    sublabel: "ready to approved",
    value: "1d 4h",
  },
  {
    delta: null,
    direction: "neutral",
    label: "Active authors",
    sublabel: "no prior period",
    value: "24",
  },
];

/**
 * An eight-figure revenue with a four-digit percentage change, a duration
 * whose delta has a unit (the prop doc's own "−3.2 days"), a long metric
 * name, and a count with no comparison.
 */
const WORST: Metric[] = [
  {
    delta: 12.845,
    deltaLabel: "+1,284.5%",
    direction: "up-is-good",
    label: "Gross revenue",
    sublabel: "vs previous 12 weeks",
    value: "$12,345,678.90",
  },
  {
    delta: -3.2,
    deltaLabel: "−3.2 days",
    direction: "down-is-good",
    label: LABELS.longJobTitle,
    sublabel: "ready to approved",
    value: "14d 23h",
  },
  {
    delta: 0.001,
    deltaLabel: "+0.1%",
    direction: "up-is-good",
    label: "Active players",
    sublabel: "1,284 new this week",
    value: "1,284,567",
  },
  {
    delta: null,
    direction: "neutral",
    label: "Open tickets",
    sublabel: "no prior period",
    value: "0",
  },
];

function Tiles({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="grid w-full gap-4 [&>*]:min-w-0" data-testid="tiles">
      {metrics.map((metric) => (
        <Card key={metric.label} size="sm" variant="outline">
          <CardContent className="flex flex-col gap-1">
            <div className="font-medium text-muted-foreground text-xs">
              {metric.label}
            </div>
            <StatValue>
              {metric.value}
              {metric.delta === null ? null : (
                <StatDelta direction={metric.direction} value={metric.delta}>
                  {metric.deltaLabel}
                </StatDelta>
              )}
            </StatValue>
            <div className="text-muted-foreground text-xs">
              {metric.sublabel}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/**
 * The overview content area at 1280px: a 16rem sidebar and the main
 * column's p-6 come off the frame, and the tiles sit four up.
 */
function Overview({ metrics }: { metrics: Metric[] }) {
  return (
    <div
      style={{
        paddingInlineStart: 256 + 24,
        paddingInlineEnd: 24,
      }}
    >
      <div className="[&_[data-testid=tiles]]:grid-cols-4">
        <Tiles metrics={metrics} />
      </div>
    </div>
  );
}

/** Line boxes of `element`'s own text nodes, not its children's. */
function ownTextRects(element: Element): DOMRect[] {
  const range = document.createRange();
  return [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent)
    .flatMap((node) => {
      range.selectNodeContents(node);
      return [...range.getClientRects()];
    })
    .filter((rect) => rect.width > 0);
}

/**
 * No spill out of any tile (so no digit is clipped), the delta on one line
 * with its arrow, and, unless `wholeFigures` is off, the figure on one line:
 * only a figure wider than its tile on its own may break.
 */
async function expectTilesHold(
  canvasElement: HTMLElement,
  { wholeFigures = true } = {}
) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const parts = root.querySelectorAll(
      wholeFigures
        ? '[data-slot="stat-delta"], [data-slot="stat-value"]'
        : '[data-slot="stat-delta"]'
    );
    for (const part of parts) {
      // The value's own text only: the delta is a child of the value row.
      const text =
        part.getAttribute("data-slot") === "stat-delta"
          ? textRects(part)
          : ownTextRects(part);
      // Wider than 1px leaves out the sr-only qualifier ("improving").
      const tops = new Set(
        text
          .filter((rect) => rect.width > 1)
          .map((rect) => Math.round(rect.top))
      );
      // biome-ignore lint/performance/noAwaitInLoops: one part at a time
      await expect(tops.size).toBe(1);
    }
  }
}

export const Demo: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Tiles metrics={DEMO} />
      </WorstCaseFrame>
      <WorstCaseFrame width="wide">
        <Overview metrics={DEMO} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectTilesHold(canvasElement);
    // Kind data keeps the delta beside the value, on its baseline.
    for (const root of worstCaseRoots(canvasElement)) {
      for (const delta of root.querySelectorAll('[data-slot="stat-delta"]')) {
        const value = delta.parentElement as Element;
        // biome-ignore lint/performance/noAwaitInLoops: one tile at a time
        await expect(delta.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          value.getBoundingClientRect().bottom
        );
        await expect(value.getBoundingClientRect().height).toBeLessThan(40);
      }
    }
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Tiles metrics={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Tiles metrics={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Tiles metrics={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="wide">
        <Overview metrics={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectTilesHold(canvasElement);
  },
};

/**
 * At 200% text, $12,345,678.90 is wider than a phone tile on its own, so it
 * breaks rather than lose its last digits to the Card's clip. The shorter
 * figures stay whole.
 */
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Tiles metrics={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTilesHold(canvasElement, { wholeFigures: false });
    const root = worstCaseRoots(canvasElement)[0];
    const figures = [...root.querySelectorAll('[data-slot="stat-value"]')].map(
      (value) =>
        new Set(ownTextRects(value).map((rect) => Math.round(rect.top))).size
    );
    await expect(figures).toEqual([2, 1, 1, 1]);
  },
};
