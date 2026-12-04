import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@keystoneui/react/sortable-list";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { COUNTS, FILE_NAMES, LABELS, manyItems } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * SortableList in the default demo's row (a handle, then the label), on a
 * 320px phone, in RTL and at 200% text, and 41 items long.
 *
 * What SortableList renders, and where it comes from:
 *
 * | Value     | Source                                   | Limit      |
 * | --------- | ---------------------------------------- | ---------- |
 * | rows      | `SortableItem` children, consumer markup | none found |
 * | handle    | `SortableHandle`, 24px                   | fixed      |
 * | announced | `getItemLabel`, "position N of M"        | English    |
 *
 * A pipeline stage or a page is named by its user, so a stage can be a
 * long phrase or an unbreakable file name.
 */
const meta = {
  title: "Testing/Worst case/SortableList",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEMO = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"];

const WORST = [
  "Lead",
  LABELS.longJobTitle,
  FILE_NAMES.camera,
  "Verhandlung mit der Rechtsabteilung",
  "Won",
];

function Stages({ labels }: { labels: string[] }) {
  const [order, setOrder] = useState(labels);
  return (
    <SortableList
      aria-label="Stages"
      className="w-full rounded-xl border border-border-muted bg-card"
      getItemLabel={(id) => id}
      onValueChange={setOrder}
      value={order}
    >
      {order.map((id) => (
        <SortableItem
          className="flex items-start gap-2 border-border-muted not-last:border-b bg-card px-2 py-2 text-sm first:rounded-t-xl last:rounded-b-xl data-dragging:rounded-lg data-dragging:shadow-md"
          id={id}
          key={id}
        >
          <SortableHandle aria-label={`Reorder ${id}`} />
          <span className="wrap-anywhere min-w-0 py-0.5">{id}</span>
        </SortableItem>
      ))}
    </SortableList>
  );
}

/** No spill, and every handle level with its label's first line. */
async function expectStagesHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const item of root.querySelectorAll('[data-slot="sortable-item"]')) {
      const handle = item.querySelector(
        '[data-slot="sortable-handle"]'
      ) as Element;
      const range = document.createRange();
      range.selectNodeContents(item.lastElementChild ?? item);
      const [first] = [...range.getClientRects()].sort((a, b) => a.top - b.top);
      const box = handle.getBoundingClientRect();
      // biome-ignore lint/performance/noAwaitInLoops: one row at a time
      await expect(
        Math.abs(box.top + box.height / 2 - (first.top + first.height / 2))
      ).toBeLessThanOrEqual(2);
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Stages labels={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStagesHold(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Stages labels={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Stages labels={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectStagesHold(canvasElement);
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Stages labels={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStagesHold(canvasElement);
  },
};

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Stages
        labels={manyItems(
          COUNTS.pageSizePlusOne,
          (index) => `Stage ${index + 1}`
        )}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStagesHold(canvasElement);
    const [root] = worstCaseRoots(canvasElement);
    await expect(
      root.querySelectorAll('[data-slot="sortable-item"]')
    ).toHaveLength(41);
  },
};
