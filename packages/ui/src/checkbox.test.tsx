import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { Checkbox } from "./checkbox";

const WHITESPACE = /\s+/;
const DARK_CHECKED_BG = /^dark:(?:data-checked|aria-checked):bg-/;

describe("Checkbox", () => {
  test("renders correctly", () => {
    render(<Checkbox data-testid="checkbox" />);
    expect(screen.getByTestId("checkbox")).toBeInTheDocument();
  });

  test("has checkbox role", () => {
    render(<Checkbox data-testid="checkbox" />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toBeInTheDocument();
  });

  test("is unchecked by default", () => {
    render(<Checkbox data-testid="checkbox" />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "false");
  });

  test("can be checked by default", () => {
    render(<Checkbox data-testid="checkbox" defaultChecked />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "true");
  });

  test("toggles on click", async () => {
    render(<Checkbox data-testid="checkbox" />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "false");

    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("aria-checked", "true");

    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("aria-checked", "false");
  });

  test("calls onCheckedChange handler", async () => {
    const handleChange = vi.fn();
    render(<Checkbox data-testid="checkbox" onCheckedChange={handleChange} />);
    const checkbox = screen.getByRole("checkbox");

    await userEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledTimes(1);
    // Base UI passes (checked, event) to onCheckedChange
    expect(handleChange.mock.calls[0][0]).toBe(true);
  });

  test("applies disabled state", () => {
    render(<Checkbox data-testid="checkbox" disabled />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("data-disabled", "");
  });

  test("does not toggle when disabled", async () => {
    render(<Checkbox data-testid="checkbox" disabled />);
    const checkbox = screen.getByRole("checkbox");

    await userEvent.click(checkbox);
    expect(checkbox).toHaveAttribute("aria-checked", "false");
  });

  test("applies custom className", () => {
    render(<Checkbox className="custom-class" data-testid="checkbox" />);
    const checkbox = screen.getByTestId("checkbox");
    expect(checkbox).toHaveClass("custom-class");
  });

  test("has data-slot attribute", () => {
    render(<Checkbox data-testid="checkbox" />);
    const checkbox = screen.getByTestId("checkbox");
    expect(checkbox).toHaveAttribute("data-slot", "checkbox");
  });

  test("supports controlled checked state", async () => {
    const handleChange = vi.fn();
    const { rerender } = render(
      <Checkbox
        checked={false}
        data-testid="checkbox"
        onCheckedChange={handleChange}
      />
    );
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-checked", "false");

    // Clicking should call onCheckedChange but not change the visual state
    // since it's controlled
    await userEvent.click(checkbox);
    // Base UI passes (checked, event) to onCheckedChange
    expect(handleChange.mock.calls[0][0]).toBe(true);

    // Rerender with checked=true to simulate controlled update
    rerender(
      <Checkbox
        checked={true}
        data-testid="checkbox"
        onCheckedChange={handleChange}
      />
    );
    expect(checkbox).toHaveAttribute("aria-checked", "true");
  });

  test("supports name attribute for form submission", () => {
    render(<Checkbox data-testid="checkbox" name="my-checkbox" />);
    // Base UI renders a hidden input for form submission
    const hiddenInput = document.querySelector('input[name="my-checkbox"]');
    expect(hiddenInput).toBeInTheDocument();
  });
});

describe("Checkbox invalid and checked", () => {
  // Tailwind sorts dark: after the plain variants, so any dark-mode checked
  // background would beat aria-invalid:data-checked:bg-destructive and paint
  // an invalid, checked box with the primary fill in dark mode.
  test("has no dark-mode checked background that outranks the invalid fill", () => {
    render(<Checkbox aria-invalid="true" defaultChecked />);
    const classes = screen.getByRole("checkbox").className.split(WHITESPACE);
    const darkCheckedBg = classes.filter((c) => DARK_CHECKED_BG.test(c));
    expect(darkCheckedBg).toEqual([]);
    expect(classes).toContain("aria-invalid:data-checked:bg-destructive");
  });
});
