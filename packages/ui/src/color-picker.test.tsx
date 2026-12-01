import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  COLOR_PICKER_COLORS,
  ColorPicker,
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

  it("selects Custom and shows the hex for a color outside the palette", () => {
    render(<ColorPicker aria-label="c" value="#123456" />);
    expect(screen.getByRole("radio", { name: "Custom color" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
    expect(screen.getByLabelText("Hex color")).toHaveValue("123456");
  });

  it("commits a valid hex typed into the custom field, and not an invalid one", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        aria-label="c"
        defaultValue={RED}
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole("radio", { name: "Custom color" }));
    const field = screen.getByLabelText("Hex color");
    await userEvent.clear(field);
    await userEvent.type(field, "12");
    expect(onValueChange).not.toHaveBeenCalledWith("#12");
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field, "ab9F");
    expect(onValueChange).toHaveBeenLastCalledWith("#12ab9f");
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("can leave out the custom color", () => {
    render(<ColorPicker allowCustom={false} aria-label="c" />);
    expect(screen.queryByRole("radio", { name: "Custom color" })).toBeNull();
  });

  it("takes its own palette", () => {
    render(
      <ColorPicker
        aria-label="c"
        colors={[{ label: "Brand", value: "#0050ff" }]}
        defaultValue="#0050ff"
      />
    );
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Brand" })).toHaveAttribute(
      "aria-checked",
      "true"
    );
  });
});
