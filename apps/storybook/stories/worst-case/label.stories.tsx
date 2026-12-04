import { Input } from "@keystoneui/react/input";
import { Description, Label } from "@keystoneui/react/label";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import LabelWithDescription from "../../../docs/demos/label/with-description";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Label under worst-case data, in a 320px frame.
 *
 * | Value       | Source                 | Limit      |
 * | ----------- | ---------------------- | ---------- |
 * | label       | `Label` children       | none found |
 * | description | `Description` children | none found |
 *
 * Stories: Demo (the with-description demo), WorstCase (a wrapping label in
 * stacked Vietnamese diacritics, an unbreakable German compound, an email in
 * a description), LargeText.
 */
const meta = {
  title: "Testing/Worst case/Label",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Labelled() {
  return (
    <div className="w-full max-w-xs space-y-2">
      <div className="space-y-1">
        <Label htmlFor="label-name">
          {NAMES.stackedDiacritics} · {LABELS.frenchExpansion}
        </Label>
        <Description>Replies go to {EMAILS.long}.</Description>
      </div>
      <Input id="label-name" />
      <Label htmlFor="label-settings">{LABELS.germanCompound}</Label>
      <Input id="label-settings" />
    </div>
  );
}

/** A wrapped label's lines do not overlap: each line box is at least 16px. */
async function expectReadableLines(root: HTMLElement) {
  for (const label of root.querySelectorAll("label")) {
    const range = document.createRange();
    range.selectNodeContents(label);
    const tops = [...range.getClientRects()].map((rect) => rect.top);
    const lines = [...new Set(tops.map(Math.round))].sort((a, b) => a - b);
    const gaps = lines.slice(1).map((top, index) => top - lines[index]);
    // biome-ignore lint/performance/noAwaitInLoops: one label at a time
    await expect(gaps.every((gap) => gap >= 16)).toBe(true);
  }
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await expectReadableLines(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <LabelWithDescription />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Labelled />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Labelled />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
