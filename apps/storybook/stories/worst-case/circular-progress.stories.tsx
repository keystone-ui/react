import {
  CircularProgress,
  CircularProgressIndicator,
  CircularProgressLabel,
  CircularProgressTrack,
  CircularProgressValue,
} from "@keystoneui/react/circular-progress";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { textRects } from "./geometry";

/**
 * CircularProgress with a value and a label in its hole, the with-label
 * demo's composition, at every size, in RTL and at 200% text.
 *
 * What CircularProgress renders, and where it comes from:
 *
 * | Value  | Source                                   | Limit                |
 * | ------ | ---------------------------------------- | -------------------- |
 * | value  | Base UI `Progress.Value`, percent of max | Base UI formatting   |
 * | label  | `CircularProgressLabel` children         | none found           |
 * | ring   | `value` within `min` and `max`           | clamped to 0 to 100% |
 *
 * The hole is 84% of the ring (stroke 8 of 100 on each side): 40px at
 * `sm`, 54px at `default`, 81px at `lg`. A translated label ("Abgeschlossen")
 * is the worst case, and `min` equal to `max` an edge in the ring's maths.
 */
const meta = {
  title: "Testing/Worst case/CircularProgress",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Ring {
  label?: string;
  max?: number;
  min?: number;
  size?: "sm" | "default" | "lg";
  value: number;
}

const DEMO: Ring[] = [
  { label: "Done", size: "lg", value: 72 },
  { label: "Complete", size: "lg", value: 100 },
];

const WORST: Ring[] = [
  { label: "Abgeschlossen", size: "lg", value: 100 },
  { label: "Hochgeladen", size: "default", value: 72 },
  { label: "Fertig", size: "sm", value: 9 },
  { label: "Synchronisierung", size: "lg", value: NUMBERS.overPercent },
];

function Rings({ rings }: { rings: Ring[] }) {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {rings.map((ring) => (
        <CircularProgress
          key={`${ring.label}-${ring.size}`}
          max={ring.max}
          min={ring.min}
          size={ring.size}
          value={ring.value}
        >
          <CircularProgressTrack />
          <CircularProgressIndicator />
          <div className="flex flex-col items-center">
            <CircularProgressValue />
            {ring.label ? (
              <CircularProgressLabel>{ring.label}</CircularProgressLabel>
            ) : null}
          </div>
        </CircularProgress>
      ))}
    </div>
  );
}

/**
 * Every line of the value and the label sits inside the hole: at the
 * line's vertical middle, its ends are within the inner circle.
 */
function textOverRing(ring: Element): string[] {
  const box = ring.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const inner = (box.width / 2) * 0.84;
  const failures: string[] = [];
  for (const slot of ["circular-progress-value", "circular-progress-label"]) {
    const part = ring.querySelector(`[data-slot="${slot}"]`);
    if (!part) {
      continue;
    }
    for (const line of textRects(part)) {
      const dy = line.top + line.height / 2 - cy;
      const half = Math.sqrt(Math.max(0, inner ** 2 - dy ** 2));
      const out = Math.max(cx - half - line.left, line.right - (cx + half));
      if (out > 1) {
        failures.push(
          `${part.textContent}: ${Math.round(out)}px over the ring (${Math.round(box.width)}px ring)`
        );
      }
    }
  }
  return failures;
}

async function expectRingsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const failures = [
      ...root.querySelectorAll('[data-slot="circular-progress"]'),
    ].flatMap(textOverRing);
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await expect(failures).toEqual([]);
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Rings rings={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectRingsHold(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Rings rings={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Rings rings={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectRingsHold(canvasElement);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Rings rings={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectRingsHold(canvasElement);
  },
};

/**
 * `min` equal to `max` (a quota of zero, a step count of none): the ring
 * reads full or empty, never NaN.
 */
export const ZeroRange: Story = {
  render: () => (
    <WorstCaseFrame>
      <Rings
        rings={[
          { max: 0, min: 0, value: 0 },
          { max: 5, min: 5, value: 5 },
        ]}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const offsets = await waitFor(() => {
      const circles = [
        ...canvasElement.querySelectorAll(
          '[data-slot="circular-progress-indicator"]'
        ),
      ];
      expect(circles).toHaveLength(2);
      return circles.map((circle) =>
        Number(circle.getAttribute("stroke-dashoffset"))
      );
    });
    await expect(offsets.every(Number.isFinite)).toBe(true);
  },
};
