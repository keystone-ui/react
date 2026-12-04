import { Button, buttonVariants } from "@keystoneui/react/button";
import { Reel } from "@keystoneui/react/reel";
import { cn } from "@keystoneui/react/utils";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SlidersHorizontal } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, manyItems } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { scrollsSideways } from "./readable";

/**
 * Reel under worst-case data: a row of category links at 320px, beside a
 * filter button in a flex toolbar, as a list page puts it.
 *
 * What a Reel renders, and where it comes from:
 *
 * | Value          | Source                          | Limit                     |
 * | -------------- | ------------------------------- | ------------------------- |
 * | the row        | its one child (a `w-max` list)  | none: it scrolls          |
 * | item labels    | the links or chips in the row   | none found                |
 * | current item   | `aria-current` in the row       | revealed when it changes  |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), Empty, One, Huge.
 */
const meta = {
  title: "Testing/Worst case/Reel",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEMO = ["All", "Featured", "Games", "Music", "Film & TV", "Books"];
const WORST = [
  "All",
  LABELS.germanCompound,
  "Film & TV",
  LABELS.frenchExpansion,
  "📚 Books",
];

function Toolbar({ items }: { items: string[] }) {
  return (
    <div className="flex items-center gap-2 p-3">
      <Reel className="flex-1">
        <ul className="flex w-max gap-1">
          {items.map((item, index) => (
            <li key={item}>
              <a
                aria-current={index === 0 ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    size: "sm",
                    variant: index === 0 ? "secondary" : "ghost",
                  }),
                  "rounded-full"
                )}
                href={`#${index}`}
              >
                {item}
              </a>
            </li>
          ))}
        </ul>
      </Reel>
      <Button size="sm" variant="outline">
        <SlidersHorizontal />
        Filter
      </Button>
    </div>
  );
}

/** The toolbar stays inside the frame; the row scrolls when it is wider. */
async function expectReel(root: HTMLElement, wider: boolean) {
  await layoutSettled();
  expectNoOverflow(root);
  const viewport = root.querySelector('[data-slot="reel-viewport"]');
  if (!viewport) {
    throw new Error("no reel viewport");
  }
  await expect(scrollsSideways(viewport)).toBe(wider);
  const button = root.querySelector("button");
  await expect(button?.getBoundingClientRect().right).toBeLessThanOrEqual(
    root.getBoundingClientRect().right + 1
  );
}

function render(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Toolbar items={WORST} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Toolbar items={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReel(worstCaseRoot(canvasElement), true);
  },
};

/** A German compound, a sentence-length label and an emoji in the row. */
export const WorstCase: Story = {
  render: render("phone"),
  play: async ({ canvasElement }) => {
    await expectReel(worstCaseRoot(canvasElement), true);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: render("phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: render("phone", undefined, 2),
};

/** An empty row: nothing to scroll. */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Toolbar items={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReel(worstCaseRoot(canvasElement), false);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Toolbar items={["A"]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReel(worstCaseRoot(canvasElement), false);
  },
};

/** 120 categories. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Toolbar items={manyItems(120, (index) => `Category ${index + 1}`)} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReel(worstCaseRoot(canvasElement), true);
  },
};
