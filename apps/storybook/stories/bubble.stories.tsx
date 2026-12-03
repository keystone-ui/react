import {
  Bubble,
  BubbleContent,
  BubbleReactions,
} from "@keystoneui/react/bubble";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RotateCcw } from "lucide-react";
import { expect, fn, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/Bubble",
  component: Bubble,
  parameters: {
    docs: {
      description: {
        component:
          "The surface a chat message is written on. `BubbleContent` is the painted box and can render as a button or a link.",
      },
    },
  },
} satisfies Meta<typeof Bubble>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Bubble>
      <BubbleContent>Your refund of €49.00 is on its way.</BubbleContent>
    </Bubble>
  ),
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('[data-slot="bubble"]');
    await expect(bubble).toHaveAttribute("data-variant", "muted");
  },
};

export const Variants: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble align="end" variant="default">
        <BubbleContent>Default: the current user's messages</BubbleContent>
      </Bubble>
      <Bubble variant="muted">
        <BubbleContent>Muted: replies from people and agents</BubbleContent>
      </Bubble>
      <Bubble variant="secondary">
        <BubbleContent>Secondary: a quieter fill</BubbleContent>
      </Bubble>
      <Bubble variant="outline">
        <BubbleContent>Outline: on a busy or tinted surface</BubbleContent>
      </Bubble>
      <Bubble variant="destructive">
        <BubbleContent>Destructive: the message failed to send</BubbleContent>
      </Bubble>
      <Bubble variant="ghost">
        <BubbleContent>
          Ghost: no box, full width, for long assistant answers that read like a
          document.
        </BubbleContent>
      </Bubble>
    </div>
  ),
};

const onRetry = fn();

export const Pressable: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Bubble align="end" variant="destructive">
        <BubbleContent onClick={onRetry} render={<button type="button" />}>
          <span className="flex items-center gap-1.5">
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Not sent. Press to retry.
          </span>
        </BubbleContent>
      </Bubble>
      <Bubble variant="outline">
        <BubbleContent render={<a href="#order-4821" />}>
          Open order 4821
        </BubbleContent>
      </Bubble>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onRetry.mockClear();
    const retry = canvas.getByRole("button", { name: /press to retry/i });
    await expect(retry).toHaveAttribute("data-slot", "bubble-content");
    await userEvent.tab();
    await expect(retry).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(onRetry).toHaveBeenCalledTimes(1);
    await expect(
      canvas.getByRole("link", { name: /open order 4821/i })
    ).toBeInTheDocument();
  },
};

export const Reactions: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-8 pb-4">
      <Bubble>
        <BubbleContent>The refund went through, thank you!</BubbleContent>
        <BubbleReactions
          role="group"
          aria-label="Reactions: thumbs up 2, heart 1"
        >
          <span aria-hidden="true">👍 2</span>
          <span aria-hidden="true">❤️</span>
        </BubbleReactions>
      </Bubble>
    </div>
  ),
};
