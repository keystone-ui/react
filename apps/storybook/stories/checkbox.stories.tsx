import { Card, CardContent } from "@keystoneui/react/card";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@keystoneui/react/field";
import { Label } from "@keystoneui/react/label";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { layoutSettled } from "./worst-case/assertions";
import {
  animationsFinished,
  expectWholePillTitles,
} from "./worst-case/geometry";

const meta = {
  title: "Components/Checkbox",
  component: Checkbox,
  parameters: {
    docs: {
      description: {
        component: `
# Checkbox

A checkbox component built on Base UI's Checkbox primitive for accessible, customizable toggle inputs.

## Features

- Built on Base UI's Checkbox primitive for robust accessibility
- Supports controlled and uncontrolled modes
- Works seamlessly with Field components for form layouts
- Includes focus, hover, disabled, and invalid states

## Usage

Pair the checkbox with \`Field\` and \`FieldLabel\` for proper layout and labeling.

\`\`\`tsx
import { Checkbox } from "@keystoneui/react/checkbox";
import { Field, FieldLabel } from "@keystoneui/react/field";

<Field orientation="horizontal">
  <Checkbox id="terms" name="terms" />
  <FieldLabel htmlFor="terms">Accept terms and conditions</FieldLabel>
</Field>
\`\`\`

## Controlled State

Use \`checked\` and \`onCheckedChange\` to control the checkbox state:

\`\`\`tsx
const [checked, setChecked] = React.useState(false)

<Checkbox checked={checked} onCheckedChange={setChecked} />
\`\`\`
`,
      },
    },
  },
  argTypes: {
    checked: {
      control: "boolean",
      description: "Whether the checkbox is checked (controlled)",
    },
    defaultChecked: {
      control: "boolean",
      description: "Initial checked state (uncontrolled)",
    },
    disabled: {
      control: "boolean",
      description: "Whether the checkbox is disabled",
    },
    required: {
      control: "boolean",
      description: "Whether the checkbox is required",
    },
    name: {
      control: "text",
      description: "The name attribute for form submission",
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof Checkbox>;

// Basic Example
export const Basic: Story = {
  name: "Basic",
  render: () => (
    <FieldGroup className="mx-auto w-56">
      <Field orientation="horizontal">
        <Checkbox id="terms-checkbox-basic" name="terms-checkbox-basic" />
        <FieldLabel htmlFor="terms-checkbox-basic">
          Accept terms and conditions
        </FieldLabel>
      </Field>
    </FieldGroup>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole("checkbox");

    // Click to check
    await userEvent.click(checkbox);
    await expect(checkbox).toHaveAttribute("aria-checked", "true");

    // Click to uncheck
    await userEvent.click(checkbox);
    await expect(checkbox).toHaveAttribute("aria-checked", "false");
  },
  parameters: {
    docs: {
      description: {
        story:
          "Pair the checkbox with `Field` and `FieldLabel` for proper layout and labeling.",
      },
    },
  },
};

// Description Example
export const Description: Story = {
  name: "Description",
  render: () => (
    <FieldGroup className="mx-auto w-72">
      <Field orientation="horizontal">
        <Checkbox
          defaultChecked
          id="terms-checkbox-desc"
          name="terms-checkbox-desc"
        />
        <FieldContent>
          <FieldLabel htmlFor="terms-checkbox-desc">
            Accept terms and conditions
          </FieldLabel>
          <FieldDescription>
            By clicking this checkbox, you agree to the terms and conditions.
          </FieldDescription>
        </FieldContent>
      </Field>
    </FieldGroup>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Use `FieldContent` and `FieldDescription` for helper text alongside the checkbox.",
      },
    },
  },
};

// Disabled Example
export const Disabled: Story = {
  name: "Disabled",
  render: () => (
    <FieldGroup className="mx-auto w-56">
      <Field data-disabled orientation="horizontal">
        <Checkbox
          disabled
          id="toggle-checkbox-disabled"
          name="toggle-checkbox-disabled"
        />
        <FieldLabel htmlFor="toggle-checkbox-disabled">
          Enable notifications
        </FieldLabel>
      </Field>
    </FieldGroup>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Use the `disabled` prop to prevent interaction and add the `data-disabled` attribute to the `<Field>` component for disabled styles.",
      },
    },
  },
};

/** Opacity the user sees: the element's own times every ancestor's. */
const effectiveOpacity = (el: Element | null) => {
  let opacity = 1;
  for (let node = el; node; node = node.parentElement) {
    opacity *= Number(getComputedStyle(node).opacity);
  }
  return opacity;
};

