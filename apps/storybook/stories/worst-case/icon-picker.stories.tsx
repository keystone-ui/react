import { IconPicker, IconPickerValue } from "@keystoneui/react/icon-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import IconPickerDefault from "../../../docs/demos/icon-picker/default";
import IconPickerInPopover from "../../../docs/demos/icon-picker/in-popover";
import { FIXTURE } from "../emoji-fixture";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
} from "./content-assertions";
import { URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * IconPicker under worst-case data, in a 320px frame and a 280px sidebar.
 *
 * | Value              | Source                                 | Limit      |
 * | ------------------ | -------------------------------------- | ---------- |
 * | stored value       | "name color" or an emoji (`value`)     | none found |
 * | icon cells         | 11 columns of 28px, name in aria-label | 11 columns |
 * | typed query        | echoed in "No icons match"             | none found |
 *
 * Stories: Demo (default; also at 200% text and in a sidebar), InPopover
 * (the docs' popover at a 320px viewport), StaleValue (a stored icon the
 * set no longer has), NoMatch (a long pasted query), Emoji (the emoji tab).
 */
const meta = {
  title: "Testing/Worst case/IconPicker",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The stories show a fixed value; picking changes nothing. */
const ignoreChange = () => undefined;

/**
 * The tabs' indicator slides when a font swap moves the tabs, so boxes are
 * measured once every transition in the picker has finished.
 */
async function transitionsDone(root: HTMLElement) {
  await waitFor(
    () =>
      expect(
        root
          .getAnimations({ subtree: true })
          .filter((animation) => animation.playState === "running")
      ).toHaveLength(0),
    { timeout: 5000 }
  );
}

/**
 * The emoji tab reads the offline fixture: the default downloads emoji data
 * from jsDelivr, so the rows could be measured before or after they exist.
 */
const OFFLINE_EMOJI = { emojiVersion: 15, resolveEmojiData: () => FIXTURE };

async function emojiRows(root: HTMLElement) {
  await waitFor(
    () =>
      expect(
        root.querySelector("[data-slot=emoji-picker-emoji]")
      ).not.toBeNull(),
    { timeout: 5000 }
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  await transitionsDone(root);
  expectNoOverflow(root);
  expectContained(
    root.querySelectorAll<HTMLElement>('[data-slot="icon-picker"]')
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <IconPickerDefault />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoSidebar: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <IconPickerDefault />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <IconPickerDefault />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const InPopover: Story = {
  render: () => (
    <WorstCaseFrame>
      <IconPickerInPopover />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(
        within(root).getByRole("button", { name: "Change icon" }),
        "popover-content"
      );
      await layoutSettled();
      expectNoOverflow(popup);
      expectInViewport(popup);
      expectContained([popup]);
      await closePopup("popover-content");
    });
  },
};

/**
 * A stored icon the set no longer has (renamed, or dropped from a custom
 * set) is not an emoji: the value draws its fallback, not the raw string.
 */
export const StaleValue: Story = {
  render: () => (
    <WorstCaseFrame>
      <p className="flex items-center gap-2 text-sm">
        <IconPickerValue fallback="No icon" value="rocket-launch red" />
        <span>Q3 launch</span>
      </p>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    await expect(root).not.toHaveTextContent("rocket-launch");
    await expect(root).toHaveTextContent("No icon");
  },
};

/** A long pasted query is echoed in the empty state, wrapped. */
export const NoMatch: Story = {
  render: () => (
    <WorstCaseFrame>
      <IconPicker
        className="rounded-lg border"
        onValueChange={ignoreChange}
        value="rocket blue"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await userEvent.type(
      within(root).getByRole("textbox", { name: "Filter icons" }),
      URLS.long
    );
    await expect(root).toHaveTextContent("No icons match");
    await check(root);
  },
};

/**
 * Emoji fonts differ in width: Noto Color Emoji (Linux, Android) draws a
 * glyph about 1.25em wide; Apple's measures 1.1em at 20px. Letter spacing
 * of 0.15em, set on the element that holds the glyph so it scales with the
 * glyph's own size, makes this machine's glyphs at least as wide as Noto's,
 * so the stories hold the wider font whatever the machine has.
 */
function WideEmojiFont() {
  return (
    <style>
      {
        "[data-slot=emoji-picker-emoji], [data-slot=emoji-picker-emoji] > * { letter-spacing: 0.15em; }"
      }
    </style>
  );
}

/** The emoji tab in a sidebar: its grid of eleven columns. */
export const Emoji: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <WideEmojiFont />
      <IconPicker
        className="rounded-lg border"
        emojiPickerProps={OFFLINE_EMOJI}
        onValueChange={ignoreChange}
        value="🚀"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByRole("tab", { name: "Emoji" })
    ).toHaveAttribute("aria-selected", "true");
    await emojiRows(root);
    await check(root);
  },
};

export const EmojiPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <WideEmojiFont />
      <IconPicker
        className="rounded-lg border"
        emojiPickerProps={OFFLINE_EMOJI}
        onValueChange={ignoreChange}
        value="🚀"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await emojiRows(root);
    await check(root);
  },
};

export const EmojiLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <WideEmojiFont />
      <IconPicker
        className="rounded-lg border"
        emojiPickerProps={OFFLINE_EMOJI}
        onValueChange={ignoreChange}
        value="🚀"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await emojiRows(root);
    await check(root);
  },
};
