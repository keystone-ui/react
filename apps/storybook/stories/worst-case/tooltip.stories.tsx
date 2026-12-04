import { Button } from "@keystoneui/react/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@keystoneui/react/tooltip";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { atViewport, expectInViewport } from "./content-assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { popupBySlot } from "./popups";

/**
 * Tooltip under worst-case data, open in a 320 × 640 viewport.
 *
 * | Value   | Source                  | Limit                         |
 * | ------- | ----------------------- | ----------------------------- |
 * | content | `TooltipContent` text   | `max-w-xs`, wraps anywhere    |
 *
 * Stories: WorstCase (a URL, an email and a translated label; LTR, RTL,
 * 200% text). The docs' tooltips hold a few words, which the worst case
 * covers.
 */
const meta = {
  title: "Testing/Worst case/Tooltip",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Copy() {
  return (
    <TooltipProvider>
      <Tooltip defaultOpen>
        <TooltipTrigger render={<Button variant="outline" />}>
          Copy link
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {`${LABELS.frenchExpansion}: ${URLS.long}, shared by ${EMAILS.long}`}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

async function checkOpen(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await atViewport(320, 640, async () => {
    const popup = await popupBySlot("tooltip-content");
    await layoutSettled();
    expectNoOverflow(popup);
    expectInViewport(popup);
  });
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Copy />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Copy />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Copy />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};
