import { Button } from "@keystoneui/react/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChevronDown as ChevronDownIcon } from "lucide-react";
import ButtonFullWidth from "../../../docs/demos/button/full-width";
import ButtonSizes from "../../../docs/demos/button/sizes";
import ButtonWithIcons from "../../../docs/demos/button/with-icons";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectReadableEllipses } from "./content-assertions";
import { EMAILS, LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Button under worst-case data, in a 320px frame.
 *
 * | Value | Source            | Limit      |
 * | ----- | ----------------- | ---------- |
 * | label | `Button` children | none found |
 *
 * A Button's bare label is one nowrap line that cannot ellipsize; labels
 * are the app's own short strings. A button that shows data (a picked
 * value, a person) caps itself with `max-w-full` and puts the value in a
 * `min-w-0 truncate` span with a `title`, as the combobox and dropdown-menu
 * demos do. Stories: Demo (sizes, icons, full width; also at 200% text),
 * WorstCase (value triggers with a long email, name and label; LTR, RTL,
 * 200% text).
 */
const meta = {
  title: "Testing/Worst case/Button",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const VALUES = [EMAILS.long, NAMES.withSuffix, LABELS.frenchExpansion];

/** A button that shows a value, in the documented value-trigger pattern. */
function ValueTriggers() {
  return (
    <div className="flex flex-col items-start gap-3">
      {VALUES.map((value) => (
        <Button className="max-w-full" key={value} variant="outline">
          <span className="min-w-0 truncate" title={value}>
            {value}
          </span>
          <ChevronDownIcon />
        </Button>
      ))}
    </div>
  );
}

function buttons(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-slot=button]")];
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(buttons(root));
  expectReadableEllipses(root);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <ButtonSizes />
      <ButtonWithIcons />
      <ButtonFullWidth />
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

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <ValueTriggers />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <ValueTriggers />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <ValueTriggers />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
