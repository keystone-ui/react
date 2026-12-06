import { Button } from "@keystoneui/react/button";
import {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerSearch,
} from "@keystoneui/react/emoji-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { resolveFixture } from "./emoji-fixture";

const meta = {
  title: "Components/EmojiPicker",
  component: EmojiPicker,
  parameters: {
    docs: {
      description: {
        component: `
An emoji picker built on [frimousse](https://frimousse.liveblocks.io): search, categories and keyboard navigation in Keystone's tokens. It renders the picker surface; put it in a Popover to open it from a button.

By default frimousse downloads the emoji data from jsDelivr and caches it in localStorage. Pass \`emojibaseUrl\` to serve the emojibase-data files from your own origin, or \`resolveEmojiData\` to hand over the data yourself. These stories use a small fixed set.
        `,
      },
    },
  },
} satisfies Meta<typeof EmojiPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { onEmojiSelect: fn() },
  render: (args) => (
    <EmojiPicker
      {...args}
      className="h-80 rounded-lg border"
      emojiVersion={15}
      resolveEmojiData={resolveFixture}
    >
      <EmojiPickerSearch />
      <EmojiPickerContent />
      <EmojiPickerFooter />
    </EmojiPicker>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const search = await canvas.findByPlaceholderText("Search emoji");
    await waitFor(() => expect(canvas.getByLabelText("rocket")).toBeVisible());
    // A full 28px square draws its emoji at 20px.
    const cell = canvas.getByLabelText("rocket");
    await expect(cell.getBoundingClientRect().width).toBe(28);
    await expect(
      getComputedStyle(cell.querySelector("span") as HTMLElement).fontSize
    ).toBe("20px");
    // Before anything is highlighted, the footer says what to do, at 12px,
    // with the skin-tone button at its end by default.
    const bar = canvasElement.querySelector(
      "[data-slot=emoji-picker-footer]"
    ) as HTMLElement;
    await expect(bar).toHaveTextContent("Select an emoji…");
    const hint = bar.querySelector("span") as HTMLElement;
    await expect(getComputedStyle(hint).fontSize).toBe("12px");
    await expect(
      bar.querySelector("[data-slot=emoji-picker-skin-tone]")
    ).not.toBeNull();

    // Search narrows the grid; a word that matches nothing says so.
    await userEvent.type(search, "deal");
    await waitFor(() =>
      expect(canvas.getAllByRole("gridcell")).toHaveLength(2)
    );
    await userEvent.clear(search);
    await userEvent.type(search, "zzz");
    await expect(await canvas.findByText("No emoji found.")).toBeVisible();

    // From the search, the arrow keys move through the grid and Enter picks.
    await userEvent.clear(search);
    await userEvent.type(search, "face");
    // The first arrow highlights the first match, the next ones move.
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(canvas.getByLabelText("grinning face")).toHaveAttribute(
        "data-active"
      )
    );
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() =>
      expect(
        canvas.getByLabelText("smiling face with smiling eyes")
      ).toHaveAttribute("data-active")
    );
    await userEvent.keyboard("{Enter}");
    await expect(args.onEmojiSelect).toHaveBeenCalledWith(
      expect.objectContaining({ emoji: "😊" })
    );

    // The footer names the highlighted emoji, at the height it has at rest:
    // the grid above never moves.
    const footer = canvasElement.querySelector(
      "[data-slot=emoji-picker-footer]"
    ) as HTMLElement;
    const restHeight = footer.getBoundingClientRect().height;
    await userEvent.clear(search);
    await userEvent.hover(await canvas.findByLabelText("rocket"));
    await waitFor(() => expect(footer).toHaveTextContent("rocket"));
    await expect(footer.getBoundingClientRect().height).toBe(restHeight);

    // The footer's skin-tone button cycles the tone and says which is next.
    const tone = canvasElement.querySelector(
      "[data-slot=emoji-picker-skin-tone]"
    ) as HTMLElement;
    const before = tone.getAttribute("aria-label");
    await userEvent.click(tone);
    await waitFor(() =>
      expect(tone.getAttribute("aria-label")).not.toBe(before)
    );
  },
};

/** Opened from a button, as a view or a page icon picks its emoji. */
export const InPopover: Story = {
  render: () => {
    const [emoji, setEmoji] = React.useState("💼");
    const [open, setOpen] = React.useState(false);
    return (
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          render={
            <Button
              aria-label={`Icon: ${emoji}`}
              size="icon"
              variant="outline"
            />
          }
        >
          <span aria-hidden className="text-lg">
            {emoji}
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-0">
          <EmojiPicker
            className="h-80"
            emojiVersion={15}
            onEmojiSelect={(picked) => {
              setEmoji(picked.emoji);
              setOpen(false);
            }}
            resolveEmojiData={resolveFixture}
          >
            <EmojiPickerSearch />
            <EmojiPickerContent />
            <EmojiPickerFooter />
          </EmojiPicker>
        </PopoverContent>
      </Popover>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText("Icon: 💼"));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByLabelText("rocket"));
    await expect(await canvas.findByLabelText("Icon: 🚀")).toBeVisible();
  },
};
