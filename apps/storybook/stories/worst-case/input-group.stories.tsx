import { Button } from "@keystoneui/react/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@keystoneui/react/input-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Search as SearchIcon, X as XIcon } from "lucide-react";
import { expect, userEvent, waitFor } from "storybook/test";
import InputGroupPromptForm from "../../../docs/demos/input-group/prompt-form";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained } from "./content-assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { openPopup } from "./popups";

/**
 * InputGroup under worst-case data, in a 320px frame.
 *
 * | Value           | Source                          | Limit      |
 * | --------------- | ------------------------------- | ---------- |
 * | prefix / suffix | `InputGroupText` children       | none found |
 * | typed value     | `InputGroupInput` value         | none found |
 * | button label    | `InputGroupButton` children     | none found |
 *
 * Stories: Demo, WorstCase (a long unit and a long domain, a typed URL),
 * InScroller (a group inside a Modal-like scrolling body), PromptForm (the
 * docs' prompt form, and with five mention chips at 100% and 200% text).
 */
const meta = {
  title: "Testing/Worst case/InputGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const groups = (root: HTMLElement) =>
  root.querySelectorAll('[data-slot="input-group"]');

/** Every input keeps room to type in: a third of its group, at least. */
async function expectRoomToType(root: HTMLElement) {
  const cramped = [...groups(root)].filter((group) => {
    const input = group.querySelector("input") as HTMLElement;
    const share =
      input.getBoundingClientRect().width / group.getBoundingClientRect().width;
    return share < 1 / 3;
  });
  await expect(cramped.map((group) => group.textContent)).toEqual([]);
}

function Fields({
  domain,
  unit,
  url,
}: {
  domain: string;
  unit: string;
  url: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Site" defaultValue={url} />
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Mailbox" defaultValue="billing" />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{domain}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Limit" defaultValue="1284" />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{unit}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search" defaultValue={EMAILS.long} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton aria-label="Clear" size="icon-xs">
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(groups(root));
  await expectRoomToType(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Fields domain="@gmail.com" unit="USD" url="example.com" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** A company's long mail domain and a translated unit as suffixes. */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Fields
        domain={`@${EMAILS.long.split("@")[1]}`}
        unit={LABELS.germanCompound}
        url={URLS.long}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/**
 * A full-width group with a button addon inside a scrolling body, as in a
 * Modal or Drawer on a phone: the body must not scroll sideways.
 */
export const InScroller: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="max-h-40 overflow-y-auto py-4" data-testid="body">
        <Fields domain="@gmail.com" unit="USD" url="example.com" />
        <Button className="mt-3 w-full">Save</Button>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    const body = root.querySelector('[data-testid="body"]') as HTMLElement;
    await expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);
    expectNoOverflow(root);
  },
};

/** The docs' prompt form at 320px. */
export const PromptForm: Story = {
  render: () => (
    <WorstCaseFrame>
      <InputGroupPromptForm />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    expectNoOverflow(worstCaseRoot(canvasElement));
  },
};

/** The demo's longest page titles and a person, mentioned in turn. */
const MENTIONS = [
  "Ideas & Brainstorming",
  "Calendar & Events",
  "Goals & Objectives",
  "Project Dashboard",
  "evilrabbit",
];

/** Mentions every page in MENTIONS through the "@" popover. */
async function mentionAll(root: HTMLElement) {
  for (const title of MENTIONS) {
    // The "@" button comes first in the top addon, before any chip.
    const trigger = root.querySelector<HTMLElement>(
      "[data-slot=input-group-addon][data-align=block-start] button"
    ) as HTMLElement;
    // biome-ignore lint/performance/noAwaitInLoops: each mention reopens the one popover, so the clicks run in order
    const popup = await openPopup(trigger, "popover-content");
    const item = [
      ...popup.querySelectorAll<HTMLElement>("[data-slot=command-item]"),
    ].find((option) => option.textContent?.endsWith(title)) as HTMLElement;
    await userEvent.click(item);
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=popover-content]:not([data-closed])")
      ).toBe(null)
    );
  }
}

/**
 * Every mention chip can be seen and removed: none sits past the edge of
 * the field, where a hidden scrollbar would leave no cue that it is there.
 */
async function checkMentions(root: HTMLElement) {
  await mentionAll(root);
  await layoutSettled();
  expectNoOverflow(root);
  const group = root.querySelector("[data-slot=input-group]") as HTMLElement;
  const box = group.getBoundingClientRect();
  const hidden = MENTIONS.flatMap((title) => {
    const chip = [
      ...group.querySelectorAll<HTMLElement>("[data-slot=button]"),
    ].find((button) => button.textContent?.includes(title));
    if (!chip) {
      return [`${title}: no chip`];
    }
    const rect = chip.getBoundingClientRect();
    return rect.left < box.left - 0.5 || rect.right > box.right + 0.5
      ? [`${title}: ${Math.round(rect.left)}-${Math.round(rect.right)}px`]
      : [];
  });
  await expect(hidden).toEqual([]);
}

/**
 * Noto Color Emoji (Linux, Android) draws a page's emoji about 1.25em wide;
 * Apple's measures 1em at 28px. Letter spacing on the chip's emoji makes
 * this machine's glyph at least that wide.
 */
function WideEmojiFont() {
  return (
    <style>
      {
        "[data-slot=input-group-addon] [data-slot=button] > span:first-child:not([data-slot]) { letter-spacing: 0.25em; }"
      }
    </style>
  );
}

export const PromptFormMentions: Story = {
  render: () => (
    <WorstCaseFrame>
      <WideEmojiFont />
      <InputGroupPromptForm />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMentions(worstCaseRoot(canvasElement));
  },
};

export const PromptFormMentionsLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <WideEmojiFont />
      <InputGroupPromptForm />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMentions(worstCaseRoot(canvasElement));
  },
};
