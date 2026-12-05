import {
  type EmojiData,
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerSearch,
} from "@keystoneui/react/emoji-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { FIXTURE } from "../emoji-fixture";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectReadableEllipses } from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * EmojiPicker under worst-case data, in a 320px frame and a 280px sidebar.
 *
 * | Value          | Source                                 | Limit      |
 * | -------------- | -------------------------------------- | ---------- |
 * | emoji name     | the footer, for the highlighted emoji  | none found |
 * | category label | frimousse's data                       | none found |
 * | typed query    | the search field                       | none found |
 *
 * Stories: WorstCase (the longest emoji name highlighted; LTR, RTL, 200%
 * text, sidebar). The docs' demos download emoji data from jsDelivr, so
 * these stories use the offline fixture plus the longest name.
 */
const meta = {
  title: "Testing/Worst case/EmojiPicker",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The longest English emoji name, 42 characters. */
const LONGEST = "woman in motorized wheelchair facing right";

const DATA: EmojiData = {
  ...FIXTURE,
  emojis: [
    ...FIXTURE.emojis,
    {
      category: 0,
      emoji: "👩‍🦼‍➡️",
      label: LONGEST,
      tags: ["accessibility"],
      version: 1,
    },
  ],
};

function Picker() {
  return (
    <EmojiPicker
      className="h-80 rounded-lg border"
      emojiVersion={15}
      resolveEmojiData={() => DATA}
    >
      <EmojiPickerSearch />
      <EmojiPickerContent />
      <EmojiPickerFooter />
    </EmojiPicker>
  );
}

async function check(root: HTMLElement) {
  const canvas = within(root);
  const footer = root.querySelector<HTMLElement>(
    "[data-slot=emoji-picker-footer]"
  );
  await expect(footer).not.toBeNull();
  const restHeight = (footer as HTMLElement).getBoundingClientRect().height;
  await userEvent.hover(await canvas.findByLabelText(LONGEST));
  await waitFor(() => expect(footer).toHaveTextContent(LONGEST));
  await layoutSettled();
  expectNoOverflow(root);
  // The footer is the only place the name shows: it must be readable whole.
  expectReadableEllipses(footer as HTMLElement);
  // And the bar keeps its height, so the grid above never moves.
  await expect((footer as HTMLElement).getBoundingClientRect().height).toBe(
    restHeight
  );
  // A narrow row narrows the cells; they stay a finger's target, WCAG
  // 2.5.8's 24px, in every frame here.
  const cells = [
    ...root.querySelectorAll<HTMLElement>("[data-slot=emoji-picker-emoji]"),
  ].map((cell) => cell.getBoundingClientRect());
  await expect(cells.length).toBeGreaterThan(0);
  await expect(
    Math.min(...cells.map((cell) => Math.min(cell.width, cell.height)))
  ).toBeGreaterThanOrEqual(24);
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Picker />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Picker />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseSidebar: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <Picker />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
