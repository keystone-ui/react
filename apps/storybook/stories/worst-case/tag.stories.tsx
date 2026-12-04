import { Tag, TagRemove } from "@keystoneui/react/tag";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, NAMES, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis } from "./readable";

/**
 * Tag under worst-case data, at 320px: labels from the app, with and
 * without a remove control.
 *
 * | Value  | Source   | Limit                                       |
 * | ------ | -------- | ------------------------------------------- |
 * | label  | the app  | cut at the row's width, full text as title  |
 * | remove | the app  | stays inside the pill                       |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/Tag",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Tags({ labels }: { labels: readonly string[] }) {
  return (
    <div className="flex flex-col items-start gap-2">
      {labels.map((label) => (
        <div className="flex max-w-full flex-wrap gap-2" key={label}>
          <Tag>{label}</Tag>
          <Tag remove={<TagRemove aria-label={`Remove ${label}`} />}>
            {label}
          </Tag>
        </div>
      ))}
    </div>
  );
}

/** Nothing spills and every cut label has its full text as a title. */
async function expectTags(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
}

function frame(labels: readonly string[], dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <Tags labels={labels} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: frame(["Design", "Frontend", "Q3"]),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement));
  },
};

const WORST = [EMAILS.long, LABELS.longTag, NAMES.stackedDiacritics];

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: frame(WORST, undefined, 2),
};

export const One: Story = {
  render: frame(["J"]),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: frame([]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectTags(root);
    await expect(root.querySelectorAll('[data-slot="tag"]')).toHaveLength(0);
  },
};

export const Huge: Story = {
  render: frame(TAGS),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement));
  },
};
