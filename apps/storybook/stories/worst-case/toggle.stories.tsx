import { Toggle } from "@keystoneui/react/toggle";
import type { Meta, StoryObj } from "@storybook/react-vite";
import ToggleWithCheck from "../../../docs/demos/toggle/with-check";
import ToggleWithCheckbox from "../../../docs/demos/toggle/with-checkbox";
import ToggleWithText from "../../../docs/demos/toggle/with-text";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectReadableEllipses } from "./content-assertions";
import { FILE_NAMES, LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Toggle under worst-case data, in a 320px frame.
 *
 * | Value | Source           | Limit      |
 * | ----- | ---------------- | ---------- |
 * | label | `Toggle` children | none found |
 *
 * Stories: Demo (the check, checkbox and text demos), WorstCase (the
 * with-check row with sources wider than the frame; LTR, RTL, 200% text).
 */
const meta = {
  title: "Testing/Worst case/Toggle",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const SOURCES = [
  "Records",
  "Notes",
  `#${LABELS.longTag}`,
  FILE_NAMES.camera,
  NAMES.longHyphenated,
  "Calendar",
];

/** The docs' with-check row, with long source names. */
function Sources({ indicator }: { indicator: "check" | "checkbox" }) {
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2">
      <legend className="sr-only">Can read</legend>
      {SOURCES.map((source, index) => (
        <Toggle
          defaultPressed={index < 3}
          indicator={indicator}
          key={source}
          size="sm"
          variant="outline"
        >
          {source}
        </Toggle>
      ))}
    </fieldset>
  );
}

/**
 * The check indicator is zero wide at rest on purpose: its column animates
 * open when the toggle is pressed, and its clip hides the check meanwhile.
 */
const CLIPS_ON_PURPOSE = { ignore: '[data-indicator="check"]' };

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root, CLIPS_ON_PURPOSE);
  expectContained([
    ...root.querySelectorAll<HTMLElement>("[data-slot=toggle]"),
  ]);
  expectReadableEllipses(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <ToggleWithCheck />
        <ToggleWithCheckbox />
        <ToggleWithText />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <Sources indicator="check" />
        <Sources indicator="checkbox" />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Sources indicator="check" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Sources indicator="checkbox" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
