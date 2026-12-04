import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { KpiRow } from "../../../docs/demos/blocks/dashboard-01/kpi-row";
import type {
  Metric,
  PageRow,
} from "../../../docs/demos/blocks/dashboard-01/mock-analytics";
import { TopPagesPanel } from "../../../docs/demos/blocks/dashboard-01/top-pages-panel";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NUMBERS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { atViewport } from "./geometry";

/**
 * dashboard-01 under worst-case data: the Top pages table and the KPI row.
 * The page reads `mock-analytics.ts`, so these stories render the two parts
 * that take rows. The charts take numbers through `chart-formatters.ts`,
 * which groups them, and are not exercised here.
 *
 * What the block renders, and where it comes from:
 *
 * | Value                | Source                 | Limit      |
 * | -------------------- | ---------------------- | ---------- |
 * | page path            | `PageRow.path`         | none found |
 * | views, bounce, conv. | `formatValue`          | grouped    |
 * | KPI value and delta  | `Metric`, pre-formatted | none found |
 *
 * The worst case: a blog slug of 90 characters, a path with a query string,
 * a million views, and a KPI of $12,345,678.90 with its delta.
 */
const meta = {
  title: "Testing/Worst case/Blocks/Dashboard01",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const LONG_SLUG =
  "/blog/how-we-cut-our-p99-latency-in-half-by-moving-the-retry-queue-out-of-the-worker";

const WORST_CASE_PAGES: PageRow[] = [
  { bounce: 0.42, conversion: 0.031, path: LONG_SLUG, views: NUMBERS.million },
  {
    bounce: 1,
    conversion: 0,
    path: new URL(URLS.long).pathname + new URL(URLS.long).search,
    views: NUMBERS.thousands,
  },
  { bounce: 0, conversion: 1, path: "/", views: 0 },
];

const noop = () => undefined;

function Panel() {
  return (
    <TopPagesPanel
      onPageIndexChange={noop}
      onPageSizeChange={noop}
      onSort={noop}
      pageCount={1}
      pageIndex={0}
      pageSize={10}
      rows={WORST_CASE_PAGES}
      sort={null}
      totalCount={WORST_CASE_PAGES.length}
    />
  );
}

/**
 * The Top pages table on a 320px phone. The path column is pinned there, so
 * the numbers scroll under it; a path wider than the scroller would leave
 * them nowhere to scroll to.
 */
export const TopPagesPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <Panel />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 812, async () => {
      await layoutSettled();
      const scroller = canvasElement.querySelector<HTMLElement>(
        '[data-slot="table-container"]'
      );
      const pinned = canvasElement.querySelector<HTMLElement>(
        'td[data-pinned="true"]'
      );
      if (!(scroller && pinned)) {
        throw new Error("no table");
      }
      // The widest number column fits beside the pinned path, so every
      // number can be scrolled into view.
      const widestNumber = Math.max(
        ...[...canvasElement.querySelectorAll('td[data-numeric="true"]')].map(
          (cell) => cell.getBoundingClientRect().width
        )
      );
      await expect(
        pinned.getBoundingClientRect().width + widestNumber
      ).toBeLessThanOrEqual(scroller.clientWidth);
      await expect(
        canvasElement.querySelector(`[title="${LONG_SLUG}"]`)
      ).not.toBe(null);
    });
  },
};

/**
 * The same table at 1280px, where nothing is pinned: a long path ends in an
 * ellipsis instead of pushing the numbers off the card's right edge.
 */
export const TopPagesDesktop: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <Panel />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      await layoutSettled();
      const scroller = canvasElement.querySelector<HTMLElement>(
        '[data-slot="table-container"]'
      );
      if (!scroller) {
        throw new Error("no table");
      }
      await expect(scroller.scrollWidth).toBeLessThanOrEqual(
        scroller.clientWidth
      );
      expectNoOverflow(worstCaseRoot(canvasElement));
    });
  },
};

const WORST_CASE_METRICS: Metric[] = [
  {
    delta: 142.5,
    deltaLabel: "vs previous 12 weeks",
    direction: "up-is-good",
    label: "Revenue",
    sublabel: "vs previous 12 weeks",
    value: "$12,345,678.90",
  },
  {
    delta: -3,
    deltaLabel: null,
    direction: "down-is-good",
    label: LABELS.frenchExpansion,
    sublabel: "",
    value: "100%",
  },
  {
    delta: null,
    deltaLabel: null,
    direction: "neutral",
    label: "Sessions",
    sublabel: "vs previous 12 weeks",
    value: "1,000,000",
  },
  {
    delta: 0,
    deltaLabel: null,
    direction: "neutral",
    label: LABELS.germanCompound,
    sublabel: "vs previous 12 weeks",
    value: "0",
  },
];

/**
 * Four KPI tiles at 1280px beside a 256px sidebar. Rooted in `StatValue`,
 * which wraps the delta under the figure since the surfaces pass.
 */
export const KpisDesktop: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <div className="w-[1024px] max-w-full">
        <KpiRow metrics={WORST_CASE_METRICS} />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
      // Every figure shown in full: none clipped by its tile.
      const clipped = [
        ...canvasElement.querySelectorAll<HTMLElement>(
          '[data-slot="stat-value"]'
        ),
      ]
        .filter((value) => value.scrollWidth > value.clientWidth + 1)
        .map((value) => value.textContent);
      await expect(clipped).toEqual([]);
    });
  },
};
