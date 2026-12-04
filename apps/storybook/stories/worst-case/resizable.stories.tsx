import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@keystoneui/react/resizable";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, LONG_DESCRIPTION } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";

/**
 * A quick check: Resizable renders no data, only panels sized by the
 * consumer. The default demo's two panels on a 320px phone, in RTL and at
 * 200% text, holding a long file name and a paragraph.
 */
const meta = {
  title: "Testing/Worst case/Resizable",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Panels() {
  return (
    <ResizablePanelGroup className="rounded-lg border">
      <ResizablePanel defaultSize="50%">
        <div className="wrap-anywhere p-4 font-semibold text-sm">
          {FILE_NAMES.camera}
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="50%">
        <p className="p-4 text-sm">{LONG_DESCRIPTION}</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Panels />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Panels />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    for (const root of worstCaseRoots(canvasElement)) {
      // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
      await expectPanelsHold(root);
    }
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Panels />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    await expectPanelsHold(worstCaseRoot(canvasElement));
  },
};

async function expectPanelsHold(root: HTMLElement) {
  // Each panel clips its own content by design, and the handle's grip is
  // wider than its 1px line by design; the check is that the group stays in
  // its frame with the handle between the panels.
  expectNoOverflow(root, {
    ignore: '[data-slot="resizable-panel"], [data-slot="resizable-handle"] > *',
  });
  await expect(
    root.querySelector('[data-slot="resizable-handle"]')
  ).not.toBeNull();
}
