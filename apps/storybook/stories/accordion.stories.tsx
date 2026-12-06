import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@keystoneui/react/accordion";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus, Settings } from "lucide-react";
import { expect, userEvent, within } from "storybook/test";

const meta: Meta<typeof Accordion> = {
  title: "Components/Accordion",
  component: Accordion,
  parameters: {
    docs: {
      description: {
        component: `
A vertically stacked set of interactive headings that each reveal a section of content.

\`\`\`tsx
import { 
  Accordion, 
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionPanel 
} from "@keystoneui/react/accordion";

<Accordion>
  <AccordionItem value="item-1">
    <AccordionHeader>
      <AccordionTrigger>Title</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>Content</AccordionPanel>
  </AccordionItem>
</Accordion>
\`\`\`

## Features

- Four visual styles: box (default), underline, ghost, and table
- Support for single or multiple expanded items
- Keyboard navigation
- Custom icons
- Animated height transitions
- Accessible by default

## Components

- \`Accordion\` - The root container
- \`AccordionItem\` - A single accordion item
- \`AccordionHeader\` - The header containing the trigger
- \`AccordionTrigger\` - The button that toggles the panel
- \`AccordionPanel\` - The expandable content panel
`,
      },
    },
  },
  argTypes: {
    variant: {
      control: "radio",
      options: ["box", "underline", "ghost", "table"],
      description: "The visual style variant of the accordion",
      defaultValue: "box",
    },
    multiple: {
      control: "boolean",
      description: "Whether multiple items can be opened at once",
      defaultValue: false,
    },
    value: {
      description:
        "The controlled value of the accordion (array of item values)",
    },
    defaultValue: {
      description: "The default value of the accordion (array of item values)",
    },
    onValueChange: {
      description: "Callback when the value changes",
    },
    disabled: {
      control: "boolean",
      description: "Whether the accordion is disabled",
      defaultValue: false,
    },
    orientation: {
      control: "radio",
      options: ["horizontal", "vertical"],
      description: "The orientation of the accordion",
      defaultValue: "vertical",
    },
  },
  subcomponents: {
    AccordionItem,
    AccordionHeader,
    AccordionTrigger,
    AccordionPanel,
  },
};

export default meta;
type Story = StoryObj<typeof Accordion>;

// Example content for our stories
const items = [
  {
    id: "1",
    title: "What makes our UI different?",
    content:
      "Our UI focuses on developer experience and performance. Built with TypeScript, it offers excellent type safety, follows accessibility standards, and provides comprehensive documentation with regular updates.",
  },
  {
    id: "2",
    title: "How can I customize the components?",
    content:
      "Use our CSS variables for global styling, or className and style props for component-specific changes. We support CSS modules, Tailwind, and dark mode out of the box.",
  },
  {
    id: "3",
    title: "Is it optimized for performance?",
    content:
      "Yes, with tree-shaking, code splitting, and minimal runtime overhead. Most components are under 5KB gzipped.",
  },
];

export const BoxVariant: Story = {
  args: {
    multiple: false,
    variant: "box",
  },
  render: (args) => (
    <Accordion {...args}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const triggers = canvas.getAllByRole("button");
    const firstTrigger = triggers[0];

    // Panel should be collapsed initially
    await expect(firstTrigger).toHaveAttribute("aria-expanded", "false");

    // Click to expand
    await userEvent.click(firstTrigger);
    await expect(firstTrigger).toHaveAttribute("aria-expanded", "true");
  },
};

export const TableVariant: Story = {
  args: {
    multiple: false,
    variant: "table",
  },
  render: (args) => (
    <Accordion {...args}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
};

export const UnderlineVariant: Story = {
  args: {
    multiple: false,
    variant: "underline",
  },
  render: (args) => (
    <Accordion {...args}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
};

export const GhostVariant: Story = {
  args: {
    multiple: false,
    variant: "ghost",
  },
  render: (args) => (
    <Accordion {...args}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
};

export const Multiple: Story = {
  args: {
    multiple: true,
    variant: "box",
  },
  render: (args) => (
    <Accordion {...args}>
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
};

export const WithCustomChevron: Story = {
  args: {
    multiple: false,
    variant: "box",
  },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="item-1">
        <AccordionHeader>
          <AccordionTrigger
            chevronIcon={
              <Plus
                aria-hidden="true"
                className="size-3 shrink-0 transition-transform duration-(--duration-base) ease-(--ease-ks-out) group-data-[panel-open]:rotate-45 group-data-[panel-open]:scale-110"
              />
            }
          >
            Custom Chevron Icon
          </AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel>
          This accordion uses a plus icon instead of the default chevron.
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Use the `chevronIcon` prop to replace the default chevron icon on the right side.",
      },
    },
  },
};

export const WithCustomLayout: Story = {
  args: {
    multiple: false,
    variant: "box",
  },
  render: (args) => (
    <Accordion {...args}>
      <AccordionItem value="item-1">
        <AccordionHeader>
          <AccordionTrigger>
            <div className="flex items-start gap-4">
              <Settings
                aria-hidden="true"
                className="mt-1 size-4 shrink-0 opacity-75"
              />
              <div className="flex flex-col items-start gap-0">
                <span className="font-semibold">Account Settings</span>
                <span className="font-normal text-sm">
                  Manage your preferences
                </span>
              </div>
            </div>
          </AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel className="ps-10.5">
          This example shows how to create a custom layout with icons and
          additional content.
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Example of a more complex custom layout with icons and multiple text elements.",
      },
    },
  },
};

