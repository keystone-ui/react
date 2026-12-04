import { Checkbox } from "@keystoneui/react/checkbox";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { expectNoOverflow, findOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import {
  DARK,
  FRAME_WIDTHS,
  WorstCaseFrame,
  worstCaseRoot,
  worstCaseRoots,
} from "./frame";

/**
 * Tests of the worst-case harness itself: `expectNoOverflow` passes what is
 * deliberate and fails each kind of overflow, and `WorstCaseFrame` applies
 * and undoes its conditions.
 */
const meta = {
  title: "Testing/Worst case/Harness",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const byTestId = (root: HTMLElement, id: string) =>
  root.querySelector(`[data-testid="${id}"]`) as HTMLElement;

/**
 * Deliberate overflow is not a failure: a scroller that really scrolls, an
 * email that really truncates, an input holding a long URL, a screen-reader
 * label, and a Checkbox whose invisible hit area reaches past the row.
 */
export const PassesDeliberateOverflow: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-3 p-3">
        <div className="overflow-x-auto" data-testid="scroller">
          <table style={{ width: 640 }}>
            <tbody>
              <tr>
                <td>{EMAILS.long}</td>
                <td>{LABELS.longJobTitle}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="truncate" data-testid="truncated">
          {EMAILS.long}
        </p>
        <input
          aria-label="Link"
          className="w-full border"
          data-testid="input"
          defaultValue={URLS.long}
        />
        <p className="wrap-anywhere">{EMAILS.long}</p>
        <label
          className="flex items-center justify-between gap-2"
          data-testid="hit-area-row"
        >
          <span className="sr-only">{LABELS.frenchExpansion}</span>
          Email me about {LABELS.germanCompound}
          <Checkbox />
        </label>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);

    // Positive controls: each exemption is really exercised, so a pass below
    // means the helper let real overflow through, not that there was none.
    const controls = ["scroller", "truncated", "input", "hit-area-row"];
    const overflows = (id: string) => {
      const el = byTestId(root, id);
      return el.scrollWidth > el.clientWidth + 1;
    };
    await expect(controls.filter((id) => !overflows(id))).toEqual([]);

    await expect(findOverflow(root)).toEqual([]);
    expectNoOverflow(root);
  },
};

/**
 * Each failure the helper exists to catch, one per frame, and the message
 * names the element. The red run of an uncaught failure is in the PR.
 */
export const CatchesEachOverflow: Story = {
  render: () => (
    <div className="flex flex-col">
      <WorstCaseFrame>
        {/* Unbreakable text in a fixed-width box. */}
        <p data-testid="unbreakable" style={{ width: 200 }}>
          {EMAILS.long}
        </p>
      </WorstCaseFrame>
      <WorstCaseFrame>
        {/* Clipped without an ellipsis: the end of the title is lost. */}
        <p className="overflow-hidden whitespace-nowrap" data-testid="clipped">
          {LABELS.longJobTitle}
        </p>
      </WorstCaseFrame>
      <WorstCaseFrame>
        {/* A row whose label cannot shrink pushes past the frame. */}
        <div className="flex items-center gap-2" data-testid="row">
          <span className="shrink-0 whitespace-nowrap" data-testid="rigid">
            {EMAILS.long}
          </span>
        </div>
      </WorstCaseFrame>
      <WorstCaseFrame>
        {/* A bleed past the start edge, which scrollWidth never sees. */}
        <div data-testid="bleed" style={{ marginInlineStart: -24 }}>
          {LABELS.longStatus}
        </div>
      </WorstCaseFrame>
      {/* The same failures right to left, where they spill to the left. */}
      <WorstCaseFrame dir="rtl">
        <p data-testid="rtl-unbreakable" style={{ width: 200 }}>
          {EMAILS.long}
        </p>
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <div className="flex items-center gap-2" data-testid="rtl-row">
          <span className="shrink-0 whitespace-nowrap" data-testid="rtl-rigid">
            {EMAILS.long}
          </span>
        </div>
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const [unbreakable, clipped, rigid, bleed, rtlUnbreakable, rtlRigid] =
      worstCaseRoots(canvasElement);

    const kinds = (root: HTMLElement) =>
      findOverflow(root).map((failure) => ({
        kind: failure.kind,
        testId: failure.element.getAttribute("data-testid"),
      }));

    await expect(kinds(unbreakable)).toEqual([
      { kind: "own-box", testId: "unbreakable" },
    ]);
    await expect(() => expectNoOverflow(unbreakable)).toThrow(
      /p\[data-testid="unbreakable"\].*overflows its own box/
    );

    await expect(kinds(clipped)).toEqual([
      { kind: "own-box", testId: "clipped" },
    ]);
    await expect(() => expectNoOverflow(clipped)).toThrow(
      /p\[data-testid="clipped"\].*overflows its own box/
    );

    await expect(kinds(rigid)).toEqual([
      { kind: "own-box", testId: "row" },
      { kind: "outside-root", testId: "rigid" },
    ]);
    await expect(() => expectNoOverflow(rigid)).toThrow(
      /span\[data-testid="rigid"\].*past the root's right edge/
    );

    await expect(kinds(bleed)).toEqual([
      { kind: "outside-root", testId: "bleed" },
    ]);
    await expect(() => expectNoOverflow(bleed)).toThrow(
      /div\[data-testid="bleed"\].*sticks out 24px past the root's left edge/
    );

    await expect(kinds(rtlUnbreakable)).toEqual([
      { kind: "own-box", testId: "rtl-unbreakable" },
    ]);
    await expect(() => expectNoOverflow(rtlUnbreakable)).toThrow(
      /p\[data-testid="rtl-unbreakable"\].*past its left edge/
    );
    await expect(kinds(rtlRigid)).toEqual([
      { kind: "own-box", testId: "rtl-row" },
      { kind: "outside-root", testId: "rtl-rigid" },
    ]);
    await expect(() => expectNoOverflow(rtlRigid)).toThrow(
      /span\[data-testid="rtl-rigid"\].*past the root's left edge/
    );

    // `ignore` leaves an element out everywhere: its own box, and as the
    // reason its row overflows.
    await expect(
      findOverflow(clipped, { ignore: '[data-testid="clipped"]' })
    ).toEqual([]);
    await expect(
      findOverflow(rigid, { ignore: '[data-testid="rigid"]' })
    ).toEqual([]);
  },
};

