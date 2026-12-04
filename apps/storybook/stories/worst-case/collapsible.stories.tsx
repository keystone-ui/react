import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@keystoneui/react/collapsible";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChevronsUpDown as ChevronsUpDownIcon } from "lucide-react";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, LONG_DESCRIPTION } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished } from "./geometry";

/**
 * Collapsible renders no data of its own: the panel is consumer markup in
 * an `overflow-hidden` box sized from a measured height. The suspected
 * break is the measured height outliving the open animation, so content
 * that grows after opening (text reflowing at a larger size, a late row)
 * is cut off at the bottom. The clip itself stays: it is what the height
 * animation needs, and Trace (P3) builds on it.
 */
const meta = {
  title: "Testing/Worst case/Collapsible",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Files({ names }: { names: string[] }) {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between rounded-md border px-4 py-2 font-medium text-sm">
        {names.length} files
        <ChevronsUpDownIcon className="size-4" />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-2 space-y-2" data-testid="rows">
          {names.map((name) => (
            <div
              className="wrap-anywhere rounded-md border px-4 py-2 text-sm"
              key={name}
            >
              {name}
            </div>
          ))}
          <p className="text-muted-foreground text-sm">{LONG_DESCRIPTION}</p>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The open panel shows all of its content: nothing is cut off below. */
async function expectPanelWhole(root: HTMLElement) {
  const panel = root.querySelector(
    '[data-slot="collapsible-content"]'
  ) as HTMLElement;
  await animationsFinished(panel);
  await layoutSettled();
  expectNoOverflow(root);
  await expect(panel.scrollHeight - panel.clientHeight).toBeLessThanOrEqual(1);
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Files names={[FILE_NAMES.camera, FILE_NAMES.document]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await waitFor(() =>
      expect(
        root.querySelector('[data-slot="collapsible-content"]')
      ).toBeVisible()
    );
    await expectPanelWhole(root);
    // Text grows after the panel opened (the reader zooms to 200%): the
    // panel follows its content instead of keeping the height it measured.
    const html = document.documentElement;
    const saved = html.style.fontSize;
    html.style.fontSize = "200%";
    try {
      await expectPanelWhole(root);
    } finally {
      html.style.fontSize = saved;
    }
  },
};
