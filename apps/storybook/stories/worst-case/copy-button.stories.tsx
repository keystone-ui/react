import { CopyButton } from "@keystoneui/react/copy-button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import CopyButtonDefault from "../../../docs/demos/copy-button/default";
import CopyButtonSizes from "../../../docs/demos/copy-button/sizes";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectReadableEllipses } from "./content-assertions";
import { IDS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * CopyButton under worst-case data, in a 320px frame.
 *
 * | Value        | Source                    | Limit      |
 * | ------------ | ------------------------- | ---------- |
 * | copied value | `value` (never displayed) | none found |
 *
 * The button is icon-only; what can break is the value the docs show
 * beside it. Stories: Demo (default and sizes; also at 200% text),
 * WorstCase (the default row with a long URL and an ID; LTR, RTL).
 */
const meta = {
  title: "Testing/Worst case/CopyButton",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The docs' default row (a value and its copy button) with long values. */
function Values() {
  return (
    <div className="flex flex-col gap-3">
      {[URLS.long, IDS.uuid].map((value) => (
        <div className="flex items-center gap-2" key={value}>
          <span className="wrap-anywhere font-mono text-sm">{value}</span>
          <CopyButton value={value} />
        </div>
      ))}
    </div>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipses(root);
  // Each copy button stays inside the frame, beside its value.
  expectContained([root]);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <CopyButtonDefault />
        <CopyButtonSizes />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <CopyButtonDefault />
        <CopyButtonSizes />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Values />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Values />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
