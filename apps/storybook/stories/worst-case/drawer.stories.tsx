import { Button } from "@keystoneui/react/button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@keystoneui/react/drawer";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, IDS, URLS } from "./fixtures";
import { WorstCaseFrame } from "./frame";
import { animationsFinished, atViewport } from "./geometry";

/**
 * Drawer under worst-case data: a side drawer at a 320px viewport (75% of
 * it, 240px), a bottom drawer, RTL and 200% text. The popup is portaled, so
 * the plays resize the tester page and measure the popup itself.
 *
 * What Drawer renders, and where it comes from:
 *
 * | Value       | Source                     | Limit                        |
 * | ----------- | -------------------------- | ---------------------------- |
 * | title       | `DrawerTitle` children     | side: `w-3/4`, `sm:max-w-sm` |
 * | description | `DrawerDescription`        | as above                     |
 * | body        | `DrawerBody` children      | scrolls; `overflow-x-hidden` |
 * | footer      | `DrawerFooter` children    | as above                     |
 *
 * An inspector drawer is titled by the record it shows: an id, an email.
 * The inner region clips sideways, so a spill is cut off, not painted.
 */
const meta = {
  title: "Testing/Worst case/Drawer",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Inspector({
  dir,
  side = "right",
  title,
  email,
}: {
  dir?: "rtl";
  email: string;
  side?: "right" | "down";
  title: string;
}) {
  return (
    <Drawer defaultOpen swipeDirection={side}>
      <DrawerContent dir={dir}>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{email}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <p>Refund requested from the payments page 12 days ago.</p>
        </DrawerBody>
        {/* Dismissive first, primary last: the footer stacks it on top. */}
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
          <Button>Refund</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

async function expectDrawerHolds() {
  const content = await waitFor(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-slot="drawer-content"]'
    );
    expect(el).not.toBeNull();
    return el as HTMLElement;
  });
  await animationsFinished(content);
  await layoutSettled();
  expectNoOverflow(content);
}

export const Demo: Story = {
  render: () => (
    <Inspector email="olivia.martin@example.com" title="Payment 4b87f2e4" />
  ),
  play: async () => {
    await atViewport(320, 640, expectDrawerHolds);
  },
};

export const WorstCase: Story = {
  render: () => <Inspector email={EMAILS.long} title={`Payment ${IDS.uuid}`} />,
  play: async () => {
    await atViewport(320, 640, expectDrawerHolds);
  },
};

export const Bottom: Story = {
  render: () => <Inspector email={EMAILS.long} side="down" title={URLS.long} />,
  play: async () => {
    await atViewport(320, 640, expectDrawerHolds);
  },
};

export const RightToLeft: Story = {
  render: () => (
    <Inspector dir="rtl" email={EMAILS.long} title={`Payment ${IDS.uuid}`} />
  ),
  play: async () => {
    await atViewport(320, 640, expectDrawerHolds);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Inspector email={EMAILS.long} title={`Payment ${IDS.uuid}`} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, expectDrawerHolds);
  },
};