/**
 * Base UI renders the checkbox as a `<span>`, so `:disabled` never matches it;
 * the dimming has to come from `data-disabled`. A bare checkbox dims on its
 * own, and inside a disabled `Field` the control and its `FieldLabel` stay at
 * 0.5 (nothing dims twice). A sibling `Label` is deliberately not asserted:
 * Label has no safe way to know its control is disabled.
 */
export const DisabledDimming: Story = {
  name: "Disabled dimming",
  render: () => (
    <div className="mx-auto flex w-56 flex-col gap-6">
      <div className="flex items-center gap-2">
        <Checkbox data-testid="bare" disabled id="bare-disabled" />
        <Label htmlFor="bare-disabled">Outside a Field</Label>
      </div>
      <Field data-disabled orientation="horizontal">
        <Checkbox data-testid="in-field" disabled id="field-disabled" />
        <FieldLabel data-testid="in-field-label" htmlFor="field-disabled">
          Inside a disabled Field
        </FieldLabel>
      </Field>
      <div className="flex items-center gap-2">
        <Checkbox data-testid="enabled" id="enabled" />
        <Label data-testid="enabled-label" htmlFor="enabled">
          Enabled
        </Label>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bare = canvas.getByTestId("bare");

    await expect(bare).toHaveAttribute("data-disabled");
    await expect(effectiveOpacity(bare)).toBe(0.5);
    await expect(getComputedStyle(bare).cursor).toBe("not-allowed");

    const inField = canvas.getByTestId("in-field");
    await expect(effectiveOpacity(inField)).toBe(0.5);
    await expect(getComputedStyle(inField).cursor).toBe("not-allowed");
    await expect(effectiveOpacity(canvas.getByTestId("in-field-label"))).toBe(
      0.5
    );

    const enabled = canvas.getByTestId("enabled");
    await expect(effectiveOpacity(enabled)).toBe(1);
    await expect(getComputedStyle(enabled).cursor).not.toBe("not-allowed");
    await expect(effectiveOpacity(canvas.getByTestId("enabled-label"))).toBe(1);
  },
};

// Group Example
export const Group: Story = {
  name: "Group",
  render: () => (
    <FieldSet>
      <FieldLegend variant="label">
        Show these items on the desktop:
      </FieldLegend>
      <FieldDescription>
        Select the items you want to show on the desktop.
      </FieldDescription>
      <FieldGroup className="gap-3">
        <Field orientation="horizontal">
          <Checkbox
            defaultChecked
            id="finder-pref-9k2-hard-disks-ljj-checkbox"
            name="finder-pref-9k2-hard-disks-ljj-checkbox"
          />
          <FieldLabel
            className="font-normal"
            htmlFor="finder-pref-9k2-hard-disks-ljj-checkbox"
          >
            Hard disks
          </FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            defaultChecked
            id="finder-pref-9k2-external-disks-1yg-checkbox"
            name="finder-pref-9k2-external-disks-1yg-checkbox"
          />
          <FieldLabel
            className="font-normal"
            htmlFor="finder-pref-9k2-external-disks-1yg-checkbox"
          >
            External disks
          </FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            id="finder-pref-9k2-cds-dvds-fzt-checkbox"
            name="finder-pref-9k2-cds-dvds-fzt-checkbox"
          />
          <FieldLabel
            className="font-normal"
            htmlFor="finder-pref-9k2-cds-dvds-fzt-checkbox"
          >
            CDs, DVDs, and iPods
          </FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Checkbox
            id="finder-pref-9k2-connected-servers-6l2-checkbox"
            name="finder-pref-9k2-connected-servers-6l2-checkbox"
          />
          <FieldLabel
            className="font-normal"
            htmlFor="finder-pref-9k2-connected-servers-6l2-checkbox"
          >
            Connected servers
          </FieldLabel>
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
  parameters: {
    docs: {
      description: {
        story: "Use multiple fields to create a checkbox list.",
      },
    },
  },
};

// Invalid Example
export const Invalid: Story = {
  name: "Invalid",
  render: () => (
    <FieldGroup className="mx-auto w-56">
      <Field data-invalid="true" orientation="horizontal">
        <Checkbox
          aria-invalid="true"
          id="terms-checkbox-invalid"
          name="terms-checkbox-invalid"
        />
        <FieldLabel htmlFor="terms-checkbox-invalid">
          Accept terms and conditions
        </FieldLabel>
      </Field>
    </FieldGroup>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'To show invalid styles, set `aria-invalid="true"` on the `<Checkbox>` for the red border and `data-invalid="true"` on the `<Field>` wrapper to turn the label text red. Both attributes work together to provide clear visual feedback for validation errors.',
      },
    },
  },
};

