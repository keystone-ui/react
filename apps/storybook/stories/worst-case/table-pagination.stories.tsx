import { TablePagination } from "@keystoneui/react/table-pagination";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * TablePagination under worst-case data: the footer of a data table, at
 * 320px on a phone and at 280px in a dashboard card on a desktop screen.
 *
 * What the footer renders, and where it comes from:
 *
 * | Value          | Source                         | Limit                       |
 * | -------------- | ------------------------------ | --------------------------- |
 * | selection line | `selectedCount`, `totalCount`  | both optional               |
 * | page status    | `pageIndex`, `pageCount`       | pageCount shown as ≥ 1      |
 * | page size      | `pageSize`, `pageSizeOptions`  | shown from the wide layout  |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), InCard (a 280px card
 * on a 1280px screen), Wide (1280px), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/TablePagination",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Counts {
  pageCount: number;
  pageIndex: number;
  selectedCount?: number;
  totalCount?: number;
}

function Footer(counts: Counts) {
  return (
    <div className="py-3">
      <TablePagination
        onPageIndexChange={() => undefined}
        onPageSizeChange={() => undefined}
        pageSize={10}
        {...counts}
      />
    </div>
  );
}

const part = (root: HTMLElement, slot: string) =>
  root.querySelector<HTMLElement>(`[data-slot="table-pagination-${slot}"]`);

const isShown = (el: Element | null) =>
  el !== null && el.getBoundingClientRect().width > 0;

const middle = (el: Element | null) => {
  const box = el?.getBoundingClientRect();
  return box ? box.top + box.height / 2 : Number.NaN;
};

/**
 * Checks the two lines, that nothing spills, and the layout: the compact
 * footer (count on its own row, two buttons) or, from 42rem, the wide one
 * (count beside rows per page and all four buttons).
 */
async function expectFooter(
  root: HTMLElement,
  expected: { info: string; status: string },
  layout: "compact" | "wide" = "compact"
) {
  await layoutSettled();
  await expect({
    info: part(root, "info")?.textContent,
    status: part(root, "status")?.textContent,
  }).toEqual(expected);
  expectNoOverflow(root);
  const buttons = part(root, "buttons")?.querySelectorAll("button") ?? [];
  const wide = layout === "wide";
  await expect({
    buttons: [...buttons].filter(isShown).length,
    countBesideControls:
      Math.abs(middle(part(root, "info")) - middle(part(root, "controls"))) < 2,
    pageSize: isShown(part(root, "page-size")),
  }).toEqual({
    buttons: wide ? 4 : 2,
    countBesideControls: wide,
    pageSize: wide,
  });
}

function frame(
  counts: Counts,
  width: FrameWidth = "phone",
  dir?: "rtl",
  textScale?: 1 | 2
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Footer {...counts} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: frame({
    pageCount: 3,
    pageIndex: 0,
    selectedCount: 0,
    totalCount: 23,
  }),
  play: async ({ canvasElement }) => {
    await expectFooter(worstCaseRoot(canvasElement), {
      info: "0 of 23 rows selected.",
      status: "Page 1 of 3",
    });
  },
};

/**
 * Three rows selected with no `totalCount`, then 1,284 of them on page 1 of
 * 1,284; and a stale page index left over after a filter shrank the list.
 */
const WORST: Counts = {
  pageCount: 3,
  pageIndex: 5,
  selectedCount: 3,
};

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    await expectFooter(worstCaseRoot(canvasElement), {
      info: "3 rows selected.",
      status: "Page 3 of 3",
    });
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

/** One row in all, selected: singular, not "row(s)". */
export const One: Story = {
  render: frame({
    pageCount: 1,
    pageIndex: 0,
    selectedCount: 1,
    totalCount: 1,
  }),
  play: async ({ canvasElement }) => {
    await expectFooter(worstCaseRoot(canvasElement), {
      info: "1 of 1 row selected.",
      status: "Page 1 of 1",
    });
  },
};

/** No rows: page 1 of 1, nothing selected. */
export const Empty: Story = {
  render: frame({
    pageCount: 0,
    pageIndex: 0,
    selectedCount: 0,
    totalCount: 0,
  }),
  play: async ({ canvasElement }) => {
    await expectFooter(worstCaseRoot(canvasElement), {
      info: "0 of 0 rows selected.",
      status: "Page 1 of 1",
    });
  },
};

/** 1,284 selected of 12,840 rows, on page 1,284 of 1,284. */
export const Huge: Story = {
  render: frame({
    pageCount: 1284,
    pageIndex: 1283,
    selectedCount: 1284,
    totalCount: 12_840,
  }),
  play: async ({ canvasElement }) => {
    await expectFooter(worstCaseRoot(canvasElement), {
      info: "1,284 of 12,840 rows selected.",
      status: "Page 1,284 of 1,284",
    });
  },
};

/** Vitest's tester page; absent when Storybook runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}
const realPage = () => (globalThis as { __realPage?: RealPage }).__realPage;

/**
 * A 280px dashboard card on a 1280px screen: the footer lays itself out for
 * the card it is in, not for the screen.
 */
export const InCard: Story = {
  render: frame(
    { pageCount: 1284, pageIndex: 0, selectedCount: 3, totalCount: 12_840 },
    "sidebar"
  ),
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
      await expectFooter(worstCaseRoot(canvasElement), {
        info: "3 of 12,840 rows selected.",
        status: "Page 1 of 1,284",
      });
    } finally {
      await page.viewport(before.width, before.height);
    }
  },
};

/** The same footer across a 1280px screen gets the wide layout. */
export const Wide: Story = {
  render: frame(
    { pageCount: 1284, pageIndex: 0, selectedCount: 3, totalCount: 12_840 },
    "wide"
  ),
  play: async ({ canvasElement }) => {
    await expectFooter(
      worstCaseRoot(canvasElement),
      { info: "3 of 12,840 rows selected.", status: "Page 1 of 1,284" },
      "wide"
    );
  },
};
