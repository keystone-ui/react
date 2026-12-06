import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  COLOR_PICKER_COLORS,
  ColorPicker,
  hexToHsv,
  hsvToHex,
  normalizeHexColor,
} from "./color-picker";

const RED = COLOR_PICKER_COLORS.find((c) => c.label === "Red")?.value ?? "";
const GREEN = COLOR_PICKER_COLORS.find((c) => c.label === "Green")?.value ?? "";

describe("normalizeHexColor", () => {
  it("accepts 3 and 6 digit hex, with or without #, as lowercase #rrggbb", () => {
    expect(normalizeHexColor("#F00")).toBe("#ff0000");
    expect(normalizeHexColor("12ab9F")).toBe("#12ab9f");
    expect(normalizeHexColor("  #abc ")).toBe("#aabbcc");
  });

  it("rejects anything else", () => {
    expect(normalizeHexColor("")).toBeNull();
    expect(normalizeHexColor("#12345")).toBeNull();
    expect(normalizeHexColor("red")).toBeNull();
    expect(normalizeHexColor("#ggg")).toBeNull();
  });
});

describe("ColorPicker", () => {
  it("is a labelled radio group with a radio per color", () => {
    render(<ColorPicker aria-label="Tag color" defaultValue={RED} />);
    expect(screen.getByRole("radiogroup", { name: "Tag color" })).toBeVisible();
    for (const color of COLOR_PICKER_COLORS) {
      expect(screen.getByRole("radio", { name: color.label })).toBeVisible();
    }
    expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(document.querySelector("[data-slot=color-picker]")).not.toBeNull();
  });

  it("reports the chosen color's value", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        aria-label="Tag color"
        defaultValue={RED}
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole("radio", { name: "Green" }));
    expect(onValueChange).toHaveBeenLastCalledWith(GREEN);
  });

  it("matches the palette ignoring case", () => {
    render(<ColorPicker aria-label="c" value={RED.toUpperCase()} />);
    expect(screen.getByRole("radio", { name: "Red" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });

  it("marks the custom swatch for a color outside the palette", () => {
    render(<ColorPicker aria-label="c" value="#123456" />);
    expect(
      screen.getByRole("button", { name: "Custom color" })
    ).toHaveAttribute("aria-pressed", "true");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-checked", "false");
    }
  });

  it("opens a picker in place with the color's hex, and Done returns", async () => {
    render(<ColorPicker aria-label="c" defaultValue="#123456" />);
    await userEvent.click(screen.getByRole("button", { name: "Custom color" }));
    expect(screen.getByLabelText("Hex color")).toHaveValue("123456");
    expect(
      screen.getByRole("slider", { name: "Saturation and brightness" })
    ).toBeVisible();
    expect(screen.getByRole("slider", { name: "Hue" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    // The panel collapses first, then unmounts.
    await waitFor(() => expect(screen.queryByRole("slider")).toBeNull());
  });

  it("starts the picker from a swatch color, not a fixed default", async () => {
    render(<ColorPicker aria-label="c" defaultValue={GREEN} />);
    await userEvent.click(screen.getByRole("button", { name: "Custom color" }));
    expect(screen.getByLabelText("Hex color")).toHaveValue(GREEN.slice(1));
  });

  it("commits a valid hex typed into the field, and not an invalid one", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        aria-label="c"
        defaultValue={RED}
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Custom color" }));
    const field = screen.getByLabelText("Hex color");
    await userEvent.clear(field);
    await userEvent.type(field, "12");
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field, "ab9F");
    expect(onValueChange).toHaveBeenLastCalledWith("#12ab9f");
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("moves through saturation, brightness and hue with the arrow keys", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        aria-label="c"
        defaultValue="#808080"
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Custom color" }));
    const field = screen.getByRole("slider", {
      name: "Saturation and brightness",
    });
    field.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    // Gray (s 0, v 0.5) gains 10% saturation at hue 0: a muted red.
    expect(onValueChange).toHaveBeenLastCalledWith(
      hsvToHex({ h: 0, s: 0.1, v: 0.502 })
    );
    const hue = screen.getByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(hue).toHaveAttribute("aria-valuenow", "10");
  });

  it("follows the finger that started a drag, not a second one", async () => {
    render(<ColorPicker aria-label="c" defaultValue="#808080" />);
    await userEvent.click(screen.getByRole("button", { name: "Custom color" }));
    const hue = screen.getByRole("slider", { name: "Hue" });
    hue.getBoundingClientRect = () => new DOMRect(0, 0, 10, 100);
    const pointer = (type: string, pointerId: number, clientY: number) =>
      fireEvent(
        hue,
        new PointerEvent(type, { bubbles: true, button: 0, clientY, pointerId })
      );

    pointer("pointerdown", 1, 50);
    expect(hue).toHaveAttribute("aria-valuenow", "180");
    // A second finger lands and moves: the thumb stays with the first.
    pointer("pointerdown", 2, 90);
    pointer("pointermove", 2, 95);
    expect(hue).toHaveAttribute("aria-valuenow", "180");
    // The second lifts; the first is still dragging.
    pointer("pointerup", 2, 95);
    pointer("pointermove", 1, 25);
    expect(hue).toHaveAttribute("aria-valuenow", "90");
    pointer("pointerup", 1, 25);
    pointer("pointermove", 1, 75);
    expect(hue).toHaveAttribute("aria-valuenow", "90");
  });

  it("can leave out the custom color", () => {
    render(<ColorPicker allowCustom={false} aria-label="c" />);
    expect(screen.queryByRole("button", { name: "Custom color" })).toBeNull();
  });

  it("takes its own palette", () => {
    render(
      <ColorPicker
        aria-label="c"
        colors={[{ label: "Brand", value: "#0050ff" }]}
        defaultValue="#0050ff"
      />
    );
    expect(screen.getAllByRole("radio")).toHaveLength(1);
    expect(screen.getByRole("radio", { name: "Brand" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });
});

describe("hex and HSV", () => {
  it("round-trips every palette color", () => {
    for (const { value } of COLOR_PICKER_COLORS) {
      const hsv = hexToHsv(value);
      expect(hsv && hsvToHex(hsv)).toBe(value);
    }
  });

  it("reads primaries and gray", () => {
    expect(hexToHsv("#ff0000")).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv("#00ff00")?.h).toBe(120);
    expect(hexToHsv("#808080")?.s).toBe(0);
    expect(hexToHsv("nope")).toBeNull();
  });
});
