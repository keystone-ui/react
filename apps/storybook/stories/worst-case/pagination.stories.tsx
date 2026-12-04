import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@keystoneui/react/pagination";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Pagination under worst-case data: page numbers the app formats and passes
 * as children, at 320px and in a 280px card on a 1280px screen.
 *
 * | Value          | Source               | Limit                         |
 * | -------------- | -------------------- | ----------------------------- |
 * | page number    | children ("1,284")   | link grows with its label     |
 * | Previous, Next | `text` prop          | text shown from `sm` (screen) |
 * | number of items| the app's window     | none                          |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), InCard (a 280px card on
 * a 1280px screen, where Previous and Next show their text), One, Huge.
 */
const meta = {
  title: "Testing/Worst case/Pagination",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COUNT = new Intl.NumberFormat("en-US");

/** `null` is an ellipsis. */
function Pages({
  current,
  pages,
}: {
  current: number;
  pages: readonly (number | null)[];
}) {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#" />
        </PaginationItem>
        {pages.map((page, index) => (
          <PaginationItem key={page ?? `gap-${index}`}>
            {page === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink href="#" isActive={page === current}>
                {COUNT.format(page)}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#" />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

/** Every page control is inside the frame, where a tap or a scroll reaches. */
async function expectReachable(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const frame = root.getBoundingClientRect();
  const outside = [...root.querySelectorAll("a")]
    .filter((link) => {
      const box = link.getBoundingClientRect();
      return box.left < frame.left - 1 || box.right > frame.right + 1;
    })
    .map((link) => link.getAttribute("aria-label") ?? link.textContent);
  await expect(outside).toEqual([]);
}

/** The docs demo: Previous, 1, 2, 3, ellipsis, Next. */
const DEMO = { current: 2, pages: [1, 2, 3, null] } as const;

/** A sibling window around page 1,284 of 1,290. */
const WORST = {
  current: 1284,
  pages: [1, null, 1283, 1284, 1285, null, 1290],
} as const;

function frame(
  pages: { current: number; pages: readonly (number | null)[] },
  width: FrameWidth = "phone",
  dir?: "rtl",
  textScale?: 1 | 2
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Pages {...pages} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: frame(DEMO),
  play: async ({ canvasElement }) => {
    await expectReachable(worstCaseRoot(canvasElement));
  },
};

/**
 * How far each row of page controls sits off the list's centre: a row
 * wrapped under a centred list is centred too.
 */
function rowOffsets(root: HTMLElement): number[] {
  const list = root.querySelector('[data-slot="pagination-content"]');
  if (!list) {
    return [Number.NaN];
  }
  const box = list.getBoundingClientRect();
  const rows = new Map<number, { left: number; right: number }>();
  for (const item of list.children) {
    const { left, right, top } = item.getBoundingClientRect();
    const key = Math.round(top);
    const row = rows.get(key) ?? { left, right };
    rows.set(key, {
      left: Math.min(row.left, left),
      right: Math.max(row.right, right),
    });
  }
  return [...rows.values()].map((row) =>
    Math.round(Math.abs(row.left - box.left - (box.right - row.right)) / 2)
  );
}

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReachable(root);
    const offsets = rowOffsets(root);
    await expect(offsets.length).toBeGreaterThan(1);
    await expect(offsets.every((offset) => offset <= 1)).toBe(true);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, "phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: frame(WORST, "phone", undefined, 2),
};

/** One page: Previous, 1, Next. */
export const One: Story = {
  render: frame({ current: 1, pages: [1] }),
  play: async ({ canvasElement }) => {
    await expectReachable(worstCaseRoot(canvasElement));
  },
};

/** Every page of 41, with no ellipsis: an app that forgot the window. */
export const Huge: Story = {
  render: frame({
    current: 20,
    pages: Array.from({ length: 41 }, (_, index) => index + 1),
  }),
  play: async ({ canvasElement }) => {
    await expectReachable(worstCaseRoot(canvasElement));
  },
};

/** Vitest's tester page; absent when Storybook runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}
const realPage = () => (globalThis as { __realPage?: RealPage }).__realPage;

/**
 * A 280px card on a 1280px screen: Previous and Next show their text, which
 * is gated on the screen's width, not the card's.
 */
export const InCard: Story = {
  render: frame(WORST, "sidebar"),
  play: async ({ canvasElement }) => {
    const page = realPage();
    if (!page) {
      return;
    }
    const before = { height: window.innerHeight, width: window.innerWidth };
    try {
      await page.viewport(1280, 800);
      await waitFor(() =>
        expect(document.documentElement.clientWidth).toBe(1280)
      );
      await expectReachable(worstCaseRoot(canvasElement));
    } finally {
      await page.viewport(before.width, before.height);
    }
  },
};
