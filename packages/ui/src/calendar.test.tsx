import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Calendar } from "./calendar";

describe("Calendar week numbers", () => {
  // react-day-picker hands the WeekNumber slot `scope="row"` and
  // `role="rowheader"`, which are only valid on a <th>. Rendering a <td>
  // produced axe `scope-attr-valid` violations on every row.
  it("renders each week number as a row header cell", () => {
    const { container } = render(
      <Calendar
        defaultMonth={new Date(2026, 0, 12)}
        mode="single"
        showWeekNumber
      />
    );

    const cells = container.querySelectorAll('[role="rowheader"]');
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell.tagName).toBe("TH");
      expect(cell).toHaveAttribute("scope", "row");
    }
  });
});

describe("Calendar weeks", () => {
  // Four to six rows by month moved everything below the calendar whenever
  // the month changed, and a popover opened above its trigger moved its own
  // month buttons. February 2026 starts on a Sunday and fills four rows;
  // August 2026 starts on a Saturday and needs six.
  const weeks = (container: HTMLElement) =>
    container.querySelectorAll('[role="grid"] tbody tr').length;

  it("shows six weeks in every month", () => {
    const short = render(
      <Calendar defaultMonth={new Date(2026, 1, 10)} mode="single" />
    );
    const long = render(
      <Calendar defaultMonth={new Date(2026, 7, 10)} mode="single" />
    );

    expect(weeks(short.container)).toBe(6);
    expect(weeks(long.container)).toBe(6);
  });

  it("follows the month with fixedWeeks={false}", () => {
    const { container } = render(
      <Calendar
        defaultMonth={new Date(2026, 1, 10)}
        fixedWeeks={false}
        mode="single"
      />
    );

    expect(weeks(container)).toBe(4);
  });
});
