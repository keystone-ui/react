import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it, vi } from "vitest";

import {
  Table,
  TableColumnResizer,
  TableHead,
  TableHeader,
  TableRow,
  useTableColumnWidths,
} from "./table";

// Drag is asserted in real Chromium (the Resizable story); jsdom has no
// layout and no pointer capture. These cover the keyboard, ARIA and reset.
function renderResizer(
  props: Partial<React.ComponentProps<typeof TableColumnResizer>> = {}
) {
  const onWidthChange = vi.fn();
  const onReset = vi.fn();
  render(
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>
            Company
            <TableColumnResizer
              aria-label="Resize Company column"
              maxWidth={400}
              minWidth={80}
              onReset={onReset}
              onWidthChange={onWidthChange}
              width={200}
              {...props}
            />
          </TableHead>
        </TableRow>
      </TableHeader>
    </Table>
  );
  return {
    handle: screen.getByRole("separator", { name: "Resize Company column" }),
    onReset,
    onWidthChange,
  };
}

describe("TableColumnResizer", () => {
  it("is a focusable vertical separator carrying its width as a value", () => {
    const { handle } = renderResizer();
    expect(handle).toHaveAttribute("tabindex", "0");
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-valuenow", "200");
    expect(handle).toHaveAttribute("aria-valuemin", "80");
    expect(handle).toHaveAttribute("aria-valuemax", "400");
    expect(handle).toHaveAttribute("data-slot", "table-column-resizer");
  });

  it("anchors itself to the head without overriding a sticky head", () => {
    renderResizer();
    expect(screen.getByRole("columnheader")).toHaveClass(
      "[:where(&:has([data-slot=table-column-resizer]))]:relative"
    );
  });

  it("resizes by step on arrow keys", () => {
    const { handle, onWidthChange } = renderResizer({ step: 16 });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onWidthChange.mock.calls).toEqual([[216], [184]]);
  });

  it("clamps to the limits, and Home/End jump to them", () => {
    const { handle, onWidthChange } = renderResizer({ width: 390 });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "Home" });
    fireEvent.keyDown(handle, { key: "End" });
    expect(onWidthChange.mock.calls).toEqual([[400], [80], [400]]);
  });

  it("resets on double-click and on Enter", () => {
    const { handle, onReset, onWidthChange } = renderResizer();
    fireEvent.doubleClick(handle);
    fireEvent.keyDown(handle, { key: "Enter" });
    expect(onReset).toHaveBeenCalledTimes(2);
    expect(onWidthChange).not.toHaveBeenCalled();
  });

  it("follows the pointer that started a drag, not a second one", () => {
    const { handle, onWidthChange } = renderResizer();
    const pointer = (type: string, pointerId: number, clientX: number) =>
      fireEvent(
        handle,
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          cancelable: true,
          clientX,
          pointerId,
        })
      );

    pointer("pointerdown", 1, 100);
    // A second finger lands on the handle and moves: the column ignores it.
    pointer("pointerdown", 2, 300);
    pointer("pointermove", 2, 350);
    expect(onWidthChange).not.toHaveBeenCalled();
    pointer("pointerup", 2, 350);
    // The first is still dragging.
    pointer("pointermove", 1, 120);
    expect(onWidthChange).toHaveBeenLastCalledWith(220);
    pointer("pointerup", 1, 120);
    pointer("pointermove", 1, 160);
    expect(onWidthChange).toHaveBeenCalledTimes(1);
  });

  it("leaves other keys alone", () => {
    const { handle, onWidthChange } = renderResizer();
    fireEvent.keyDown(handle, { key: "a" });
    expect(onWidthChange).not.toHaveBeenCalled();
  });
});

describe("useTableColumnWidths", () => {
  const defaults = { company: 200, stage: 160 };

  it("starts from the defaults, overridden by initial, and totals them", () => {
    const { result } = renderHook(() =>
      useTableColumnWidths(defaults, { initial: { stage: 120 } })
    );
    expect(result.current.widths).toEqual({ company: 200, stage: 120 });
    expect(result.current.total).toBe(320);
  });

  it("clamps and rounds what it sets", () => {
    const { result } = renderHook(() =>
      useTableColumnWidths(defaults, { maxWidth: 300, minWidth: 60 })
    );
    act(() => result.current.setWidth("company", 999));
    act(() => result.current.setWidth("stage", 10.4));
    expect(result.current.widths).toEqual({ company: 300, stage: 60 });
  });

  it("resets one column or all of them", () => {
    const { result } = renderHook(() => useTableColumnWidths(defaults));
    act(() => result.current.setWidth("company", 320));
    act(() => result.current.setWidth("stage", 240));
    act(() => result.current.reset("company"));
    expect(result.current.widths).toEqual({ company: 200, stage: 240 });
    act(() => result.current.reset());
    expect(result.current.widths).toEqual(defaults);
  });

  it("keeps reset stable across renders", () => {
    const { result, rerender } = renderHook(() =>
      useTableColumnWidths({ company: 200 })
    );
    const first = result.current.reset;
    rerender();
    expect(result.current.reset).toBe(first);
  });
});
