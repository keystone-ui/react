import { Button } from "@keystoneui/react/button";
import { IconPicker, IconPickerValue } from "@keystoneui/react/icon-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { resolveFixture } from "./emoji-fixture";

const meta = {
  title: "Components/IconPicker",
  component: IconPicker,
  parameters: {
    docs: {
      description: {
        component: `
An icon for a page, a project or a saved view, as Notion and Linear pick one: an emoji from the Emoji tab, or a line icon in a colour from the Icons tab. The value is one string: the emoji, \`"rocket blue"\`, or \`null\`. Draw it with \`IconPickerValue\`.

The Emoji tab is the EmojiPicker; these stories give it a small fixed data set instead of the download from jsDelivr.
        `,
      },
    },
  },
} satisfies Meta<typeof IconPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

const EMOJI_PROPS = { emojiVersion: 15, resolveEmojiData: resolveFixture };

/**
 * The panel a named tab shows. Both panels stay mounted, and while a tab
 * switch animates the old one is still a tabpanel too, so "the tabpanel" can
 * match two elements on a busy machine. Ask the tab for its own panel.
 */
function panelFor(root: HTMLElement, tab: string): HTMLElement {
  const trigger = within(root).getByText(tab, { selector: "[role=tab]" });
  const id = trigger.getAttribute("aria-controls");
  const panel = id ? root.ownerDocument.getElementById(id) : null;
  if (!panel) {
    throw new Error(`No panel for the ${tab} tab`);
  }
  return panel;
}

function Controlled({ initial }: { initial: string | null }) {
  const [value, setValue] = React.useState<string | null>(initial);
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm">
        <IconPickerValue fallback="No icon" value={value} />
        <output data-testid="value">{value ?? "null"}</output>
      </p>
      <IconPicker
        className="rounded-lg border"
        emojiPickerProps={EMOJI_PROPS}
        onValueChange={setValue}
        recentKey={null}
        value={value}
      />
    </div>
  );
}

export const Default: Story = {
  args: { onValueChange: () => undefined, value: null },
  render: () => <Controlled initial={null} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const value = canvas.getByTestId("value");

    // Icons: pick one, then recolour it from the swatches.
    await userEvent.click(
      canvas.getByText("Icons", { selector: "[role=tab]" })
    );
    // Both tabs stay mounted; ask the Icons tab for its own panel.
    const panel = panelFor(canvasElement, "Icons");
    const icons = within(panel);
    // After a pick it also shows under Recent; the full grid is the last.
    const cell = (label: string) =>
      icons.getAllByLabelText(label).at(-1) as HTMLElement;
    await userEvent.click(cell("rocket"));
    await expect(value).toHaveTextContent("rocket default");
    // The colours wait behind the colour button, in a popover of their own.
    await userEvent.click(icons.getByLabelText("Icon color: Default"));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByLabelText("Blue"));
    await waitFor(() => expect(body.queryByLabelText("Blue")).toBeNull());
    await expect(icons.getByLabelText("Icon color: Blue")).toBeVisible();
    await expect(value).toHaveTextContent("rocket blue");
    await expect(cell("rocket")).toHaveAttribute("aria-pressed", "true");

    // The grid is one tab stop; the arrow keys move along it.
    cell("rocket").focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(cell("star")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(
      canvasElement.ownerDocument.activeElement?.getAttribute("aria-label")
    ).toBe("briefcase");
    await userEvent.keyboard("{Enter}");
    await expect(value).toHaveTextContent("briefcase blue");

    // Filtering narrows the grid, and says when nothing matches.
    await userEvent.type(icons.getByLabelText("Filter icons"), "chart");
    await expect(
      canvasElement.querySelectorAll("[data-slot=icon-picker-icon]")
    ).toHaveLength(2);
    await userEvent.type(icons.getByLabelText("Filter icons"), "zz");
    await expect(icons.getByText(/No icons match/)).toBeVisible();

    // Emoji: picking one replaces the icon.
    await userEvent.click(
      canvas.getByText("Emoji", { selector: "[role=tab]" })
    );
    await userEvent.click(
      await within(panelFor(canvasElement, "Emoji")).findByLabelText("rocket")
    );
    await expect(value).toHaveTextContent("🚀");

    // Remove clears it.
    await userEvent.click(canvas.getByText("Remove"));
    await expect(value).toHaveTextContent("null");
  },
};

/** A tile that shows the icon and opens the picker, as a saved view's does. */
export const InPopover: Story = {
  args: { onValueChange: () => undefined, value: null },
  render: () => {
    const [value, setValue] = React.useState<string | null>("briefcase green");
    const [open, setOpen] = React.useState(false);
    return (
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          render={
            <Button aria-label="View icon" size="icon" variant="outline" />
          }
        >
          <IconPickerValue value={value} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-0">
          <IconPicker
            emojiPickerProps={EMOJI_PROPS}
            onValueChange={(next, reason) => {
              setValue(next);
              if (reason !== "color" && reason !== "shuffle") {
                setOpen(false);
              }
            }}
            recentKey={null}
            value={value}
          />
        </PopoverContent>
      </Popover>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByLabelText("View icon"));
    // An icon value opens on the Icons tab, with its colour selected.
    await expect(
      await body.findByText("Icons", { selector: "[role=tab]" })
    ).toHaveAttribute("aria-selected", "true");
    // Its colour shows on the colour button.
    await expect(body.getByLabelText("Icon color: Green")).toBeInTheDocument();
    await userEvent.click(body.getByLabelText("Icon color: Green"));
    await expect(await body.findByLabelText("Green")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    // Picking a swatch closes the colours.
    await userEvent.click(body.getByLabelText("Green"));
    await waitFor(() => expect(body.queryByLabelText("Green")).toBeNull());
    await userEvent.click(
      within(
        panelFor(canvasElement.ownerDocument.body, "Icons")
      ).getByLabelText("star")
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector("[data-slot=icon-picker-value]")
      ).toHaveClass("text-(--success-text,var(--success))")
    );
  },
};
