import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent, BubbleGroup } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CopyButton } from "@keystoneui/react/copy-button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  MessageTyping,
  MessageTypingDots,
} from "@keystoneui/react/message";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { expect, within } from "storybook/test";

const meta = {
  title: "Components/Message",
  component: Message,
  parameters: {
    docs: {
      description: {
        component:
          'One turn in a conversation: an avatar beside a column of header, bubbles and footer. `align="end"` mirrors it for the current user\'s own messages.',
      },
    },
  },
} satisfies Meta<typeof Message>;

export default meta;
type Story = StoryObj<typeof meta>;

const ANSWER =
  "Refunds reach the card in 3 to 5 working days. You'll get an email when it's sent.";

export const Default: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Message>
        <MessageAvatar>
          <Avatar>
            <AvatarFallback>AG</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Support agent</MessageHeader>
          <Bubble>
            <BubbleContent>
              I found order 4821. The card was charged twice on 30 November, so
              I can refund the second payment of €49.00.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble variant="default">
            <BubbleContent>Yes please, refund it.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const messages = canvasElement.querySelectorAll('[data-slot="message"]');
    await expect(messages).toHaveLength(2);
    await expect(messages[0]).toHaveAttribute("data-align", "start");
    await expect(messages[1]).toHaveAttribute("data-align", "end");
    // The current user's row is mirrored, so its bubble sits on the end side.
    const [first, second] = Array.from(
      canvasElement.querySelectorAll('[data-slot="bubble-content"]')
    ).map((el) => el.getBoundingClientRect());
    await expect(second.right).toBeGreaterThan(first.right);
  },
};

export const WithFooter: Story = {
  render: () => (
    <Message className="max-w-md">
      <MessageAvatar>
        <Avatar>
          <AvatarFallback>AG</AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageContent>
        <MessageHeader>
          Support agent <span className="font-normal">· 09:41</span>
        </MessageHeader>
        <Bubble>
          <BubbleContent>{ANSWER}</BubbleContent>
        </Bubble>
        <MessageFooter className="gap-0.5 px-1">
          <CopyButton
            aria-label="Copy message"
            size="icon-xs"
            value={ANSWER}
            variant="ghost"
          />
          <Button aria-label="Good answer" size="icon-xs" variant="ghost">
            <ThumbsUp />
          </Button>
          <Button aria-label="Bad answer" size="icon-xs" variant="ghost">
            <ThumbsDown />
          </Button>
          <Button aria-label="Regenerate" size="icon-xs" variant="ghost">
            <RotateCcw />
          </Button>
        </MessageFooter>
      </MessageContent>
    </Message>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: /regenerate/i })
    ).toBeInTheDocument();
    // With a footer, the avatar lifts to the bubble instead of the footer row.
    const avatar = canvasElement.querySelector('[data-slot="message-avatar"]');
    const bubble = canvasElement.querySelector('[data-slot="bubble-content"]');
    const avatarBottom = avatar?.getBoundingClientRect().bottom ?? 0;
    const bubbleBottom = bubble?.getBoundingClientRect().bottom ?? 0;
    await expect(Math.abs(avatarBottom - bubbleBottom)).toBeLessThan(1);
  },
};

export const Group: Story = {
  render: () => (
    <MessageGroup className="w-full max-w-md">
      <Message align="end">
        <MessageAvatar>
          <Avatar size="sm">
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <BubbleGroup>
            <Bubble variant="default">
              <BubbleContent>
                Hi, I was charged twice for one order.
              </BubbleContent>
            </Bubble>
            <Bubble variant="default">
              <BubbleContent>It's order 4821, from last Sunday.</BubbleContent>
            </Bubble>
          </BubbleGroup>
          <MessageFooter>Read 09:40</MessageFooter>
        </MessageContent>
      </Message>
    </MessageGroup>
  ),
  play: async ({ canvasElement }) => {
    // A text-only footer is shorter than a row of icon buttons; the avatar
    // must still line up with the last bubble, not drift by the difference.
    const avatar = canvasElement.querySelector('[data-slot="message-avatar"]');
    const bubbles = canvasElement.querySelectorAll(
      '[data-slot="bubble-content"]'
    );
    const last = bubbles.item(bubbles.length - 1);
    const avatarBottom = avatar?.getBoundingClientRect().bottom ?? 0;
    const bubbleBottom = last?.getBoundingClientRect().bottom ?? 0;
    await expect(Math.abs(avatarBottom - bubbleBottom)).toBeLessThan(1);
  },
};

export const Typing: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Message>
        <MessageAvatar>
          <Avatar size="sm">
            <AvatarFallback>OL</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageTyping aria-label="Oliver is typing" shimmer={false}>
            <MessageTypingDots />
          </MessageTyping>
        </MessageContent>
      </Message>
      <MessageTyping>
        <b>Oliver</b> is typing…
      </MessageTyping>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [dots, text] = canvas.getAllByRole("status");
    // Dots alone are named by aria-label; the dots themselves stay silent.
    await expect(dots).toHaveAccessibleName("Oliver is typing");
    await expect(
      dots.querySelector('[data-slot="message-typing-dots"]')
    ).toHaveAttribute("aria-hidden", "true");
    await expect(dots).not.toHaveClass("ks-shimmer");
    await expect(text).toHaveTextContent("Oliver is typing…");
    await expect(text).toHaveClass("ks-shimmer");
  },
};
