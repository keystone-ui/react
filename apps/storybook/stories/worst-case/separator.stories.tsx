import { Separator } from "@keystoneui/react/separator";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";

/**
 * A quick check: Separator renders no data. A vertical one between wrapping
 * links keeps its 1px width and spans its row.
 */
const meta = {
  title: "Testing/Worst case/Separator",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Separators() {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <Separator />
      <div className="flex h-5 items-center gap-4" data-testid="row">
        <span className="min-w-0 truncate">{LABELS.longJobTitle}</span>
        <Separator orientation="vertical" />
        <span className="shrink-0">Docs</span>
      </div>
    </div>
  );
}

async function expectSeparatorsHold(root: HTMLElement) {
  expectNoOverflow(root);
  const [horizontal, vertical] = root.querySelectorAll(
    '[data-slot="separator"]'
  );
  const row = root.querySelector('[data-testid="row"]') as HTMLElement;
  await expect(horizontal.getBoundingClientRect().height).toBe(1);
  await expect(vertical.getBoundingClientRect().width).toBe(1);
  // The vertical one spans its row, whatever the row's rem height.
  await expect(vertical.getBoundingClientRect().height).toBe(
    row.getBoundingClientRect().height
  );
}

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Separators />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Separators />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    for (const root of worstCaseRoots(canvasElement)) {
      // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
      await expectSeparatorsHold(root);
    }
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Separators />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    await expectSeparatorsHold(worstCaseRoot(canvasElement));
  },
};
