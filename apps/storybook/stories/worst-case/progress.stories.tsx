import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@keystoneui/react/progress";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { textRects } from "./geometry";

/**
 * Progress with a label and a value, in the with-label demo's row, on a
 * 320px phone, in a 280px sidebar, in RTL and at 200% text.
 *
 * What Progress renders, and where it comes from:
 *
 * | Value | Source                                     | Limit              |
 * | ----- | ------------------------------------------ | ------------------ |
 * | label | `ProgressLabel` children                   | none found         |
 * | value | Base UI `Progress.Value`, percent of max   | Base UI formatting |
 * | bar   | `value` within min and max                 | track clips it     |
 *
 * An upload names its file, so the worst label is an unbreakable file name.
 */
const meta = {
  title: "Testing/Worst case/Progress",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Bar {
  label: string;
  value: number;
}

const DEMO: Bar[] = [{ label: "Uploading files...", value: 45 }];

const WORST: Bar[] = [
  { label: `Uploading ${FILE_NAMES.camera}`, value: 45 },
  { label: FILE_NAMES.document, value: NUMBERS.overPercent },
  { label: "Vorbereitung der Datenübertragung", value: NUMBERS.zero },
];

/** The with-label demo's composition, one bar per item. */
function Bars({ bars }: { bars: Bar[] }) {
  return (
    <div className="flex flex-col gap-4">
      {bars.map((bar) => (
        <Progress key={bar.label} value={bar.value}>
          <div className="flex items-baseline justify-between gap-2">
            <ProgressLabel>{bar.label}</ProgressLabel>
            <ProgressValue />
          </div>
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
      ))}
    </div>
  );
}

/**
 * No spill; the value whole on one line beside the label; and the lines of
 * a wrapped label do not touch.
 */
async function expectBarsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const progress of root.querySelectorAll('[data-slot="progress"]')) {
      const value = progress.querySelector(
        '[data-slot="progress-value"]'
      ) as Element;
      const tops = new Set(
        textRects(value).map((rect) => Math.round(rect.top))
      );
      // biome-ignore lint/performance/noAwaitInLoops: one bar at a time
      await expect(tops.size).toBe(1);
      const label = progress.querySelector(
        '[data-slot="progress-label"]'
      ) as Element;
      const lines = textRects(label).sort((a, b) => a.top - b.top);
      for (let index = 1; index < lines.length; index += 1) {
        const [above, below] = [lines[index - 1], lines[index]];
        if (below.top > above.top + 1) {
          // A line box is the font's height: line-height under 1.2 makes
          // the boxes of two lines overlap, and descenders touch ascenders.
          // biome-ignore lint/performance/noAwaitInLoops: one line at a time
          await expect(below.top - above.top).toBeGreaterThanOrEqual(
            above.height
          );
        }
      }
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Bars bars={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectBarsHold(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Bars bars={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Bars bars={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Bars bars={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectBarsHold(canvasElement);
    // Past max, the bar stops full and the value is Base UI's text.
    const [root] = worstCaseRoots(canvasElement);
    const [, over] = root.querySelectorAll('[data-slot="progress"]');
    const track = over
      .querySelector('[data-slot="progress-track"]')
      ?.getBoundingClientRect();
    const bar = over
      .querySelector('[data-slot="progress-indicator"]')
      ?.getBoundingClientRect();
    await expect(bar?.width).toBeCloseTo(track?.width ?? 0, 0);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Bars bars={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectBarsHold(canvasElement);
  },
};
