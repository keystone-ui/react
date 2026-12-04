import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@keystoneui/react/alert-dialog";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Trash2Icon } from "lucide-react";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES, LONG_DESCRIPTION } from "./fixtures";
import { WorstCaseFrame } from "./frame";
import { animationsFinished, atViewport, expectInViewport } from "./geometry";

/**
 * AlertDialog under worst-case data, at a 320×568 and a 640×640 viewport, in
 * RTL and at 200% text. The popup is portaled and sized against the
 * viewport, so the plays resize the tester page and measure the popup.
 *
 * What AlertDialog renders, and where it comes from:
 *
 * | Value       | Source                       | Limit                       |
 * | ----------- | ---------------------------- | --------------------------- |
 * | media       | `AlertDialogMedia` children  | 40px box                    |
 * | title       | `AlertDialogTitle` children  | popup `max-w-xs`/`max-w-sm` |
 * | description | `AlertDialogDescription`     | none found (no max height)  |
 * | actions     | `AlertDialogAction`/`Cancel` | none found                  |
 *
 * The title names what is being deleted; the description can carry a
 * pasted reason or the full list of what goes with it.
 */
const meta = {
  title: "Testing/Worst case/AlertDialog",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function DeleteFile({
  dir,
  name,
  details,
}: {
  details: string;
  dir?: "rtl";
  name: string;
}) {
  return (
    <AlertDialog defaultOpen>
      <AlertDialogContent dir={dir}>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>{details}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const popup = () =>
  waitFor(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-slot="alert-dialog-content"]'
    );
    expect(el).not.toBeNull();
    return el as HTMLElement;
  });

/**
 * No spill, the whole popup inside the viewport with a margin at the sides,
 * and the confirm action reachable.
 */
async function expectDialogHolds() {
  const content = await popup();
  // The open transition scales the popup; measure it at rest.
  await animationsFinished(content);
  await layoutSettled();
  expectNoOverflow(content);
  expectInViewport(content);
  const box = content.getBoundingClientRect();
  await expect(box.left).toBeGreaterThanOrEqual(15);
  await expect(window.innerWidth - box.right).toBeGreaterThanOrEqual(15);
  const action = content.querySelector(
    '[data-slot="alert-dialog-action"]'
  ) as HTMLElement;
  // Reachable: inside the popup's scrollport, or scrolled to.
  action.scrollIntoView({ block: "nearest" });
  expectInViewport(action);
}

const SHORT =
  "This permanently deletes the file for everyone it is shared with.";
const WORST_DETAILS = `It is shared with ${EMAILS.long}. ${LONG_DESCRIPTION}`;

export const Demo: Story = {
  render: () => <DeleteFile details={SHORT} name="Q3 report.pdf" />,
  play: async () => {
    await atViewport(320, 568, expectDialogHolds);
    await atViewport(640, 640, expectDialogHolds);
  },
};

export const WorstCase: Story = {
  render: () => <DeleteFile details={WORST_DETAILS} name={FILE_NAMES.camera} />,
  play: async () => {
    await atViewport(320, 568, expectDialogHolds);
    await atViewport(640, 640, expectDialogHolds);
  },
};

export const RightToLeft: Story = {
  render: () => (
    <DeleteFile details={WORST_DETAILS} dir="rtl" name={FILE_NAMES.document} />
  ),
  play: async () => {
    await atViewport(320, 568, expectDialogHolds);
    await atViewport(640, 640, expectDialogHolds);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <DeleteFile details={SHORT} name={FILE_NAMES.camera} />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 568, expectDialogHolds);
  },
};
