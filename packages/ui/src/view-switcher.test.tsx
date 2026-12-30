import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ViewSwitcher } from "./view-switcher";

const items = [
  { value: "open", label: "Open", count: 0 },
  {
    value: "mine",
    label: "Mine",
    count: "1,200",
    icon: <span aria-hidden>★</span>,
  },
  { value: "lost", label: "Lost", disabled: true },
] as const;

describe("ViewSwitcher", () => {
  it("keeps the active view controlled and reveals it to Reel", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <ViewSwitcher items={items} value="open" onValueChange={onValueChange} />
    );
    const open = screen.getByRole("button", { name: "Open 0", pressed: true });
    const mine = screen.getByRole("button", {
      name: "Mine 1,200",
      pressed: false,
    });
    expect(open).toHaveTextContent("Open 0");
    expect(open).toHaveAttribute("data-selected");
    expect(open).toHaveAttribute("type", "button");
    expect(mine).toHaveAttribute("data-slot", "view-switcher-item");
    await user.click(open);
    await user.click(screen.getByRole("button", { name: "Lost" }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(mine);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("mine");
    expect(open).toHaveAttribute("aria-pressed", "true");
    rerender(
      <ViewSwitcher items={items} value="mine" onValueChange={onValueChange} />
    );
    expect(open).not.toHaveAttribute("data-selected");
    expect(mine).toHaveAttribute("data-selected");
    expect(mine).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("★")).toBeVisible();
  });
  it("labels the group, forwards arrow preferences and supports keyboard activation", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ViewSwitcher
        aria-label="Library"
        items={items}
        value="open"
        arrows="none"
        onValueChange={onValueChange}
      />
    );
    const group = screen.getByRole("group", { name: "Library" });
    expect(group.closest('[data-slot="reel"]')).toHaveAttribute(
      "data-arrows",
      "none"
    );
    await user.tab();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("mine");
  });
});

it("moves focus with horizontal arrows without changing views until activation", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <ViewSwitcher items={items} value="open" onValueChange={onValueChange} />
  );
  await user.tab();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: "Mine 1,200" })).toHaveFocus();
  expect(onValueChange).not.toHaveBeenCalled();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: "Open 0" })).toHaveFocus();
});
