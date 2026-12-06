import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@keystoneui/react/input-otp";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import InputOTPDefault from "../../../docs/demos/input-otp/default";
import InputOTPFourDigits from "../../../docs/demos/input-otp/four-digits";
import InputOTPLoading from "../../../docs/demos/input-otp/loading";
import InputOTPWithLabel from "../../../docs/demos/input-otp/with-label";
import InputOTPWithSeparator from "../../../docs/demos/input-otp/with-separator";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * InputOTP under worst-case widths: one character per slot, so the risk is
 * the row of fixed slots, not the data.
 *
 * | Value      | Source                     | Limit                 |
 * | ---------- | -------------------------- | --------------------- |
 * | character  | one typed character a slot | 1                     |
 * | slots      | children (4 or 6 in docs)  | `length`              |
 *
 * Stories: Demo (default, four digits, separators, label, loading; also at
 * 200% text and RTL), Dialog (six slots, separators and the spinner in a
 * 240px dialog body on a phone, also at 200% text).
 */
const meta = {
  title: "Testing/Worst case/InputOTP",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The loading spinner turns, so its square box is measured at an angle and
 * reaches past its 16px slot by up to 3px; the circle it draws does not.
 */
const SPINNER_TURNS = { ignore: "svg.animate-spin" };

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root, SPINNER_TURNS);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <InputOTPDefault />
      <InputOTPFourDigits />
      <InputOTPWithSeparator />
      <InputOTPWithLabel />
      <InputOTPLoading />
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

/** Six slots, two separators and the spinner, loading. */
function SixWithSpinner() {
  return (
    <InputOTP isLoading length={6}>
      <InputOTPGroup>
        <InputOTPSlot aria-label="Character 1 of 6" />
        <InputOTPSlot aria-label="Character 2 of 6" />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot aria-label="Character 3 of 6" />
        <InputOTPSlot aria-label="Character 4 of 6" />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot aria-label="Character 5 of 6" />
        <InputOTPSlot aria-label="Character 6 of 6" />
      </InputOTPGroup>
    </InputOTP>
  );
}

/**
 * A Modal body on a 320px phone: 2rem margin, 1.5rem padding a side. The
 * slots narrow below their 40px to fit, and stay a finger's target, WCAG
 * 2.5.8's 24px. At 200% text they narrow to about 13px, still 80px tall:
 * the spinner grows with the text, like every icon.
 */
export const Dialog: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="mx-auto w-60">
        <SixWithSpinner />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    const widths = [
      ...root.querySelectorAll<HTMLElement>("[data-slot=input-otp-slot]"),
    ].map((slot) => slot.getBoundingClientRect().width);
    await expect(widths).toHaveLength(6);
    await expect(Math.min(...widths)).toBeGreaterThanOrEqual(24);
  },
};

export const DialogLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="mx-auto w-[240px]">
        <SixWithSpinner />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
