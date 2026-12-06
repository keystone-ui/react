import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@keystoneui/react/collapsible";
import { Field, FieldGroup, FieldLabel } from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import { Tabs, TabsList, TabsTrigger } from "@keystoneui/react/tabs";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ChevronDown as ChevronDownIcon,
  ChevronRight as ChevronRightIcon,
  ChevronsUpDown,
  File as FileIcon,
  Folder as FolderIcon,
  Maximize as MaximizeIcon,
  Minimize as MinimizeIcon,
} from "lucide-react";
import * as React from "react";
import { expect, userEvent, within } from "storybook/test";
import CollapsibleWithSwitch from "../../docs/demos/collapsible/with-switch";

const meta = {
  title: "Components/Collapsible",
  component: Collapsible,
  parameters: {
    docs: {
      description: {
        component: `
A collapsible panel controlled by a button.

\`\`\`tsx
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@keystoneui/react/collapsible";

<Collapsible>
  <CollapsibleTrigger>Toggle</CollapsibleTrigger>
  <CollapsibleContent>Content</CollapsibleContent>
</Collapsible>
\`\`\`

## Features

- Smooth height-based open/close transitions
- Controlled and uncontrolled modes
- Composable trigger via \`render\` prop
- Keyboard accessible via Base UI Collapsible primitive
- Nestable for tree structures
`,
      },
    },
  },
  argTypes: {
    open: {
      control: "boolean",
      description:
        "Whether the collapsible panel is currently open (controlled)",
    },
    defaultOpen: {
      control: "boolean",
      description: "Whether the panel is initially open (uncontrolled)",
    },
    disabled: {
      control: "boolean",
      description: "Whether the collapsible is disabled",
    },
  },
  subcomponents: { CollapsibleTrigger, CollapsibleContent },
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

// ---------------------------------------------------------------------------
// Default
// ---------------------------------------------------------------------------

export const Default: Story = {
  render: () => {
    const [isOpen, setIsOpen] = React.useState(false);

    return (
      <Collapsible
        className="flex w-[350px] flex-col gap-2"
        onOpenChange={setIsOpen}
        open={isOpen}
      >
        <div className="flex items-center justify-between gap-4 px-4">
          <h4 className="font-semibold text-sm">Order #4189</h4>
          <CollapsibleTrigger
            render={
              <Button className="size-8" size="icon" variant="ghost">
                <ChevronsUpDown />
                <span className="sr-only">Toggle details</span>
              </Button>
            }
          />
        </div>
        <div className="flex items-center justify-between rounded-md border px-4 py-2 text-sm">
          <span className="text-muted-foreground">Status</span>
          <span className="font-medium">Shipped</span>
        </div>
        <CollapsibleContent className="flex flex-col gap-2">
          <div className="rounded-md border px-4 py-2 text-sm">
            <p className="font-medium">Shipping address</p>
            <p className="text-muted-foreground">
              100 Market St, San Francisco
            </p>
          </div>
          <div className="rounded-md border px-4 py-2 text-sm">
            <p className="font-medium">Items</p>
            <p className="text-muted-foreground">2x Studio Headphones</p>
          </div>
        </CollapsibleContent>
      </Collapsible>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: /toggle details/i });

    // Click to expand
    await userEvent.click(trigger);

    // Expect the collapsible content to be visible
    await expect(
      canvas.getByText("100 Market St, San Francisco")
    ).toBeVisible();
  },
};

// ---------------------------------------------------------------------------
// Basic
// ---------------------------------------------------------------------------

