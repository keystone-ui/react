import {
  NativeSelect,
  NativeSelectOption,
} from "@keystoneui/react/native-select";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import NativeSelectDefault from "../../../docs/demos/native-select/default";
import NativeSelectGroups from "../../../docs/demos/native-select/groups";
import NativeSelectSizes from "../../../docs/demos/native-select/sizes";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * NativeSelect under worst-case data, in a 320px frame.
 *
 * | Value         | Source                       | Limit      |
 * | ------------- | ---------------------------- | ---------- |
 * | chosen option | drawn by the browser         | none found |
 * | option labels | `NativeSelectOption` children | none found |
 *
 * The browser clips a long chosen option inside the select and shows every
 * option in full in its own list, so the check is that the select stays in
 * its container and keeps room for its chevron. Stories: Demo (default,
 * groups, sizes; also at 200% text), WorstCase (a long email, name and
 * label chosen; LTR, RTL).
 */
const meta = {
  title: "Testing/Worst case/NativeSelect",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const OPTIONS = [EMAILS.long, NAMES.withSuffix, LABELS.frenchExpansion];

function LongOptions() {
  return (
    <div className="flex flex-col gap-3">
      {OPTIONS.map((value) => (
        <NativeSelect aria-label="Owner" defaultValue={value} key={value}>
          {OPTIONS.map((option) => (
            <NativeSelectOption key={option} value={option}>
              {option}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ))}
    </div>
  );
}

/** Each select fits its container, and its chevron sits inside it. */
async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const escaped = [...root.querySelectorAll("select")].flatMap((select) => {
    const box = select.getBoundingClientRect();
    const icon = select.parentElement?.querySelector("svg");
    const iconBox = icon?.getBoundingClientRect();
    return iconBox && (iconBox.left < box.left || iconBox.right > box.right)
      ? [`${select.selectedOptions[0]?.text.slice(0, 30)}: chevron outside`]
      : [];
  });
  await expect(escaped).toEqual([]);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <NativeSelectDefault />
      <NativeSelectGroups />
      <NativeSelectSizes />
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
      <LongOptions />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <LongOptions />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
