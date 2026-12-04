import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@keystoneui/react/slider";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId } from "react";
import { expect } from "storybook/test";
import SliderControlled from "../../../docs/demos/slider/controlled";
import SliderCustomStep from "../../../docs/demos/slider/custom-step";
import SliderDefault from "../../../docs/demos/slider/default";
import SliderRange from "../../../docs/demos/slider/range";
import SliderWithLabel from "../../../docs/demos/slider/with-label";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Slider under worst-case data, in a 320px frame.
 *
 * | Value       | Source                                   | Limit      |
 * | ----------- | ---------------------------------------- | ---------- |
 * | value       | `SliderValue`, formatted by `format`     | min, max   |
 * | range value | "a – b" from a render function (docs)    | min, max   |
 * | label       | the docs' label beside the value         | none found |
 *
 * Stories: Demo (default, label, range, step, controlled; also at 200% text
 * and RTL), WorstCase (a German label and a euro range in German format;
 * LTR, RTL, 200% text).
 */
const meta = {
  title: "Testing/Worst case/Slider",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each value stays on one line, clear of its label. */
async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  for (const value of root.querySelectorAll<HTMLElement>(
    "[data-slot=slider-value]"
  )) {
    const range = document.createRange();
    range.selectNodeContents(value);
    const lines = new Set(
      [...range.getClientRects()].map((rect) => Math.round(rect.top))
    );
    // biome-ignore lint/performance/noAwaitInLoops: one value at a time
    await expect(lines.size, `"${value.textContent}" wraps`).toBe(1);
    const label = value.previousElementSibling;
    if (label) {
      const a = label.getBoundingClientRect();
      const b = value.getBoundingClientRect();
      const sameLine = a.top < b.bottom && b.top < a.bottom;
      const apart = Math.max(b.left - a.right, a.left - b.right);
      // Side by side they keep a gap; stacked, the value sits under it.
      await expect(
        sameLine ? apart : Number.POSITIVE_INFINITY,
        "label and value touch"
      ).toBeGreaterThanOrEqual(8);
    }
  }
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <SliderDefault />
      <SliderWithLabel />
      <SliderRange />
      <SliderCustomStep />
      <SliderControlled />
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
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** The docs' range row with a German label and euro values in German. */
function PriceRange() {
  const id = useId();
  return (
    <Slider
      aria-labelledby={id}
      className="max-w-sm"
      defaultValue={[1000, 5000]}
      format={{ currency: "EUR", maximumFractionDigits: 0, style: "currency" }}
      locale="de-DE"
      max={10_000}
      min={0}
    >
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
        <span className="font-medium text-sm" id={id}>
          Preisspanne pro Übernachtung
        </span>
        <SliderValue>
          {(formattedValues) => formattedValues.join(" – ")}
        </SliderValue>
      </div>
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          <SliderThumb aria-label="Minimum" index={0} />
          <SliderThumb aria-label="Maximum" index={1} />
        </SliderTrack>
      </SliderControl>
    </Slider>
  );
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <PriceRange />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <PriceRange />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <PriceRange />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
