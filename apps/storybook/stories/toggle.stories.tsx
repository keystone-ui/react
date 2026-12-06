import { Toggle } from "@keystoneui/react/toggle";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Bold as BoldIcon,
  Bookmark as BookmarkIcon,
  Italic as ItalicIcon,
  Star as StarIcon,
  Underline as UnderlineIcon,
} from "lucide-react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/Toggle",
  component: Toggle,
  parameters: {
    docs: {
      description: {
        component: `
A two-state button that can be either on or off.

\`\`\`tsx
import { Toggle } from "@keystoneui/react/toggle";

// Default toggle
<Toggle aria-label="Toggle bold">
  <BoldIcon />
</Toggle>

// Outline variant
<Toggle variant="outline" aria-label="Toggle italic">
  <ItalicIcon />
  Italic
</Toggle>

// Secondary variant — filled even when unpressed
<Toggle variant="secondary" aria-label="Toggle italic">
  <ItalicIcon />
  Italic
</Toggle>

// Small size
<Toggle size="sm" aria-label="Toggle bold">
  <BoldIcon />
  Bold
</Toggle>
\`\`\`

## Features

- Three variants: \`default\`, \`outline\`, and \`secondary\` (filled when unpressed)
- Three sizes: \`sm\`, \`default\`, \`lg\`
- Pressed/unpressed state via \`aria-pressed\`
- Keyboard accessible via Base UI Toggle primitive
- Icon support with automatic sizing
`,
      },
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary"],
      description: "The visual style of the toggle",
    },
    size: {
      control: "select",
      options: ["sm", "default", "lg"],
      description: "The size of the toggle",
    },
    defaultPressed: {
      control: "boolean",
      description: "Initial pressed state (uncontrolled)",
    },
    disabled: {
      control: "boolean",
      description: "Whether the toggle is disabled",
    },
  },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

// ---------------------------------------------------------------------------
// Default
// ---------------------------------------------------------------------------

export const Default: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle bold">
        <BoldIcon />
      </Toggle>
      <Toggle aria-label="Toggle italic">
        <ItalicIcon />
        Italic
      </Toggle>
      <Toggle aria-label="Toggle underline" defaultPressed>
        <UnderlineIcon />
        Underline
      </Toggle>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const boldToggle = canvas.getByRole("button", { name: /toggle bold/i });

    // Click to toggle pressed
    await userEvent.click(boldToggle);
    await expect(boldToggle).toHaveAttribute("aria-pressed", "true");

    // Click again to toggle unpressed
    await userEvent.click(boldToggle);
    await expect(boldToggle).toHaveAttribute("aria-pressed", "false");
  },
};

// ---------------------------------------------------------------------------
// Outline
// ---------------------------------------------------------------------------

export const Outline: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle italic" variant="outline">
        <ItalicIcon />
        Italic
      </Toggle>
      <Toggle aria-label="Toggle bold" variant="outline">
        <BoldIcon />
        Bold
      </Toggle>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Secondary
// ---------------------------------------------------------------------------

export const Secondary: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle italic" variant="secondary">
        <ItalicIcon />
        Italic
      </Toggle>
      <Toggle aria-label="Toggle bold" defaultPressed variant="secondary">
        <BoldIcon />
        Bold
      </Toggle>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// With Text
// ---------------------------------------------------------------------------

export const WithText: Story = {
  name: "With Text",
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle italic">
        <ItalicIcon />
        Italic
      </Toggle>
      <Toggle aria-label="Toggle bold">
        <BoldIcon />
        Bold
      </Toggle>
      <Toggle aria-label="Toggle bookmark">
        <BookmarkIcon />
        Bookmark
      </Toggle>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Sizes
// ---------------------------------------------------------------------------

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle small" size="sm" variant="outline">
        <StarIcon />
        Small
      </Toggle>
      <Toggle aria-label="Toggle default" size="default" variant="outline">
        <StarIcon />
        Default
      </Toggle>
      <Toggle aria-label="Toggle large" size="lg" variant="outline">
        <StarIcon />
        Large
      </Toggle>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Disabled
// ---------------------------------------------------------------------------

export const Disabled: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle disabled" disabled>
        <BoldIcon />
        Disabled
      </Toggle>
      <Toggle aria-label="Toggle disabled outline" disabled variant="outline">
        <ItalicIcon />
        Disabled
      </Toggle>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Pressed State
// ---------------------------------------------------------------------------

export const PressedState: Story = {
  name: "Pressed State",
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle aria-label="Toggle bookmark" defaultPressed>
        <BookmarkIcon className="group-data-pressed/toggle:fill-current" />
        Bookmark
      </Toggle>
      <Toggle aria-label="Toggle star" defaultPressed variant="outline">
        <StarIcon className="group-data-pressed/toggle:fill-current" />
        Starred
      </Toggle>
    </div>
  ),
};

/**
 * `indicator="check"`: at rest a toggle is its plain width; pressed, a check
 * slides in and the toggle widens by the check and the gap.
 */
// A constant, so the stories/demos lint does not read it as a story name.
const RECORDS = "Records";

export const WithCheck: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle data-testid="plain" size="sm" variant="outline">
        Records
      </Toggle>
      <Toggle data-testid="check" indicator="check" size="sm" variant="outline">
        Records
      </Toggle>
      <Toggle defaultPressed indicator="check" size="sm" variant="outline">
        Notes
      </Toggle>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const plain = canvas.getByTestId("plain");
    const check = canvas.getByTestId("check");
    // At rest the indicator takes no room at all.
    await expect(check.getBoundingClientRect().width).toBeCloseTo(
      plain.getBoundingClientRect().width,
      0
    );
    await userEvent.click(check);
    await expect(check).toHaveAttribute("aria-pressed", "true");
    // Pressed: 14px of check plus a 6px gap, once the column has opened.
    await waitFor(() =>
      expect(
        check.getBoundingClientRect().width -
          plain.getBoundingClientRect().width
      ).toBeCloseTo(20, 0)
    );
    // The check draws itself in: its dash offset runs from 1 to 0.
    const path = check.querySelector(
      '[data-slot="toggle-indicator"] path'
    ) as SVGPathElement;
    await waitFor(() =>
      expect(getComputedStyle(path).strokeDashoffset).toBe("0px")
    );
    await expect(
      canvas.getByRole("button", { name: RECORDS, pressed: true })
    ).toBe(check);
  },
};

/** `indicator="checkbox"`: the box is always there, so pressing moves nothing. */
export const WithCheckbox: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Toggle
        data-testid="box"
        indicator="checkbox"
        size="sm"
        variant="outline"
      >
        Files
      </Toggle>
      <Toggle defaultPressed indicator="checkbox" size="sm" variant="outline">
        Notes
      </Toggle>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId("box");
    const before = box.getBoundingClientRect().width;
    await userEvent.click(box);
    await expect(box).toHaveAttribute("aria-pressed", "true");
    const path = box.querySelector(
      '[data-slot="toggle-indicator"] path'
    ) as SVGPathElement;
    await waitFor(() =>
      expect(getComputedStyle(path).strokeDashoffset).toBe("0px")
    );
    // The check draws as Checkbox's does: the same picture at the same speed.
    await expect({
      delay: getComputedStyle(path).transitionDelay,
      duration: getComputedStyle(path).transitionDuration,
    }).toEqual({ delay: "0.075s", duration: "0.18s" });
    await expect(box.getBoundingClientRect().width).toBe(before);
    const fill = box.querySelector(
      '[data-slot="toggle-indicator"]'
    ) as HTMLElement;
    await expect(getComputedStyle(fill).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    );
  },
};
