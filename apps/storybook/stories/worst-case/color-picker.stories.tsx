import {
  COLOR_PICKER_COLORS,
  ColorPicker,
  type ColorPickerColor,
} from "@keystoneui/react/color-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import ColorPickerCustomPalette from "../../../docs/demos/color-picker/custom-palette";
import ColorPickerDefault from "../../../docs/demos/color-picker/default";
import ColorPickerInPopover from "../../../docs/demos/color-picker/in-popover";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
} from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * ColorPicker under worst-case data, in a 320px frame and a 280px sidebar.
 *
 * | Value          | Source                                  | Limit      |
 * | -------------- | --------------------------------------- | ---------- |
 * | swatches       | `colors` (9 by default), one 28px each  | none found |
 * | swatch label   | `title` and `aria-label`                | none found |
 * | hex            | the custom panel's input                | 7 chars    |
 *
 * Stories: Demo (default and custom palette; also at 200% text and in a
 * sidebar), InPopover (the docs' popover at a 320px viewport, also at 200%
 * text), WorstCase (twelve colors; LTR, RTL, 200% text, sidebar), Custom
 * (the custom panel open, also at 200% text).
 */
const meta = {
  title: "Testing/Worst case/ColorPicker",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A twelve-color palette: the default nine and three more. */
const TWELVE: readonly ColorPickerColor[] = [
  ...COLOR_PICKER_COLORS,
  { label: "Teal", value: "#2dd4bf" },
  { label: "Violet", value: "#a78bfa" },
  { label: "Brown", value: "#a16207" },
];

/**
 * The custom panel's thumbs overhang their tracks on purpose: the hue thumb
 * is wider than its track, and the field thumb is centred on the color, so
 * it sits half outside at the field's edge.
 */
const THUMBS_OVERHANG = {
  ignore:
    '[data-slot="color-picker-hue"] > span, [data-slot="color-picker-field"] > span',
};

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root, THUMBS_OVERHANG);
  expectContained(
    root.querySelectorAll<HTMLElement>('[data-slot="color-picker"]')
  );
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <ColorPickerDefault />
      <ColorPickerCustomPalette />
    </div>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoSidebar: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** The docs' color dot opens the picker in a popover. */
async function checkInPopover(root: HTMLElement) {
  await check(root);
  await atViewport(320, 640, async () => {
    const popup = await openPopup(
      within(root).getByRole("button", { name: "Change color" }),
      "popover-content"
    );
    await layoutSettled();
    expectNoOverflow(popup);
    expectInViewport(popup);
    expectContained([popup]);
    await closePopup("popover-content");
  });
}

export const InPopover: Story = {
  render: () => (
    <WorstCaseFrame>
      <ColorPickerInPopover />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkInPopover(worstCaseRoot(canvasElement));
  },
};

export const InPopoverLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <ColorPickerInPopover />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkInPopover(worstCaseRoot(canvasElement));
  },
};

function Twelve() {
  return (
    <ColorPicker
      aria-label="Label color"
      colors={TWELVE}
      defaultValue="#a16207"
    />
  );
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseSidebar: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** The custom panel replaces the swatch row and keeps the picker's width. */
async function checkCustom(root: HTMLElement) {
  await userEvent.click(
    within(root).getByRole("button", { name: "Custom color" })
  );
  await check(root);
}

export const Custom: Story = {
  render: () => (
    <WorstCaseFrame>
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCustom(worstCaseRoot(canvasElement));
  },
};

export const CustomLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Twelve />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCustom(worstCaseRoot(canvasElement));
  },
};