export const Disabled: Story = {
  render: () => (
    <Accordion disabled variant="box">
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionHeader>
            <AccordionTrigger>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{item.content}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  ),
  parameters: {
    docs: {
      description: {
        story: "All items are disabled and cannot be expanded.",
      },
    },
  },
};

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

/** Vitest's browser commands; absent when Storybook itself runs the play. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;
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

/**
 * Under reduced motion the panel has no transition at all (a `0s` one never
 * starts), so it must open, close and open again without waiting on a
 * `transitionend` that never comes. Pointer clicks, so the keyboard path
 * (`data-instant`) is not what makes it instant. No height transition may
 * run: a token cut to 0.01ms still runs one, and fires `transitionrun`, on
 * every toggle.
 */
export const ReducedMotionTogglesAtOnce: Story = {
  tags: ["!dev", "!autodocs"],
  args: { multiple: false, variant: "box" },
  render: BoxVariant.render,
  play: async ({ canvasElement }) => {
    const commands = realCommands();
    const input = realInput();
    if (!(commands && input)) {
      return;
    }
    const trigger = within(canvasElement).getAllByRole("button")[0];
    const panel = canvasElement.querySelector(
      '[data-slot="accordion-panel"]'
    ) as HTMLElement;
    const inner = panel.firstElementChild as HTMLElement;
    const runs: string[] = [];
    const onRun = (event: TransitionEvent) => {
      if (event.target === panel) {
        runs.push(event.propertyName);
      }
    };
    panel.addEventListener("transitionrun", onRun);
    await commands.emulateReducedMotion(true);
    try {
      for (const round of [1, 2]) {
        // biome-ignore lint/performance/noAwaitInLoops: one toggle at a time
        await input.click(trigger);
        await frames(3);
        await expect(`open ${round}: ${panel.hidden}`).toBe(
          `open ${round}: false`
        );
        await expect(panel).not.toHaveAttribute("data-instant");
        await expect(
          Math.abs(
            panel.getBoundingClientRect().height -
              inner.getBoundingClientRect().height
          )
        ).toBeLessThan(1);
        await expect(panel.getAnimations()).toEqual([]);
        await input.click(trigger);
        await frames(3);
        await expect(`closed ${round}: ${panel.hidden}`).toBe(
          `closed ${round}: true`
        );
      }
      await expect(`transitions run: ${runs.join(", ")}`).toBe(
        "transitions run: "
      );
    } finally {
      panel.removeEventListener("transitionrun", onRun);
      await commands.emulateReducedMotion(false);
    }
  },
};

/**
 * Enter on a trigger opens and closes its panel at once, like a Menu opened
 * from the keyboard; a pointer press keeps the height glide.
 */
export const KeyboardTogglesAtOnce: Story = {
  tags: ["!dev", "!autodocs"],
  args: { multiple: false, variant: "box" },
  render: BoxVariant.render,
  play: async ({ canvasElement }) => {
    const input = realInput();
    if (!input) {
      return;
    }
    const trigger = within(canvasElement).getAllByRole("button")[0];
    const panel = canvasElement.querySelector(
      '[data-slot="accordion-panel"]'
    ) as HTMLElement;
    const inner = panel.firstElementChild as HTMLElement;

    trigger.focus();
    await input.keyboard("{Enter}");
    await frames(3);
    await expect(panel.hidden).toBe(false);
    await expect(panel).toHaveAttribute("data-instant");
    await expect(getComputedStyle(panel).transitionProperty).toBe("none");
    await expect(
      Math.abs(
        panel.getBoundingClientRect().height -
          inner.getBoundingClientRect().height
      )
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