// Checked State (Controlled) Example
export const CheckedState: Story = {
  name: "Checked State",
  render() {
    const [checked, setChecked] = React.useState(false);

    return (
      <FieldGroup className="mx-auto w-64">
        <Field orientation="horizontal">
          <Checkbox
            checked={checked}
            id="controlled-checkbox"
            name="controlled-checkbox"
            onCheckedChange={setChecked}
          />
          <FieldLabel htmlFor="controlled-checkbox">
            {checked ? "Checked" : "Unchecked"}
          </FieldLabel>
        </Field>
        <p className="text-muted-foreground text-sm">
          Current state: <code>{String(checked)}</code>
        </p>
      </FieldGroup>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          "Use `defaultChecked` for uncontrolled checkboxes, or `checked` and `onCheckedChange` to control the state.",
      },
    },
  },
};

// Pill Checkbox Group Example
const pillOptions = [
  { label: "Social Media", value: "social-media" },
  { label: "Search Engine", value: "search-engine" },
  { label: "Referral", value: "referral" },
  { label: "Other", value: "other" },
];

export const PillCheckboxGroup: Story = {
  name: "Pill Checkbox Group",
  render: () => (
    <Card className="py-4 shadow-none">
      <CardContent className="px-4">
        <form>
          <FieldGroup>
            <FieldSet className="gap-4">
              <FieldLegend>How did you hear about us?</FieldLegend>
              <FieldDescription className="line-clamp-1">
                Select the option that best describes how you heard about us.
              </FieldDescription>
              <FieldGroup className="flex flex-row flex-wrap gap-2 rounded-full">
                {pillOptions.map((option) => (
                  <FieldLabel
                    className="w-fit!"
                    htmlFor={`pill-${option.value}`}
                    key={option.value}
                  >
                    <Field
                      className="gap-1.5 overflow-hidden px-3! py-1.5! transition-[padding] duration-(--duration-fast) ease-(--ease-ks-out) group-has-data-checked/field-label:px-2!"
                      orientation="horizontal"
                    >
                      <Checkbox
                        className="-ms-5.5 -translate-x-2 rounded-full transition-[margin,translate] duration-(--duration-fast) ease-(--ease-ks-out) data-checked:ms-0 data-checked:translate-x-0 rtl:translate-x-2"
                        defaultChecked={option.value === "social-media"}
                        id={`pill-${option.value}`}
                        value={option.value}
                      />
                      <FieldTitle>{option.label}</FieldTitle>
                    </Field>
                  </FieldLabel>
                ))}
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Pill-style checkboxes with animated check indicator. The checkbox slides in from the start edge using CSS transitions on `margin-inline-start` and `translate` when checked. Unchecked, its negative margin equals its width plus the gap, so it takes no room and each title keeps its own width.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await layoutSettled();
    expectWholePillTitles(canvasElement);

    // Checking a pill slides its box in; the titles stay whole at rest.
    const referral = canvas
      .getByText("Referral")
      .closest('[data-slot="field-label"]');
    await userEvent.click(canvas.getByText("Referral"));
    await expect(referral?.querySelector('[role="checkbox"]')).toHaveAttribute(
      "data-checked"
    );
    await animationsFinished(canvasElement);
    expectWholePillTitles(canvasElement);
  },
};

// A constant, so the stories/demos lint does not read it as a story name.
const DRAWN_LABEL = "Email me";

/**
 * The check is drawn as a stroke: its dash offset runs from 1 (hidden) to 0
 * (drawn) when the box is checked, and back when it is unchecked.
 */
export const DrawnCheck: Story = {
  render: () => (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox aria-label={DRAWN_LABEL} />
      {DRAWN_LABEL}
    </label>
  ),
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole("checkbox", {
      name: DRAWN_LABEL,
    });
    const path = () =>
      canvasElement.querySelector(
        '[data-slot="checkbox-indicator"] path'
      ) as SVGPathElement;
    await expect(getComputedStyle(path()).strokeDashoffset).toBe("1px");
    await userEvent.click(box);
    await waitFor(() =>
      expect(getComputedStyle(path()).strokeDashoffset).toBe("0px")
    );
    await userEvent.click(box);
    await waitFor(() =>
      expect(getComputedStyle(path()).strokeDashoffset).toBe("1px")
    );
  },
};
