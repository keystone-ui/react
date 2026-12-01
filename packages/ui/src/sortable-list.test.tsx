import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SortableHandle, SortableItem, SortableList } from "./sortable-list";

const STAGES = ["Lead", "Qualified", "Won"];
const INSTRUCTIONS = /press Space or Enter/;
const OUTSIDE_ITEM = /inside a SortableItem/;
const noop = () => undefined;
const labelOf = (id: string) => id;

function Stages({
  disabled = false,
  onValueChange = noop,
}: {
  disabled?: boolean;
  onValueChange?: (value: string[]) => void;
}) {
  return (
    <SortableList
      aria-label="Stages"
      disabled={disabled}
      getItemLabel={labelOf}
      onValueChange={onValueChange}
      value={STAGES}
    >
      {STAGES.map((stage) => (
        <SortableItem id={stage} key={stage}>
          <SortableHandle aria-label={`Reorder ${stage}`} />
          {stage}
        </SortableItem>
      ))}
    </SortableList>
  );
}

// Moving items needs layout, which jsdom has none of: the keyboard and
// pointer paths are tested in Storybook (real Chromium) and the docs e2e.
describe("SortableList", () => {
  it("is a labelled list of items, in the given order", () => {
    render(<Stages />);
    const list = screen.getByRole("list", { name: "Stages" });
    expect(list).toHaveAttribute("data-slot", "sortable-list");
    const items = screen.getAllByRole("listitem");
    expect(items.map((i) => i.textContent)).toEqual(STAGES);
    expect(items[0]).toHaveAttribute("data-slot", "sortable-item");
  });

  it("gives each handle its name, a sortable role description and instructions", () => {
    render(<Stages />);
    const handle = screen.getByRole("button", { name: "Reorder Qualified" });
    expect(handle).toHaveAttribute("data-slot", "sortable-handle");
    expect(handle).toHaveAttribute("aria-roledescription", "sortable");
    const described = handle.getAttribute("aria-describedby");
    expect(described).toBeTruthy();
    expect(document.getElementById(described ?? "")?.textContent).toMatch(
      INSTRUCTIONS
    );
  });

  it("disables every handle when the list is disabled", () => {
    render(<Stages disabled />);
    for (const handle of screen.getAllByRole("button")) {
      expect(handle).toBeDisabled();
    }
  });

  it("throws a clear error for a handle outside an item", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<SortableHandle aria-label="Lost" />)).toThrow(
      OUTSIDE_ITEM
    );
    spy.mockRestore();
  });
});
