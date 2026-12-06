import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";
import { Toggle } from "./toggle";

// =============================================================================
// Toggle
// =============================================================================
describe("Toggle", () => {
  it("renders with children content", () => {
    render(<Toggle aria-label="Bold">B</Toggle>);
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(<Toggle aria-label="Bold">B</Toggle>);
    expect(screen.getByRole("button")).toHaveAttribute("data-slot", "toggle");
  });

  it("presses to the same depth as the Button beside it", () => {
    render(
      <>
        <Toggle aria-label="Bold">B</Toggle>
        <Button>Save</Button>
      </>
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass(
      "active:scale-[0.98]"
    );
    expect(screen.getByRole("button", { name: "Bold" })).toHaveClass(
      "active:scale-[0.98]"
    );
  });

  it("toggles pressed state on click", async () => {
    const user = userEvent.setup();

    render(<Toggle aria-label="Bold">B</Toggle>);
    const toggle = screen.getByRole("button");

    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("can be controlled via pressed and onPressedChange", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();

    render(
      <Toggle
        aria-label="Bold"
        onPressedChange={onPressedChange}
        pressed={false}
      >
        B
      </Toggle>
    );

    const toggle = screen.getByRole("button");
    await user.click(toggle);

    expect(onPressedChange).toHaveBeenCalledOnce();
  });

  it("respects defaultPressed prop", () => {
    render(
      <Toggle aria-label="Bold" defaultPressed>
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("respects disabled prop", () => {
    render(
      <Toggle aria-label="Bold" disabled>
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("does not toggle when disabled", async () => {
    const user = userEvent.setup();

    render(
      <Toggle aria-label="Bold" disabled>
        B
      </Toggle>
    );

    const toggle = screen.getByRole("button");
    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  it("applies custom className", () => {
    render(
      <Toggle aria-label="Bold" className="custom-class">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass("custom-class");
  });
});

// =============================================================================
// Toggle variants
// =============================================================================
describe("Toggle variants", () => {
  it("applies default variant", () => {
    render(
      <Toggle aria-label="Bold" variant="default">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass("bg-transparent");
  });

  it("applies outline variant", () => {
    render(
      <Toggle aria-label="Bold" variant="outline">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass("border");
  });
});

// =============================================================================
// Toggle sizes
// =============================================================================
describe("Toggle sizes", () => {
  it("applies default size", () => {
    render(
      <Toggle aria-label="Bold" size="default">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass(
      "h-(--ks-control-md,2.5rem)"
    );
  });

  it("applies sm size", () => {
    render(
      <Toggle aria-label="Bold" size="sm">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass("h-(--ks-control-sm,2rem)");
  });

  it("applies lg size", () => {
    render(
      <Toggle aria-label="Bold" size="lg">
        B
      </Toggle>
    );

    expect(screen.getByRole("button")).toHaveClass("h-(--ks-control-lg,3rem)");
  });
});

describe("Toggle pressed fill", () => {
  const PRESSED =
    "aria-pressed:bg-[color-mix(in_oklab,var(--foreground)_var(--ks-toggle-on,8%),transparent)]";

  it("fills a pressed toggle with the neutral foreground, raised in dark", () => {
    for (const variant of ["default", "outline"] as const) {
      const { unmount } = render(
        <Toggle aria-label={variant} defaultPressed variant={variant}>
          B
        </Toggle>
      );
      const toggle = screen.getByRole("button", { name: variant });
      expect(toggle.className).toContain(PRESSED);
      expect(toggle.className).toContain("dark:[--ks-toggle-on:10%]");
      expect(toggle.className).toContain("aria-pressed:text-foreground");
      expect(toggle.className).not.toContain("aria-pressed:bg-accent");
      unmount();
    }
  });

  it("keeps outline's dark resting fill off a pressed toggle", () => {
    render(
      <Toggle aria-label="outline" defaultPressed variant="outline">
        B
      </Toggle>
    );
    const toggle = screen.getByRole("button", { name: "outline" });
    expect(toggle.className).toContain("dark:bg-(--ks-toggle-dark-rest)");
    expect(toggle.className).toContain(
      "aria-pressed:[--ks-toggle-dark-rest:color-mix(in_oklab,var(--foreground)_10%,transparent)]"
    );
    expect(toggle.className.split(" ")).not.toContain("dark:bg-input-bg");
  });

  it("keeps secondary's solid foreground fill", () => {
    render(
      <Toggle aria-label="secondary" defaultPressed variant="secondary">
        B
      </Toggle>
    );
    const toggle = screen.getByRole("button", { name: "secondary" });
    expect(toggle.className).toContain("aria-pressed:bg-foreground");
    expect(toggle.className).not.toContain(PRESSED);
  });
});

describe("Toggle indicator", () => {
  it("adds a hidden check that leaves the name alone", () => {
    render(
      <Toggle defaultPressed indicator="check">
        Notes
      </Toggle>
    );
    const toggle = screen.getByRole("button", { name: "Notes" });
    const indicator = toggle.querySelector('[data-slot="toggle-indicator"]');
    expect(indicator).toHaveAttribute("aria-hidden", "true");
    expect(indicator?.querySelector("svg")).not.toBeNull();
  });

  it("keeps a box for the checkbox indicator, hidden from the name", () => {
    render(<Toggle indicator="checkbox">Files</Toggle>);
    const toggle = screen.getByRole("button", { name: "Files" });
    const indicator = toggle.querySelector('[data-slot="toggle-indicator"]');
    expect(indicator).toHaveAttribute("data-indicator", "checkbox");
    expect(indicator).toHaveAttribute("aria-hidden", "true");
  });

  it("renders no indicator unless asked", () => {
    render(<Toggle>Notes</Toggle>);
    expect(
      screen
        .getByRole("button", { name: "Notes" })
        .querySelector('[data-slot="toggle-indicator"]')
    ).toBeNull();
  });
});
