import { Button } from "@keystoneui/react/button";
import {
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import PopoverDefault from "../../../docs/demos/popover/default";
import PopoverWithArrow from "../../../docs/demos/popover/with-arrow";
import PopoverWithForm from "../../../docs/demos/popover/with-form";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectInViewport,
  expectReadableEllipses,
  findSpills,
} from "./content-assertions";
import {
  EMAILS,
  FILE_NAMES,
  LABELS,
  LONG_DESCRIPTION,
  NAMES,
  URLS,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * Popover under worst-case data, opened in a 320 × 640 viewport.
 *
 * | Value        | Source                                | Limit      |
 * | ------------ | ------------------------------------- | ---------- |
 * | title        | `PopoverTitle` children               | none found |
 * | description  | `PopoverDescription` children         | none found |
 * | body rows    | consumer content (docs: label, value) | none found |
 *
 * Stories: Demo (default, with form, with arrow; also at 200% text),
 * WorstCase (an email, a URL and a file name; LTR, RTL, 200% text), Tall
 * (a pasted description taller than the screen scrolls inside the popup),
 * WithArrow (the arrow stays visible, so that popup does not scroll).
 */
const meta = {
  title: "Testing/Worst case/Popover",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Opens each trigger in turn and checks the popup it opens. The docs' rows
 * are thirds of the popup: at 200% text on a phone "Height" wraps inside
 * its third rather than overflowing it. A label column sized to its longest
 * word would keep it whole, but a translated label would then clip.
 */
async function checkOpen(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const triggers = within(root).getAllByRole("button");
  await atViewport(320, 640, async () => {
    for (const trigger of triggers) {
      // Each popup must close before the next opens: one at a time.
      // biome-ignore lint/performance/noAwaitInLoops: popups open in turn
      const popup = await openPopup(trigger, "popover-content");
      await layoutSettled();
      expectNoOverflow(popup);
      // A popup with an arrow does not scroll (a scroller would clip the
      // arrow), so at 200% text on a short phone it can run past the
      // screen. Recorded as a decision; WithArrow pins the arrow instead.
      if (!popup.querySelector('[data-slot="popover-arrow"]')) {
        expectInViewport(popup);
      }
      expectInsidePopup(popup);
      expectReadableEllipses(popup);
      await closePopup("popover-content");
    }
  });
}

/** Everything but the arrow, which points out of the popup by design. */
function expectInsidePopup(popup: HTMLElement) {
  const spills = findSpills(popup).filter(
    (line) => !line.includes('[data-slot="popover-arrow"]')
  );
  if (spills.length > 0) {
    throw new Error(`popover spills:\n  - ${spills.join("\n  - ")}`);
  }
}

function Demos() {
  return (
    <div className="flex flex-col items-start gap-4">
      <PopoverDefault />
      <PopoverWithForm />
      <PopoverWithArrow />
    </div>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/** A share popover: who it goes to, the link, and the file. */
function Share({ name }: { name: string }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        Share
      </PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Share with {EMAILS.long}</PopoverTitle>
          <PopoverDescription>
            {name} gets a link to {URLS.long}
          </PopoverDescription>
        </PopoverHeader>
        <div className="grid gap-2">
          <div className="grid grid-cols-3 items-center gap-4">
            <span className="text-sm">File</span>
            <span className="col-span-2 text-muted-foreground text-sm">
              {FILE_NAMES.camera}
            </span>
          </div>
          <div className="grid grid-cols-3 items-center gap-4">
            <span className="text-sm">{LABELS.germanCompound}</span>
            <span className="col-span-2 text-muted-foreground text-sm">
              {LABELS.frenchExpansion}
            </span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Share name={NAMES.withSuffix} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Share name={NAMES.rtl} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Share name={NAMES.withSuffix} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/** A pasted description, taller than a phone screen. */
export const Tall: Story = {
  render: () => (
    <WorstCaseFrame>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Details
        </PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>{LABELS.longJobTitle}</PopoverTitle>
            <PopoverDescription className="whitespace-pre-line">
              {LONG_DESCRIPTION}
            </PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/**
 * With an arrow the popup cannot scroll: a scroller would clip the arrow,
 * which sits outside the popup's box. The arrow must stay visible.
 */
export const WithArrow: Story = {
  render: () => (
    <WorstCaseFrame>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Share
        </PopoverTrigger>
        <PopoverContent>
          <PopoverArrow />
          <PopoverHeader>
            <PopoverTitle>Share with {EMAILS.long}</PopoverTitle>
            <PopoverDescription>{URLS.long}</PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await checkOpen(root);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(
        within(root).getByRole("button"),
        "popover-content"
      );
      await expect(getComputedStyle(popup).overflowY).toBe("visible");
      await closePopup("popover-content");
    });
  },
};

/**
 * A className with its own overflow (the date pickers' `w-auto
 * overflow-hidden p-0`) keeps the popup's box as it was: no height cap, so
 * nothing is cut off under that `overflow-hidden`.
 */
export const OwnOverflow: Story = {
  render: () => (
    <WorstCaseFrame>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>
          Details
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0">
          <p className="w-64 whitespace-pre-line p-4 text-sm">
            {LONG_DESCRIPTION}
          </p>
        </PopoverContent>
      </Popover>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(
        within(root).getByRole("button"),
        "popover-content"
      );
      const style = getComputedStyle(popup);
      await expect(style.maxHeight).toBe("none");
      await expect(style.overflowY).toBe("hidden");
      await expect(popup.scrollHeight).toBe(popup.clientHeight);
      await closePopup("popover-content");
    });
  },
};
