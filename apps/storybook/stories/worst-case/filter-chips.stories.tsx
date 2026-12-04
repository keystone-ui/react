import { FilterChip, FilterChips } from "@keystoneui/react/filter-chips";
import { Reel } from "@keystoneui/react/reel";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NUMBERS, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis } from "./readable";

/**
 * FilterChips under worst-case data, at 320px: labels and counts from the
 * app, in a wrapping row and in a Reel.
 *
 * | Value | Source                      | Limit                                |
 * | ----- | --------------------------- | ------------------------------------ |
 * | label | the app (a tag, a category) | the chip is at most the row's width  |
 * | count | the app, `formatCount`      | a safe non-negative integer          |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), InReel, One, Empty,
 * Huge.
 */
const meta = {
  title: "Testing/Worst case/FilterChips",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Chip {
  count?: number;
  label: string;
}

function Row({ chips }: { chips: Chip[] }) {
  return (
    <FilterChips aria-label="Topic" defaultValue="0">
      {chips.map((chip, index) => (
        <FilterChip count={chip.count} key={chip.label} value={String(index)}>
          {chip.label}
        </FilterChip>
      ))}
    </FilterChips>
  );
}

const pills = (root: HTMLElement) =>
  [...root.querySelectorAll('[data-slot="filter-chip-count"]')].map(
    (pill) => pill.textContent
  );

/** Nothing spills out of the row, and every cut label has a title. */
async function expectChips(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
}

/** The counts demo's first row. */
const DEMO: Chip[] = [
  { count: 6, label: "All" },
  { count: 3, label: "Typography" },
  { count: 0, label: "Motion" },
  { label: "Saved" },
];

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Row chips={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectChips(worstCaseRoot(canvasElement));
  },
};

/** A tag wider than the row, a German compound, and counts up to a million. */
const WORST: Chip[] = [
  { count: 12_840, label: "All" },
  { count: 1284, label: LABELS.longTag },
  { count: 2, label: LABELS.germanCompound },
  { count: NUMBERS.million, label: LABELS.frenchExpansion },
];

function worst(dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <Row chips={WORST} />
    </WorstCaseFrame>
  );
}

export const WorstCase: Story = {
  render: worst(),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectChips(root);
    await expect(pills(root)).toEqual(["12,840", "1,284", "2", "1,000,000"]);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: worst("rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: worst(undefined, 2),
};

/** In a Reel the row stays one line and scrolls, so no label is cut. */
export const InReel: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Reel>
        <Row chips={WORST} />
      </Reel>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectChips(root);
    const cut = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="filter-chip-label"]'),
    ].filter((label) => label.scrollWidth > label.clientWidth + 1);
    await expect(cut).toEqual([]);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Row chips={[{ count: 1, label: LABELS.longTag }]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectChips(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Row chips={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectChips(root);
    await expect(root.querySelectorAll('[role="radio"]')).toHaveLength(0);
  },
};

/** Twelve tags with four-digit counts: the row wraps between chips. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Row
        chips={TAGS.map((label, index) => ({
          count: 1000 + index * 137,
          label,
        }))}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectChips(worstCaseRoot(canvasElement));
  },
};
