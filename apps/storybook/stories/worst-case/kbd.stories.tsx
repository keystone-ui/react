import { Kbd, KbdGroup } from "@keystoneui/react/kbd";
import type { Meta, StoryObj } from "@storybook/react-vite";
import KbdCommonShortcuts from "../../../docs/demos/kbd/common-shortcuts";
import KbdGroupDemo from "../../../docs/demos/kbd/group";
import KbdSpecialKeys from "../../../docs/demos/kbd/special-keys";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained } from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Kbd under worst-case data, in a 320px frame.
 *
 * | Value     | Source          | Limit      |
 * | --------- | --------------- | ---------- |
 * | key label | `Kbd` children  | none found |
 * | keys      | `KbdGroup` keys | none found |
 *
 * Stories: Demo (group, common shortcuts, special keys; also at 200%
 * text), WorstCase (German key names in a six-key chord; LTR, RTL, 200%
 * text).
 */
const meta = {
  title: "Testing/Worst case/Kbd",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const KEYS = ["Strg", "Umschalt", "Alt Gr", "Bild ab", "Einfügen", "Rücktaste"];

function Chord() {
  return (
    <p className="text-sm">
      Press{" "}
      <KbdGroup>
        {KEYS.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </KbdGroup>{" "}
      to move the selection to the next page.
    </p>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained([...root.querySelectorAll<HTMLElement>("[data-slot=kbd]")]);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <KbdGroupDemo />
      <KbdCommonShortcuts />
      <KbdSpecialKeys />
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
      <Chord />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Chord />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Chord />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
