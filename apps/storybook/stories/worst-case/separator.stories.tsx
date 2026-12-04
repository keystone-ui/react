import { Separator } from "@keystoneui/react/separator";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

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

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-4 text-sm">
        <Separator />
        <div className="flex h-5 items-center gap-4">
          <span className="min-w-0 truncate">{LABELS.longJobTitle}</span>
          <Separator orientation="vertical" />
          <span className="shrink-0">Docs</span>
        </div>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    expectNoOverflow(root);
    const [horizontal, vertical] = root.querySelectorAll(
      '[data-slot="separator"]'
    );
    await expect(horizontal.getBoundingClientRect().height).toBe(1);
    await expect(vertical.getBoundingClientRect().width).toBe(1);
    await expect(vertical.getBoundingClientRect().height).toBe(20);
  },
};
