import { Button } from "@keystoneui/react/button";
import {
  COLOR_PICKER_COLORS,
  ColorPicker,
} from "@keystoneui/react/color-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta: Meta<typeof ColorPicker> = {
  title: "Components/ColorPicker",
  component: ColorPicker,
};

export default meta;
type Story = StoryObj<typeof ColorPicker>;

const RED = COLOR_PICKER_COLORS.find((c) => c.label === "Red")?.value ?? "";
const NO_FILL = "rgba(0, 0, 0, 0)";
const SWATCH = {
  field: "Saturation and brightness",
  custom: "Custom color",
  green: "Green",
  red: "Red",
  yellow: "Yellow",
};

export const Default: Story = {
  render: () => <ColorPicker aria-label="Label color" defaultValue={RED} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const red = canvas.getByRole("radio", { name: SWATCH.red });
    const green = canvas.getByRole("radio", { name: SWATCH.green });
    // The chosen swatch sits on a soft fill and draws no ring; the others have neither.
    await expect(getComputedStyle(red).backgroundColor).not.toBe(NO_FILL);
    await expect(getComputedStyle(red).boxShadow).toBe("none");
    await expect(getComputedStyle(green).backgroundColor).toBe(NO_FILL);
    await userEvent.click(green);
    await expect(green).toHaveAttribute("aria-checked", "true");
    // Arrow keys move between swatches, as in any radio group.
    await userEvent.keyboard("{ArrowRight}");
    await expect(
      canvas.getByRole("radio", { name: SWATCH.yellow })
    ).toHaveAttribute("aria-checked", "true");
  },
};

export const Custom: Story = {
  render: () => <ColorPicker aria-label="Label color" defaultValue={RED} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: SWATCH.custom }));
    const field = canvas.getByLabelText("Hex color");
    await userEvent.clear(field);
    await userEvent.type(field, "12ab9f");
    await expect(field).toHaveValue("12ab9f");
    await expect(field).not.toHaveAttribute("aria-invalid");
    // The panel grows open: the field ends up with real height.
    const area = canvas.getByRole("slider", { name: SWATCH.field });
    await waitFor(() =>
      expect(area.getBoundingClientRect().height).toBeGreaterThan(100)
    );
    // Dragging across the field changes the color.
    const box = area.getBoundingClientRect();
    await userEvent.pointer([
      {
        keys: "[MouseLeft>]",
        target: area,
        coords: { x: box.left + 4, y: box.top + 4 },
      },
      { coords: { x: box.right - 4, y: box.top + 4 } },
      { keys: "[/MouseLeft]" },
    ]);
    await expect(field).not.toHaveValue("12ab9f");
  },
};

export const InPopover: Story = {
  render() {
    const [color, setColor] = useState("#f87171");
    return (
      <div className="flex items-center gap-2">
        <Popover>
          <PopoverTrigger
            render={
              <Button
                aria-label="Change color"
                size="icon-sm"
                variant="ghost"
              />
            }
          >
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: color }}
            />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-fit p-2">
            <ColorPicker
              aria-label="Label color"
              onValueChange={setColor}
              value={color}
            />
          </PopoverContent>
        </Popover>
        <span className="font-medium text-sm">Bug</span>
      </div>
    );
  },
};

export const CustomPalette: Story = {
  render: () => (
    <ColorPicker
      allowCustom={false}
      aria-label="Brand color"
      colors={[
        { label: "Ink", value: "#18181b" },
        { label: "Ocean", value: "#0050ff" },
        { label: "Moss", value: "#4d7c0f" },
        { label: "Clay", value: "#c2410c" },
      ]}
      defaultValue="#0050ff"
    />
  ),
};

export const Disabled: Story = {
  render: () => (
    <ColorPicker aria-label="Label color" defaultValue={RED} disabled />
  ),
};

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

const DONE = /^done$/i;

/** Vitest's browser commands; absent when Storybook itself runs the play. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

/**
 * Under reduced motion the panel has no transition, so no `transitionend`
 * comes: Done must bring the swatches back at once, not after a fallback
 * timer.
 */
export const ReducedMotionDoneIsImmediate: Story = {
  tags: ["!dev", "!autodocs"],
  render: () => <ColorPicker aria-label="Label color" defaultValue={RED} />,
  play: async ({ canvasElement }) => {
    const commands = realCommands();
    if (!commands) {
      return;
    }
    const canvas = within(canvasElement);
    await commands.emulateReducedMotion(true);
    try {
      await userEvent.click(
        canvas.getByRole("button", { name: SWATCH.custom })
      );
      await waitFor(() =>
        expect(canvas.getByLabelText("Hex color")).toBeInTheDocument()
      );
      const pressed = performance.now();
      canvas.getByRole("button", { name: DONE }).click();
      await waitFor(
        () => expect(canvas.queryByLabelText("Hex color")).toBeNull(),
        { interval: 10 }
      );
      const elapsed = performance.now() - pressed;
      await expect(
        canvas.getByRole("radio", { name: SWATCH.red })
      ).toBeVisible();
      // The old fallback waited 400ms; a frame or two is all it takes now.
      await expect(elapsed).toBeLessThan(250);
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
};
