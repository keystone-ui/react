import { Calendar } from "@keystoneui/react/calendar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { format } from "date-fns";
import { de, fr } from "react-day-picker/locale";
import { expect } from "storybook/test";
import CalendarDefault from "../../../docs/demos/calendar/default";
import CalendarMonthYear from "../../../docs/demos/calendar/month-year";
import CalendarWeekNumbers from "../../../docs/demos/calendar/week-numbers";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectSelectValuesFit } from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Calendar under worst-case data, in a 320px frame.
 *
 * | Value           | Source                                  | Limit      |
 * | --------------- | --------------------------------------- | ---------- |
 * | month dropdown  | `formatMonthDropdown` (Calendar's own)  | 12 options |
 * | year dropdown   | react-day-picker, `startMonth`/`endMonth` | none found |
 * | weekday names   | react-day-picker, from `locale`         | 7          |
 * | month caption   | react-day-picker, from `locale`         | none found |
 *
 * Stories: Demo (default, month and year dropdowns, week numbers), Locale
 * (German and French with dropdowns: the month names must follow `locale`
 * and fit their select; in seven columns they must clear the nav buttons),
 * LargeText (the calendar scrolls sideways inside a phone at 200% text).
 */
const meta = {
  title: "Testing/Worst case/Calendar",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** September has the longest short name in French ("sept."). */
const SEPTEMBER = new Date(2026, 8, 1);
/** March reads "März" in German, not the English "Mar". */
const MARCH = new Date(2026, 2, 1);

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectSelectValuesFit(root);
}

/** The month select shows the month in the calendar's own locale. */
async function expectMonthIn(root: HTMLElement, label: string) {
  const month = root.querySelector("select") as HTMLSelectElement;
  await expect(month.selectedOptions[0]?.text).toBe(label);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <CalendarDefault />
        <CalendarMonthYear />
        <CalendarWeekNumbers />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const LocaleGerman: Story = {
  render: () => (
    <WorstCaseFrame>
      <Calendar
        captionLayout="dropdown"
        defaultMonth={MARCH}
        locale={de}
        mode="single"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    await expectMonthIn(root, format(MARCH, "LLL", { locale: de }));
  },
};

export const LocaleFrench: Story = {
  render: () => (
    <WorstCaseFrame>
      <Calendar
        captionLayout="dropdown"
        defaultMonth={SEPTEMBER}
        locale={fr}
        mode="single"
        showWeekNumber
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    await expectMonthIn(root, format(SEPTEMBER, "LLL", { locale: fr }));
  },
};

/**
 * Without week numbers the caption is seven columns wide: the month and year
 * selects sit between the two nav buttons and must not run under them.
 */
export const LocaleFrenchSevenColumns: Story = {
  render: () => (
    <WorstCaseFrame>
      <Calendar
        captionLayout="dropdown"
        defaultMonth={SEPTEMBER}
        locale={fr}
        mode="single"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    await expectMonthIn(root, format(SEPTEMBER, "LLL", { locale: fr }));
    const selects = [...root.querySelectorAll("select")].map((select) =>
      select.getBoundingClientRect()
    );
    const navButtons = [
      ...root.querySelectorAll(".rdp-button_previous, .rdp-button_next"),
    ].map((button) => button.getBoundingClientRect());
    await expect(selects).toHaveLength(2);
    await expect(navButtons).toHaveLength(2);
    const overlaps = selects.flatMap((select) =>
      navButtons.map(
        (button) =>
          Math.min(select.right, button.right) -
          Math.max(select.left, button.left)
      )
    );
    await expect(Math.max(...overlaps)).toBeLessThanOrEqual(0);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <CalendarMonthYear />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