export const Basic: Story = {
  render: () => (
    <Card className="mx-auto w-full max-w-sm">
      <CardContent>
        <Collapsible className="rounded-md data-open:bg-muted">
          <CollapsibleTrigger
            render={
              <Button
                className="group w-full justify-start px-2.5"
                variant="ghost"
              >
                Product details
                <ChevronDownIcon className="ml-auto transition-transform duration-(--duration-base) ease-(--ease-ks-out) group-data-panel-open:rotate-180" />
              </Button>
            }
          />
          <CollapsibleContent className="flex flex-col items-start gap-2 p-2.5 pt-0 text-sm">
            <div>
              This panel can be expanded or collapsed to reveal additional
              content.
            </div>
            <Button size="xs">Learn More</Button>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  ),
};

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const Settings: Story = {
  render: () => {
    const [isOpen, setIsOpen] = React.useState(false);

    return (
      <Card className="mx-auto w-full max-w-xs" size="xs">
        <CardHeader>
          <CardTitle>Radius</CardTitle>
          <CardDescription>
            Set the corner radius of the element.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Collapsible
            className="flex items-start gap-2"
            onOpenChange={setIsOpen}
            open={isOpen}
          >
            <FieldGroup className="grid w-full grid-cols-2 gap-2">
              <Field>
                <FieldLabel className="sr-only" htmlFor="radius-tl">
                  Top Left
                </FieldLabel>
                <Input defaultValue={0} id="radius-tl" placeholder="0" />
              </Field>
              <Field>
                <FieldLabel className="sr-only" htmlFor="radius-tr">
                  Top Right
                </FieldLabel>
                <Input defaultValue={0} id="radius-tr" placeholder="0" />
              </Field>
              <CollapsibleContent className="col-span-full grid grid-cols-subgrid gap-2">
                <Field>
                  <FieldLabel className="sr-only" htmlFor="radius-bl">
                    Bottom Left
                  </FieldLabel>
                  <Input defaultValue={0} id="radius-bl" placeholder="0" />
                </Field>
                <Field>
                  <FieldLabel className="sr-only" htmlFor="radius-br">
                    Bottom Right
                  </FieldLabel>
                  <Input defaultValue={0} id="radius-br" placeholder="0" />
                </Field>
              </CollapsibleContent>
            </FieldGroup>
            <CollapsibleTrigger
              render={
                <Button size="icon" variant="outline">
                  {isOpen ? <MinimizeIcon /> : <MaximizeIcon />}
                </Button>
              }
            />
          </Collapsible>
        </CardContent>
      </Card>
    );
  },
};

// ---------------------------------------------------------------------------
// FileTree
// ---------------------------------------------------------------------------

type FileTreeItem = { name: string } | { name: string; items: FileTreeItem[] };

