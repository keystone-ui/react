import { Label } from "@keystoneui/react/label";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import RadioGroupDefault from "../../../docs/demos/radio-group/default";
import RadioGroupHorizontal from "../../../docs/demos/radio-group/horizontal";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * RadioGroup under worst-case data, in a 320px frame.
 *
 * | Value        | Source                          | Limit      |
 * | ------------ | ------------------------------- | ---------- |
 * | option label | `Label` beside each item (docs) | none found |
 *
 * The group renders no text itself; the docs' rows pair each item with a
 * Label. Stories: Demo (both docs demos at 320px), DemoNarrow (in a 280px
 * column), WorstCase (LTR, RTL, 200% text).
 */
const meta = {
  title: "Testing/Worst case/RadioGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each radio's top sits level with its label's first line. */
async function expectRadiosOnFirstLine(root: HTMLElement) {
  const adrift: string[] = [];
  for (const radio of root.querySelectorAll('[role="radio"]')) {
    const label = root.querySelector(`label[for="${radio.id}"]`);
    if (!label) {
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(label);
    const firstLine = range.getClientRects()[0];
    const box = radio.getBoundingClientRect();
    const centre = box.top + box.height / 2;
    if (centre < firstLine.top || centre > firstLine.bottom) {
      adrift.push(`${label.textContent?.slice(0, 30)}`);
    }
  }
  await expect(adrift).toEqual([]);
}

const OPTIONS = [
  { value: "a", label: LABELS.frenchExpansion },
  { value: "b", label: NAMES.stackedDiacritics },
  { value: "c", label: LABELS.germanCompound },
  { value: "d", label: "1 seat" },
];

/** The docs' rows: a radio and its label in a flex row. */
function Rows({ horizontal = false }: { horizontal?: boolean }) {
  const prefix = horizontal ? "wch" : "wcv";
  return (
    <RadioGroup
      className={horizontal ? "flex flex-wrap gap-x-6 gap-y-3" : undefined}
      defaultValue="a"
    >
      {OPTIONS.map((option) => (
        <div className="flex items-start gap-3" key={option.value}>
          <RadioGroupItem
            id={`${prefix}-${option.value}`}
            value={option.value}
          />
          <Label
            className="wrap-anywhere"
            htmlFor={`${prefix}-${option.value}`}
          >
            {option.label}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await expectRadiosOnFirstLine(root);
}

/** Both docs demos, unchanged, in a 320px frame. */
export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <RadioGroupDefault />
        <RadioGroupHorizontal />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** Both demos in a 280px column, near the 288px a 320px phone leaves. */
export const DemoNarrow: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <div className="flex flex-col gap-6">
        <RadioGroupDefault />
        <RadioGroupHorizontal />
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
        <Rows />
        <Rows horizontal />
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
      <Rows />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <Rows />
        <Rows horizontal />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
