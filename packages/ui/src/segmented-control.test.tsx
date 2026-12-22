import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";

describe("SegmentedControl", () => {
  it("keeps a single choice on repeat clicks and submits its value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form aria-label="Settings">
        <SegmentedControl
          aria-label="View"
          defaultValue="day"
          name="view"
          onValueChange={onChange}
        >
          <SegmentedControlItem value="day">Day</SegmentedControlItem>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
        </SegmentedControl>
      </form>
    );

    const form = screen.getByRole<HTMLFormElement>("form");
    const week = screen.getByRole("radio", { name: "Week" });
    expect(new FormData(form).getAll("view")).toEqual(["day"]);
    await user.click(week);
    await user.click(week);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe("week");
    expect(screen.getByRole("radio", { checked: true })).toBe(week);
    expect(new FormData(form).getAll("view")).toEqual(["week"]);
  });

  it("honors the controlled value until the parent updates it", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const fullWidth = () => "w-full";
    const selected = ({ checked }: { checked: boolean }) =>
      checked ? "selected" : undefined;
    const view = (value: string) => (
      <SegmentedControl
        aria-label="View"
        className={fullWidth}
        onValueChange={onChange}
        value={value}
      >
        <SegmentedControlItem value="day">Day</SegmentedControlItem>
        <SegmentedControlItem className={selected} value="week">
          Week
        </SegmentedControlItem>
      </SegmentedControl>
    );
    const { rerender } = render(view("day"));
    const group = screen.getByRole("radiogroup", { name: "View" });
    expect(group).toHaveAttribute("data-slot", "segmented-control");
    expect(group).toHaveClass("w-full");
    const indicator = group.querySelector<HTMLElement>(
      '[data-slot="segmented-control-indicator"]'
    );
    const offset = () =>
      indicator?.style.getPropertyValue("--ks-segment-offset");
    const week = screen.getByRole("radio", { name: "Week" });
    expect(week).toHaveAttribute("data-slot", "segmented-control-item");
    await user.click(week);
    expect(onChange.mock.calls[0][0]).toBe("week");
    expect(week).not.toBeChecked();
    expect(offset()).toBe("0%");
    rerender(view("week"));
    expect(week).toBeChecked();
    expect(week).toHaveClass("selected");
    await waitFor(() => expect(offset()).toBe("100%"));
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    "blocks changes when %o",
    async (props) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <SegmentedControl
          defaultValue="day"
          onValueChange={onChange}
          {...props}
        >
          <SegmentedControlItem value="day">Day</SegmentedControlItem>
          <SegmentedControlItem value="week">Week</SegmentedControlItem>
        </SegmentedControl>
      );
      await user.click(screen.getByRole("radio", { name: "Week" }));
      expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
      expect(onChange).not.toHaveBeenCalled();
    }
  );
});