function RemovableFrame() {
  const [shown, setShown] = useState(true);
  return (
    <div>
      <button onClick={() => setShown(false)} type="button">
        Remove frame
      </button>
      {shown ? (
        <WorstCaseFrame dir="rtl" textScale={2} width="sidebar">
          <p data-testid="text">{LABELS.longStatus}</p>
        </WorstCaseFrame>
      ) : null}
    </div>
  );
}

/**
 * The frame's conditions: a fixed px width that 200% text does not widen,
 * RTL on the measured box, the dark theme on the root, and the root font size
 * restored once the frame unmounts.
 */
export const FrameConditions: Story = {
  ...DARK,
  render: () => <RemovableFrame />,
  play: async ({ canvasElement }) => {
    const html = document.documentElement;
    const root = worstCaseRoot(canvasElement);
    const text = byTestId(root, "text");

    await expect(html.classList.contains("dark")).toBe(true);
    await expect(getComputedStyle(html).fontSize).toBe("32px");
    await expect(getComputedStyle(text).fontSize).toBe("32px");
    await expect(root.getBoundingClientRect().width).toBe(FRAME_WIDTHS.sidebar);
    await expect(getComputedStyle(text).direction).toBe("rtl");

    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Remove frame" })
    );
    await waitFor(() => expect(getComputedStyle(html).fontSize).toBe("16px"));
    await expect(html.style.fontSize).toBe("");
  },
};

/**
 * Ends with a 200% frame still mounted, in the dark theme. The story after
 * it checks that neither reaches the next story (a file's stories share one
 * page and run in export order).
 */
export const LeavesScaledTextMounted: Story = {
  ...DARK,
  render: () => (
    <WorstCaseFrame textScale={2}>
      <p>{LABELS.longStatus}</p>
    </WorstCaseFrame>
  ),
  play: async () => {
    const html = document.documentElement;
    await expect(getComputedStyle(html).fontSize).toBe("32px");
    await expect(html.classList.contains("dark")).toBe(true);
  },
};

/** Starts at the default text size and the light theme. */
export const NextStoryStartsClean: Story = {
  render: () => (
    <WorstCaseFrame>
      <p>{LABELS.longStatus}</p>
    </WorstCaseFrame>
  ),
  play: async () => {
    const html = document.documentElement;
    await expect(getComputedStyle(html).fontSize).toBe("16px");
    await expect(html.style.fontSize).toBe("");
    await expect(html.classList.contains("dark")).toBe(false);
  },
};