export const FileTree: Story = {
  name: "File Tree",
  render: () => {
    const fileTree: FileTreeItem[] = [
      {
        name: "components",
        items: [
          {
            name: "ui",
            items: [
              { name: "button.tsx" },
              { name: "card.tsx" },
              { name: "dialog.tsx" },
              { name: "input.tsx" },
              { name: "select.tsx" },
              { name: "table.tsx" },
            ],
          },
          { name: "login-form.tsx" },
          { name: "register-form.tsx" },
        ],
      },
      {
        name: "lib",
        items: [{ name: "utils.ts" }, { name: "cn.ts" }, { name: "api.ts" }],
      },
      {
        name: "hooks",
        items: [
          { name: "use-media-query.ts" },
          { name: "use-debounce.ts" },
          { name: "use-local-storage.ts" },
        ],
      },
      {
        name: "types",
        items: [{ name: "index.d.ts" }, { name: "api.d.ts" }],
      },
      {
        name: "public",
        items: [
          { name: "favicon.ico" },
          { name: "logo.svg" },
          { name: "images" },
        ],
      },
      { name: "app.tsx" },
      { name: "layout.tsx" },
      { name: "globals.css" },
      { name: "package.json" },
      { name: "tsconfig.json" },
      { name: "README.md" },
      { name: ".gitignore" },
    ];

    const renderItem = (fileItem: FileTreeItem) => {
      if ("items" in fileItem) {
        return (
          <Collapsible key={fileItem.name}>
            <CollapsibleTrigger
              render={
                <Button
                  className="group w-full justify-start transition-none hover:bg-accent hover:text-accent-foreground"
                  size="sm"
                  variant="ghost"
                >
                  <ChevronRightIcon className="transition-transform duration-(--duration-base) ease-(--ease-ks-out) group-data-panel-open:rotate-90" />
                  <FolderIcon />
                  {fileItem.name}
                </Button>
              }
            />
            <CollapsibleContent className="mt-1 ml-5">
              <div className="flex flex-col gap-1">
                {fileItem.items.map((child) => renderItem(child))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        );
      }
      return (
        <Button
          className="w-full justify-start gap-2 text-foreground"
          key={fileItem.name}
          size="sm"
          variant="link"
        >
          <FileIcon />
          <span>{fileItem.name}</span>
        </Button>
      );
    };

    return (
      <Card className="mx-auto w-full max-w-[16rem] gap-2" size="xs">
        <CardHeader>
          <Tabs defaultValue="explorer">
            <TabsList className="w-full">
              <TabsTrigger value="explorer">Explorer</TabsTrigger>
              <TabsTrigger value="outline">Outline</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-1">
            {fileTree.map((item) => renderItem(item))}
          </div>
        </CardContent>
      </Card>
    );
  },
};

// Constants, so the stories/demos lint does not read them as story names.
const SWITCH = "Assistant on";
const TRIGGER = /Assistant/;

/**
 * The switch sits beside the trigger, not inside it: flipping it leaves the
 * card closed, and the trigger opens the card without touching the switch.
 */
export const WithSwitch: Story = {
  render: () => <CollapsibleWithSwitch />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("switch", { name: SWITCH });
    const trigger = canvas.getByRole("button", { name: TRIGGER });
    await expect(trigger.contains(toggle)).toBe(false);
    await userEvent.click(toggle);
    await expect(toggle).not.toBeChecked();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).not.toBeChecked();
  },
};

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

/** Vitest's real pointer and keyboard (a pointer click has a detail of 1). */
interface RealInput {
  click: (element: Element) => Promise<void>;
  keyboard: (text: string) => Promise<void>;
}
const realInput = () =>
  (globalThis as { __realUserEvent?: RealInput }).__realUserEvent;

const frames = (count: number) =>
  new Promise<void>((resolve) => {
    const step = (left: number) =>
      left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
    step(count);
  });

const TOGGLE_DETAILS = /toggle details/i;

/**
 * Enter on the trigger shows and hides the panel at once, like a Menu opened
 * from the keyboard; a pointer press keeps the height glide.
 */
export const KeyboardTogglesAtOnce: Story = {
  tags: ["!dev", "!autodocs"],
  render: Default.render,
  play: async ({ canvasElement }) => {
    const input = realInput();
    if (!input) {
      return;
    }
    const trigger = within(canvasElement).getByRole("button", {
      name: TOGGLE_DETAILS,
    });
    const panel = canvasElement.querySelector(
      '[data-slot="collapsible-content"]'
    ) as HTMLElement;

    trigger.focus();
    await input.keyboard("{Enter}");
    await frames(3);
    await expect(panel.hidden).toBe(false);
    await expect(panel).toHaveAttribute("data-instant");
    await expect(getComputedStyle(panel).transitionProperty).toBe("none");
    // scrollHeight is a whole number; the box can be a fraction of one.
    await expect(
      Math.abs(panel.getBoundingClientRect().height - panel.scrollHeight)
    ).toBeLessThan(1);
    await expect(panel.getAnimations()).toEqual([]);
    await input.keyboard("{Enter}");
    await frames(3);
    await expect(panel.hidden).toBe(true);

    await input.click(trigger);
    await expect(panel).not.toHaveAttribute("data-instant");
    await expect(getComputedStyle(panel).transitionProperty).toBe("height");
    await expect(getComputedStyle(panel).transitionDuration).toBe("0.18s");
  },
};
