import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@keystoneui/react/command";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Bell as BellIcon,
  Calculator as CalculatorIcon,
  Calendar as CalendarIcon,
  ClipboardPaste as ClipboardPasteIcon,
  Code as CodeIcon,
  Copy as CopyIcon,
  CreditCard as CreditCardIcon,
  FileText as FileTextIcon,
  Folder as FolderIcon,
  FolderPlus as FolderPlusIcon,
  CircleQuestionMark as HelpCircleIcon,
  House as HomeIcon,
  Image as ImageIcon,
  Inbox as InboxIcon,
  LayoutGrid as LayoutGridIcon,
  List as ListIcon,
  Plus as PlusIcon,
  Scissors as ScissorsIcon,
  Settings as SettingsIcon,
  Smile as SmileIcon,
  Trash as TrashIcon,
  User as UserIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
} from "lucide-react";
import * as React from "react";
import { expect, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/Command",
  component: Command,
  parameters: {
    docs: {
      description: {
        component: `
A command menu component built on top of [cmdk](https://github.com/dip/cmdk). Provides a fast, composable, and accessible command palette with automatic filtering and sorting.

\`\`\`tsx
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@keystoneui/react/command";

<CommandDialog open={open} onOpenChange={setOpen}>
  <Command>
    <CommandInput placeholder="Type a command or search..." />
    <CommandList>
      <CommandEmpty>No results found.</CommandEmpty>
      <CommandGroup heading="Suggestions">
        <CommandItem>Calendar</CommandItem>
        <CommandItem>Search Emoji</CommandItem>
      </CommandGroup>
    </CommandList>
  </Command>
</CommandDialog>
\`\`\`

## Features

- Automatic filtering and sorting of items
- Composable group and separator support
- Keyboard shortcut labels
- Modal dialog variant with overlay
- Search input with icon
- Empty state handling
- Accessible with proper ARIA attributes

## API Reference

See the [cmdk documentation](https://github.com/dip/cmdk) for the full API reference.
`,
      },
    },
  },
  subcomponents: {
    CommandDialog,
    CommandInput,
    CommandList,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandShortcut,
    CommandSeparator,
  },
} satisfies Meta<typeof Command>;

export default meta;
type Story = StoryObj<typeof Command>;

