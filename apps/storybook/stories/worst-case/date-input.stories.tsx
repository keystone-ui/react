import { Button } from "@keystoneui/react/button";
import { DateInput } from "@keystoneui/react/date-input";
import { Field, FieldGroup, FieldLabel } from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { format } from "date-fns";
import { ChevronDown as ChevronDownIcon } from "lucide-react";
import { expect } from "storybook/test";
import DateInputDefault from "../../../docs/demos/date-input/default";
import DateInputPresets from "../../../docs/demos/date-input/presets";
import DateInputRange from "../../../docs/demos/date-input/range";
import DatePickerWithTime from "../../../docs/demos/date-input/with-time";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
  expectSelectValuesFit,
} from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * DateInput and the docs' date pickers under worst-case data, in a 320px
 * frame.
 *
 * | Value        | Source                                | Limit      |
 * | ------------ | ------------------------------------- | ---------- |
 * | typed date   | native `<input type="date">`          | browser    |
 * | picked date  | `format(date, "PPP")` in a Button     | none found |
 * | time         | native `<input type="time">`          | browser    |
 *
 * Stories: Demo (default, range, presets, with time; also at 200% text),
 * PickerOpen (the with-time picker's calendar open in a 320px viewport, also
 * at 200% text), WorstCase (the with-time picker after picking the longest
 * month, LTR and RTL).
 */
const meta = {
  title: "Testing/Worst case/DateInput",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** "September 28th, 2026": the longest `PPP` date in English. */
const PICKED = new Date(2026, 8, 28);

/** The with-time demo's date button and time input, with a date picked. */
function PickedWithTime() {
  return (
    <FieldGroup className="max-w-xs flex-row flex-wrap">
      <Field className="min-w-36 flex-1">
        <FieldLabel htmlFor="wc-date">Date</FieldLabel>
        <Button
          className="justify-between font-normal"
          id="wc-date"
          variant="outline"
        >
          <span className="min-w-0 truncate" title={format(PICKED, "PPP")}>
            {format(PICKED, "PPP")}
          </span>
          <ChevronDownIcon className="text-muted-foreground" />
        </Button>
      </Field>
      <Field className="w-32">
        <FieldLabel htmlFor="wc-time">Time</FieldLabel>
        <Input defaultValue="10:30:00" id="wc-time" step="1" type="time" />
      </Field>
    </FieldGroup>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained([
    ...root.querySelectorAll<HTMLElement>("button[data-slot=button]"),
  ]);
  expectReadableEllipses(root);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <DateInputDefault />
      <DateInputRange />
      <DateInputPresets />
      <DatePickerWithTime />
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

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <PickedWithTime />
        <DateInput defaultValue="2026-09-28" />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** The with-time picker's calendar, open in a 320px viewport. */
async function checkOpen(root: HTMLElement) {
  await check(root);
  const trigger = root.querySelector<HTMLElement>("#date-time-picker");
  await expect(trigger).not.toBeNull();
  await atViewport(320, 640, async () => {
    const popup = await openPopup(trigger as HTMLElement, "popover-content");
    await layoutSettled();
    expectNoOverflow(popup);
    expectInViewport(popup);
    expectSelectValuesFit(popup);
    await closePopup("popover-content");
  });
}

export const PickerOpen: Story = {
  render: () => (
    <WorstCaseFrame>
      <DatePickerWithTime />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/**
 * At 200% text the calendar is taller than the room under the trigger and
 * wider than the phone: the popup scrolls down, the calendar sideways.
 */
export const PickerOpenLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <DatePickerWithTime />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <PickedWithTime />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
