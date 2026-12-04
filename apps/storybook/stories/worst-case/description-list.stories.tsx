import { Badge } from "@keystoneui/react/badge";
import { CopyButton } from "@keystoneui/react/copy-button";
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@keystoneui/react/description-list";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, IDS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { textRects } from "./geometry";

/**
 * DescriptionList under worst-case data, at 320px, in a 280px sidebar, in
 * RTL and at 200% text, in both orientations.
 *
 * What DescriptionList renders, and where it comes from:
 *
 * | Value   | Source                            | Limit      |
 * | ------- | --------------------------------- | ---------- |
 * | term    | `DescriptionListTerm` children    | none found |
 * | details | `DescriptionListDetails` children | none found |
 *
 * Record views put ids, emails, URLs and addresses in the details, often
 * beside a CopyButton (the admin-01 payment drawer, the settings-02 audit
 * log).
 */
const meta = {
  title: "Testing/Worst case/DescriptionList",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Pair {
  copy?: boolean;
  details: string;
  term: string;
}

const DEMO: Pair[] = [
  { term: "Payment ID", details: "4b87f2e4-7cf0", copy: true },
  { term: "Email", details: "olivia.martin@example.com" },
  { term: "Amount", details: "$1,250.00" },
];

const WORST: Pair[] = [
  { term: "Payment ID", details: IDS.uuid, copy: true },
  { term: "Email", details: EMAILS.long, copy: true },
  { term: "Callback URL", details: URLS.long },
  { term: "IP address", details: "2001:0db8:85a3:0000:0000:8a2e:0370:7334" },
  { term: "Amount", details: "$12,345,678.90" },
  { term: LABELS.germanCompound, details: "Täglich" },
];

function Pairs({
  pairs,
  orientation,
}: {
  orientation: "row" | "stacked";
  pairs: Pair[];
}) {
  return (
    <DescriptionList
      className={orientation === "stacked" ? "grid grid-cols-1" : undefined}
      orientation={orientation}
    >
      {pairs.map((pair) => (
        <DescriptionListItem key={pair.term}>
          <DescriptionListTerm>{pair.term}</DescriptionListTerm>
          {pair.copy ? (
            <DescriptionListDetails className="flex items-center gap-1 font-mono">
              {pair.details}
              <CopyButton value={pair.details} />
            </DescriptionListDetails>
          ) : (
            <DescriptionListDetails>{pair.details}</DescriptionListDetails>
          )}
        </DescriptionListItem>
      ))}
      <DescriptionListItem>
        <DescriptionListTerm>Status</DescriptionListTerm>
        <DescriptionListDetails>
          <Badge variant="secondary">Completed</Badge>
        </DescriptionListDetails>
      </DescriptionListItem>
    </DescriptionList>
  );
}

function Both({ pairs }: { pairs: Pair[] }) {
  return (
    <div className="flex flex-col gap-6">
      <Pairs orientation="row" pairs={pairs} />
      <Pairs orientation="stacked" pairs={pairs} />
    </div>
  );
}

/** No spill, and a gutter between a term and its value. */
async function expectPairsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const rows = root.querySelectorAll(
      '[data-orientation="row"] [data-slot="description-list-item"]'
    );
    for (const row of rows) {
      const term = row.querySelector('[data-slot="description-list-term"]');
      const details = row.querySelector(
        '[data-slot="description-list-details"]'
      );
      const [a, b] = [term, details].map((el) =>
        (el as Element).getBoundingClientRect()
      );
      const gap = root.dir === "rtl" ? a.left - b.right : b.left - a.right;
      // biome-ignore lint/performance/noAwaitInLoops: one row at a time
      await expect(gap).toBeGreaterThanOrEqual(8);
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Both pairs={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectPairsHold(canvasElement);
    // Kind data: each row stays on one line, the value at the end.
    const [root] = worstCaseRoots(canvasElement);
    const rows = root.querySelectorAll(
      '[data-orientation="row"] [data-slot="description-list-item"]'
    );
    for (const part of [...rows].flatMap((row) => [...row.children])) {
      const tops = textRects(part).map((rect) => Math.round(rect.top));
      // biome-ignore lint/performance/noAwaitInLoops: one part at a time
      await expect(new Set(tops).size).toBe(1);
    }
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Both pairs={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Both pairs={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Both pairs={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectPairsHold(canvasElement);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Both pairs={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectPairsHold(canvasElement);
  },
};
