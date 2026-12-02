import { render } from "@testing-library/react";
import { Rocket } from "lucide-react";
import { describe, expect, it } from "vitest";

import {
  IconPicker,
  IconPickerValue,
  parseIconPickerValue,
} from "./icon-picker";

describe("parseIconPickerValue", () => {
  it("reads an inherited property name as an emoji, not an icon", () => {
    // `"constructor" in icons` is true through the prototype chain; drawing
    // Object as a component crashed any page that stored such a value.
    for (const name of ["constructor", "toString", "__proto__"]) {
      expect(parseIconPickerValue(`${name} blue`)).toEqual({
        emoji: `${name} blue`,
        type: "emoji",
      });
    }
    expect(() =>
      render(<IconPickerValue value="constructor blue" />)
    ).not.toThrow();
  });

  it("reads an icon and its colour", () => {
    expect(parseIconPickerValue("rocket blue")).toEqual({
      color: "blue",
      name: "rocket",
      type: "icon",
    });
  });

  it("falls back to the default colour for a missing or unknown one", () => {
    expect(parseIconPickerValue("rocket")).toMatchObject({ color: "default" });
    expect(parseIconPickerValue("rocket teal")).toMatchObject({
      color: "default",
    });
  });

  it("reads anything that is not a known icon as an emoji", () => {
    expect(parseIconPickerValue("🚀")).toEqual({ emoji: "🚀", type: "emoji" });
    // A family emoji joins with zero-width joiners and has no spaces.
    expect(parseIconPickerValue("👩‍👩‍👧")).toMatchObject({ type: "emoji" });
  });

  it("reads nothing as no icon", () => {
    expect(parseIconPickerValue(null)).toBeNull();
    expect(parseIconPickerValue("")).toBeNull();
    expect(parseIconPickerValue("   ")).toBeNull();
  });

  it("reads names against the icon set it is given", () => {
    expect(parseIconPickerValue("ship red", { ship: Rocket })).toMatchObject({
      name: "ship",
      type: "icon",
    });
    expect(parseIconPickerValue("rocket red", { ship: Rocket })).toMatchObject({
      type: "emoji",
    });
  });
});

describe("IconPickerValue", () => {
  it("draws an icon in its colour, hidden from assistive tech", () => {
    const { container } = render(<IconPickerValue value="rocket red" />);
    const value = container.querySelector("[data-slot=icon-picker-value]");
    expect(value).toHaveClass("text-destructive");
    expect(value).toHaveAttribute("aria-hidden", "true");
    expect(value?.querySelector("svg")).not.toBeNull();
  });

  it("draws an emoji as text", () => {
    const { container } = render(<IconPickerValue value="🎯" />);
    expect(
      container.querySelector("[data-slot=icon-picker-value]")
    ).toHaveTextContent("🎯");
  });

  it("shows the fallback when there is no icon", () => {
    const { getByText } = render(
      <IconPickerValue fallback="No icon" value={null} />
    );
    expect(getByText("No icon")).toBeInTheDocument();
  });
});

const ignore = () => undefined;

describe("IconPicker surface", () => {
  it("takes its container's corners, so it cannot square off a popover", () => {
    const { container } = render(
      <IconPicker onValueChange={ignore} value={null} />
    );
    const root = container.querySelector("[data-slot=icon-picker]");
    expect(root?.className).toContain("rounded-[inherit]");
    expect(root?.className).toContain("overflow-hidden");
  });
});
