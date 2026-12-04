import {
  SelectionBar,
  SelectionBarBullet,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarLink,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  FileSpreadsheet as FileSpreadsheetIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis, scrollsSideways } from "./readable";

/**
 * SelectionBar under worst-case data: the bulk-actions bar of a table, at
 * 320px.
 *
 * | Value          | Source                          | Limit             |
 * | -------------- | ------------------------------- | ----------------- |
 * | label          | the app ("1,284 … selected")    | none              |
 * | select-all     | the app ("Select all 5,000")    | none              |
 * | actions        | buttons, menus, a destructive   | the bar scrolls   |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Huge.
 */
const meta = {
  title: "Testing/Worst case/SelectionBar",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const COUNT = new Intl.NumberFormat("en-US");
const PLURAL = new Intl.PluralRules("en-US");

function Bar({
  count,
  noun,
  total,
}: {
  count: number;
  noun: [one: string, other: string];
  total: number;
}) {
  const word = PLURAL.select(count) === "one" ? noun[0] : noun[1];
  return (
    <SelectionBar onClear={() => undefined} open position="inline">
      <SelectionBarClose />
      <SelectionBarGroup>
        <SelectionBarLabel>
          {`${COUNT.format(count)} ${word} selected`}
        </SelectionBarLabel>
        {count < total ? (
          <>
            <SelectionBarBullet />
            <SelectionBarLink>{`Select all ${COUNT.format(total)}`}</SelectionBarLink>
          </>
        ) : null}
      </SelectionBarGroup>
      <SelectionBarButton>Change status</SelectionBarButton>
      <SelectionBarButton>Assign</SelectionBarButton>
      <SelectionBarButton>Priority</SelectionBarButton>
      <SelectionBarSeparator />
      <SelectionBarButton tone="success">
        <FileSpreadsheetIcon />
        Export CSV
      </SelectionBarButton>
      <SelectionBarButton tone="destructive">
        <TrashIcon />
        Delete
      </SelectionBarButton>
    </SelectionBar>
  );
}

/** The element that scrolls the actions sideways. */
function scroller(root: HTMLElement): HTMLElement {
  const toolbar = root.querySelector<HTMLElement>('[role="toolbar"]');
  if (!toolbar) {
    throw new Error("no toolbar");
  }
  const scrolling = [toolbar, ...toolbar.querySelectorAll<HTMLElement>("*")];
  return (
    scrolling.find((el) => getComputedStyle(el).overflowX === "auto") ?? toolbar
  );
}

/**
 * Nothing spills, a cut label has its full text as a title, and when the
 * actions do not fit, the end that hides them fades, so the bar reads as
 * scrollable.
 */
async function expectBar(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
  const viewport = scroller(root);
  if (scrollsSideways(viewport)) {
    await expect(
      getComputedStyle(viewport).getPropertyValue("--ks-scroll-fade-end")
    ).toBe("1");
  }
}

function frame(
  props: Parameters<typeof Bar>[0],
  dir?: "rtl",
  textScale?: 1 | 2
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <Bar {...props} />
    </WorstCaseFrame>
  );
}

/** The with-bulk-actions demo: 3 of 20 tickets. */
export const Demo: Story = {
  render: frame({ count: 3, noun: ["ticket", "tickets"], total: 20 }),
  play: async ({ canvasElement }) => {
    await expectBar(worstCaseRoot(canvasElement));
  },
};

const WORST = {
  count: 1284,
  noun: ["conversation", "conversations"] as [string, string],
  total: 5000,
};

const fade = (viewport: HTMLElement) => {
  const style = getComputedStyle(viewport);
  return {
    end: style.getPropertyValue("--ks-scroll-fade-end"),
    start: style.getPropertyValue("--ks-scroll-fade-start"),
  };
};

/**
 * "1,284 conversations selected" and "Select all 5,000" leave the actions
 * no room. The label keeps its words, the actions scroll, the end fades
 * while there is more, and scrolling to the end brings Delete into view with
 * the fade moved to the start.
 */
export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBar(root);
    await expect(
      root.querySelector('[data-slot="selection-bar-label"]')?.textContent
    ).toBe("1,284 conversations selected");
    const viewport = scroller(root);
    await expect(scrollsSideways(viewport)).toBe(true);
    await expect(fade(viewport)).toEqual({ end: "1", start: "0" });
    // Negative in right-to-left, so scroll by the sign of the direction.
    const rtl = getComputedStyle(viewport).direction === "rtl";
    viewport.scrollLeft = (rtl ? -1 : 1) * viewport.scrollWidth;
    await layoutSettled();
    await expect(fade(viewport)).toEqual({ end: "0", start: "1" });
    const bar = viewport.getBoundingClientRect();
    const remove = [...root.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("Delete"))
      ?.getBoundingClientRect();
    await expect(
      Boolean(
        remove && remove.left >= bar.left - 1 && remove.right <= bar.right + 1
      )
    ).toBe(true);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: frame(WORST, undefined, 2),
};

/** Every row selected: no select-all link. */
export const One: Story = {
  render: frame({ count: 1, noun: ["ticket", "tickets"], total: 1 }),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBar(root);
    await expect(
      root.querySelector('[data-slot="selection-bar-label"]')?.textContent
    ).toBe("1 ticket selected");
  },
};

/** A million of a million. */
export const Huge: Story = {
  render: frame({
    count: 1_000_000,
    noun: ["row", "rows"],
    total: 1_000_000,
  }),
  play: async ({ canvasElement }) => {
    await expectBar(worstCaseRoot(canvasElement));
  },
};
