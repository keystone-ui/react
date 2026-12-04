import { Button } from "@keystoneui/react/button";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES } from "./fixtures";
import { WorstCaseFrame } from "./frame";
import {
  animationsFinished,
  atViewport,
  expectNoOverlap,
  textRects,
} from "./geometry";

/**
 * Modal under worst-case data, at a 320px and a 640px viewport, in RTL and
 * at 200% text. The popup is portaled and sized against the viewport, so the
 * plays resize the tester page and measure the popup itself.
 *
 * What Modal renders, and where it comes from:
 *
 * | Value        | Source                      | Limit                     |
 * | ------------ | --------------------------- | ------------------------- |
 * | title        | `ModalTitle` children       | popup `max-w-lg` (`sm:`)  |
 * | description  | `ModalDescription`          | as above                  |
 * | body         | children                    | as above                  |
 * | footer       | `ModalFooter` children      | as above                  |
 * | corner close | `showCloseButton`, strings  | 24px, top end             |
 *
 * A delete confirmation names the thing being deleted: a file name, an
 * email.
 */
const meta = {
  title: "Testing/Worst case/Modal",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function DeleteFile({ dir, name }: { dir?: "rtl"; name: string }) {
  return (
    <Modal defaultOpen>
      <ModalContent dir={dir}>
        <ModalHeader>
          <ModalTitle>Delete “{name}”?</ModalTitle>
          <ModalDescription>
            {name} is shared with {EMAILS.long}. They lose access as soon as you
            delete it.
          </ModalDescription>
        </ModalHeader>
        <ModalFooter>
          <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
          <Button variant="destructive">Delete</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

const popup = () =>
  waitFor(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-slot="modal-content"]'
    );
    expect(el).not.toBeNull();
    return el as HTMLElement;
  });

/**
 * No spill out of the popup, no title text under the corner close button,
 * and the lines of a wrapped title do not overlap.
 */
async function expectModalHolds() {
  const content = await popup();
  await animationsFinished(content);
  await layoutSettled();
  expectNoOverflow(content);
  const title = content.querySelector('[data-slot="modal-title"]') as Element;
  const close = content.querySelector(
    ':scope > [data-slot="modal-close"]'
  ) as Element;
  expectNoOverlap(title, close);
  const lines = textRects(title).sort((a, b) => a.top - b.top);
  for (let index = 1; index < lines.length; index += 1) {
    const [above, below] = [lines[index - 1], lines[index]];
    if (below.top > above.top + 1) {
      // biome-ignore lint/performance/noAwaitInLoops: one line at a time
      await expect(below.top).toBeGreaterThanOrEqual(above.bottom - 1);
    }
  }
}

export const Demo: Story = {
  render: () => <DeleteFile name="Q3 report.pdf" />,
  play: async () => {
    await atViewport(320, 640, expectModalHolds);
    await atViewport(640, 640, expectModalHolds);
  },
};

export const WorstCase: Story = {
  render: () => <DeleteFile name={FILE_NAMES.camera} />,
  play: async () => {
    await atViewport(320, 640, expectModalHolds);
    await atViewport(640, 640, expectModalHolds);
  },
};

export const RightToLeft: Story = {
  render: () => <DeleteFile dir="rtl" name={FILE_NAMES.document} />,
  play: async () => {
    await atViewport(320, 640, expectModalHolds);
    await atViewport(640, 640, async () => {
      await expectModalHolds();
      // The close button sits at the inline end, which is the left in RTL.
      const content = await popup();
      const close = content.querySelector(
        ':scope > [data-slot="modal-close"]'
      ) as Element;
      const box = content.getBoundingClientRect();
      await expect(close.getBoundingClientRect().left - box.left).toBeLessThan(
        box.width / 2
      );
    });
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <DeleteFile name={FILE_NAMES.camera} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, expectModalHolds);
  },
};
