import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@keystoneui/react/command";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  File as FileIcon,
  Settings as SettingsIcon,
  User as UserIcon,
} from "lucide-react";
import { expect, userEvent, within } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
} from "./content-assertions";
import {
  COUNTS,
  EMAILS,
  FILE_NAMES,
  LABELS,
  manyItems,
  NAMES,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { popupBySlot } from "./popups";

/**
 * Command under worst-case data, inline in a 320px frame and as a
 * CommandDialog in a 320px viewport.
 *
 * | Value          | Source                                        | Limit      |
 * | -------------- | --------------------------------------------- | ---------- |
 * | item label     | `CommandItem` children: text, or an icon and a `<span>` | none found |
 * | shortcut       | `CommandShortcut`                             | none found |
 * | group heading  | `CommandGroup` `heading`                      | none found |
 * | typed query    | `CommandInput`                                | none found |
 * | empty text     | `CommandEmpty`                                | none found |
 *
 * Stories: Demo, WorstCase (LTR, RTL, 200% text), Dialog, Empty, One, Huge.
 */
const meta = {
  title: "Testing/Worst case/Command",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Entry {
  icon?: "file" | "settings" | "user";
  label: string;
  shortcut?: string;
}

const ICONS = { file: FileIcon, settings: SettingsIcon, user: UserIcon };

const DEMO: Entry[] = [
  { icon: "user", label: "Profile", shortcut: "⌘P" },
  { icon: "settings", label: "Settings", shortcut: "⌘S" },
  { label: "Calendar" },
];

/** A palette's real contents: files, people, settings, in any language. */
const WORST: Entry[] = [
  { icon: "file", label: FILE_NAMES.document, shortcut: "⌘O" },
  { icon: "file", label: FILE_NAMES.camera },
  { icon: "user", label: NAMES.longHyphenated },
  { icon: "user", label: EMAILS.long },
  { icon: "settings", label: LABELS.germanCompound, shortcut: "⌘," },
  { label: LABELS.frenchExpansion },
  { label: NAMES.cjk },
  { label: "Jo" },
];

/** The docs' pattern: an icon and the label in a `<span>`, or bare text. */
function Items({ entries }: { entries: Entry[] }) {
  return entries.map((entry, index) => {
    const Icon = entry.icon ? ICONS[entry.icon] : null;
    return (
      <CommandItem key={`${entry.label}-${index}`} value={`${index}`}>
        {Icon ? (
          <>
            <Icon />
            <span>{entry.label}</span>
          </>
        ) : (
          entry.label
        )}
        {entry.shortcut ? (
          <CommandShortcut>{entry.shortcut}</CommandShortcut>
        ) : null}
      </CommandItem>
    );
  });
}

function Palette({
  entries,
  heading = "Suggestions",
}: {
  entries: Entry[];
  heading?: string;
}) {
  return (
    <Command className="rounded-lg border">
      <CommandInput placeholder="Type a command or search…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading={heading}>
          <Items entries={entries} />
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

async function checkPalette(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(root.querySelectorAll('[data-slot="command-item"]'));
  expectReadableEllipses(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Palette entries={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkPalette(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Palette entries={WORST} heading={LABELS.frenchExpansion} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkPalette(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Palette entries={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkPalette(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Palette entries={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkPalette(worstCaseRoot(canvasElement));
  },
};

/** The palette as a dialog on a 320px phone. */
export const Dialog: Story = {
  render: () => (
    <CommandDialog defaultOpen>
      <Command>
        <CommandInput placeholder="Type a command or search…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Files">
            <Items entries={WORST} />
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  ),
  play: async () => {
    await atViewport(320, 640, async () => {
      const dialog = await popupBySlot("modal-content");
      await layoutSettled();
      expectNoOverflow(dialog);
      expectInViewport(dialog);
      expectContained(dialog.querySelectorAll('[data-slot="command-item"]'));
      expectReadableEllipses(dialog);
    });
  },
};

/** A long pasted query that matches nothing. */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Palette entries={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    const canvas = within(root);
    await userEvent.type(canvas.getByRole("combobox"), EMAILS.long);
    await expect(root).toHaveTextContent("No results found.");
    await layoutSettled();
    expectNoOverflow(root);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Palette entries={WORST.slice(0, 1)} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkPalette(worstCaseRoot(canvasElement));
  },
};

const HUGE: Entry[] = manyItems(COUNTS.huge, (index) => ({
  ...WORST[index % WORST.length],
  label: `${WORST[index % WORST.length].label} ${index + 1}`,
}));

/** 1,284 entries: the list scrolls inside its 288px cap. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Palette entries={HUGE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      root.querySelectorAll('[data-slot="command-item"]').length
    ).toBe(COUNTS.huge);
    const list = root.querySelector(
      '[data-slot="command-list"]'
    ) as HTMLElement;
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    await layoutSettled();
    expectNoOverflow(root);
  },
};