// =============================================================================
// Basic
// =============================================================================
export const Basic: Story = {
  name: "Basic",
  render: () => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="flex flex-col gap-4">
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Open Menu
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Suggestions">
                <CommandItem>Calendar</CommandItem>
                <CommandItem>Search Emoji</CommandItem>
                <CommandItem>Calculator</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

// =============================================================================
// With Shortcuts
// =============================================================================
export const WithShortcuts: Story = {
  name: "With Shortcuts",
  render: () => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="flex flex-col gap-4">
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Open Menu
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Settings">
                <CommandItem>
                  <UserIcon />
                  <span>Profile</span>
                  <CommandShortcut>⌘P</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <CreditCardIcon />
                  <span>Billing</span>
                  <CommandShortcut>⌘B</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <SettingsIcon />
                  <span>Settings</span>
                  <CommandShortcut>⌘S</CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

// =============================================================================
// With Groups
// =============================================================================
export const WithGroups: Story = {
  name: "With Groups",
  render: () => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="flex flex-col gap-4">
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Open Menu
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Suggestions">
                <CommandItem>
                  <CalendarIcon />
                  <span>Calendar</span>
                </CommandItem>
                <CommandItem>
                  <SmileIcon />
                  <span>Search Emoji</span>
                </CommandItem>
                <CommandItem>
                  <CalculatorIcon />
                  <span>Calculator</span>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Settings">
                <CommandItem>
                  <UserIcon />
                  <span>Profile</span>
                  <CommandShortcut>⌘P</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <CreditCardIcon />
                  <span>Billing</span>
                  <CommandShortcut>⌘B</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <SettingsIcon />
                  <span>Settings</span>
                  <CommandShortcut>⌘S</CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

// =============================================================================
// Scrollable
// =============================================================================
export const Scrollable: Story = {
  name: "Scrollable",
  render: () => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="flex flex-col gap-4">
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Open Menu
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Navigation">
                <CommandItem>
                  <HomeIcon />
                  <span>Home</span>
                  <CommandShortcut>⌘H</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <InboxIcon />
                  <span>Inbox</span>
                  <CommandShortcut>⌘I</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <FileTextIcon />
                  <span>Documents</span>
                  <CommandShortcut>⌘D</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <FolderIcon />
                  <span>Folders</span>
                  <CommandShortcut>⌘F</CommandShortcut>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                <CommandItem>
                  <PlusIcon />
                  <span>New File</span>
                  <CommandShortcut>⌘N</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <FolderPlusIcon />
                  <span>New Folder</span>
                  <CommandShortcut>⇧⌘N</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <CopyIcon />
                  <span>Copy</span>
                  <CommandShortcut>⌘C</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <ScissorsIcon />
                  <span>Cut</span>
                  <CommandShortcut>⌘X</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <ClipboardPasteIcon />
                  <span>Paste</span>
                  <CommandShortcut>⌘V</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <TrashIcon />
                  <span>Delete</span>
                  <CommandShortcut>⌫</CommandShortcut>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="View">
                <CommandItem>
                  <LayoutGridIcon />
                  <span>Grid View</span>
                </CommandItem>
                <CommandItem>
                  <ListIcon />
                  <span>List View</span>
                </CommandItem>
                <CommandItem>
                  <ZoomInIcon />
                  <span>Zoom In</span>
                  <CommandShortcut>⌘+</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <ZoomOutIcon />
                  <span>Zoom Out</span>
                  <CommandShortcut>⌘-</CommandShortcut>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Account">
                <CommandItem>
                  <UserIcon />
                  <span>Profile</span>
                  <CommandShortcut>⌘P</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <CreditCardIcon />
                  <span>Billing</span>
                  <CommandShortcut>⌘B</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <SettingsIcon />
                  <span>Settings</span>
                  <CommandShortcut>⌘S</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <BellIcon />
                  <span>Notifications</span>
                </CommandItem>
                <CommandItem>
                  <HelpCircleIcon />
                  <span>Help & Support</span>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Tools">
                <CommandItem>
                  <CalculatorIcon />
                  <span>Calculator</span>
                </CommandItem>
                <CommandItem>
                  <CalendarIcon />
                  <span>Calendar</span>
                </CommandItem>
                <CommandItem>
                  <ImageIcon />
                  <span>Image Editor</span>
                </CommandItem>
                <CommandItem>
                  <CodeIcon />
                  <span>Code Editor</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

// =============================================================================
// Keyboard Trigger
// =============================================================================
export const KeyboardTrigger: Story = {
  name: "Keyboard Trigger",
  render: () => {
    const [open, setOpen] = React.useState(false);

    React.useEffect(() => {
      const down = (e: KeyboardEvent) => {
        if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          setOpen((prev) => !prev);
        }
      };

      document.addEventListener("keydown", down);
      return () => document.removeEventListener("keydown", down);
    }, []);

    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          Press{" "}
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-medium font-mono text-[10px] text-muted-foreground opacity-100">
            <span className="text-xs">⌘</span>K
          </kbd>{" "}
          to open the command menu
        </p>
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Or Click Here
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Suggestions">
                <CommandItem>
                  <CalendarIcon />
                  <span>Calendar</span>
                </CommandItem>
                <CommandItem>
                  <SmileIcon />
                  <span>Search Emoji</span>
                </CommandItem>
                <CommandItem>
                  <CalculatorIcon />
                  <span>Calculator</span>
                </CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Settings">
                <CommandItem>
                  <UserIcon />
                  <span>Profile</span>
                  <CommandShortcut>⌘P</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <CreditCardIcon />
                  <span>Billing</span>
                  <CommandShortcut>⌘B</CommandShortcut>
                </CommandItem>
                <CommandItem>
                  <SettingsIcon />
                  <span>Settings</span>
                  <CommandShortcut>⌘S</CommandShortcut>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

// =============================================================================
// Disabled Items
// =============================================================================
export const DisabledItems: Story = {
  name: "Disabled Items",
  render: () => {
    const [open, setOpen] = React.useState(false);

    return (
      <div className="flex flex-col gap-4">
        <Button
          className="w-fit"
          onClick={() => setOpen(true)}
          variant="outline"
        >
          Open Menu
        </Button>
        <CommandDialog onOpenChange={setOpen} open={open}>
          <Command>
            <CommandInput placeholder="Type a command or search..." />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Actions">
                <CommandItem>
                  <CalendarIcon />
                  <span>Calendar</span>
                </CommandItem>
                <CommandItem disabled>
                  <SmileIcon />
                  <span>Search Emoji (Coming Soon)</span>
                </CommandItem>
                <CommandItem>
                  <CalculatorIcon />
                  <span>Calculator</span>
                </CommandItem>
                <CommandItem disabled>
                  <SettingsIcon />
                  <span>Advanced Settings (Locked)</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </CommandDialog>
      </div>
    );
  },
};

/**
 * A highlighted row recolours its own icons and text, but not a component
 * inside it that paints its own colours: a checked Checkbox keeps its tick.
 */
export const WithCheckboxes: Story = {
  name: "With Checkboxes",
  render: () => (
    <Command className="w-72 border">
      <CommandList>
        <CommandGroup heading="Owner">
          {["Ada Okonkwo", "Bruno Silva", "Chen Wei"].map((person) => (
            <CommandItem data-testid={person} key={person} value={person}>
              <UserIcon />
              {person}
              <Checkbox
                aria-hidden
                checked={person !== "Chen Wei"}
                className="pointer-events-none"
                tabIndex={-1}
              />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // cmdk highlights the first row; the second is checked but not.
    const highlighted = canvas.getByTestId("Ada Okonkwo");
    const plain = canvas.getByTestId("Bruno Silva");
    await expect(highlighted).toHaveAttribute("data-selected", "true");
    await expect(plain).toHaveAttribute("data-selected", "false");

    const tick = (row: HTMLElement) => {
      const path = row.querySelector("[data-slot=checkbox] svg path");
      if (!path) {
        throw new Error("No tick in the row");
      }
      return getComputedStyle(path).color;
    };
    await expect(tick(highlighted)).toBe(tick(plain));

    // The row's own icon still takes the highlight colour.
    const icon = highlighted.querySelector(":scope > svg");
    await expect(icon && getComputedStyle(icon).color).toBe(
      getComputedStyle(highlighted).color
    );
  },
};

const HEIGHTS = ["Compact", "Default", "Comfortable"];

function WithoutInputExample() {
  const [height, setHeight] = React.useState("Default");
  return (
    <Command className="w-56 rounded-lg border" loop>
      <CommandList label="Row height">
        <CommandGroup heading="Row height">
          {HEIGHTS.map((option) => (
            <CommandItem
              data-checked={option === height}
              key={option}
              onSelect={() => setHeight(option)}
              value={option}
            >
              {option}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

/** A short list of options with no search box works from the keyboard. */
export const WithoutInput: Story = {
  render: () => <WithoutInputExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The group shares the name, so find the list by its part.
    const list = canvasElement.querySelector("[cmdk-list]");
    await expect(list).toHaveAttribute("aria-label", "Row height");
    await userEvent.tab();
    await expect(list).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await expect(
      canvas.getByText("Comfortable").closest("[cmdk-item]")
    ).toHaveAttribute("data-checked", "true");
  },
};
