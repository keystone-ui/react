import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/MessageScroller",
  component: MessageScroller,
  parameters: {
    docs: {
      description: {
        component:
          "The scrolling log of a conversation: opens at the latest message, follows a streaming reply while the reader is at the bottom, keeps their place when history is prepended, and offers a jump-to-latest button.",
      },
    },
  },
} satisfies Meta<typeof MessageScroller>;

export default meta;
type Story = StoryObj<typeof meta>;

interface Line {
  id: number;
  text: string;
}

function lines(from: number, count: number): Line[] {
  return Array.from({ length: count }, (_, index) => ({
    id: from + index,
    text: `Message ${from + index}, long enough to wrap onto a second line in a narrow frame.`,
  }));
}

function Thread({ items }: { items: Line[] }) {
  return items.map((line) => (
    <MessageScrollerItem key={line.id} messageId={String(line.id)}>
      <Message align={line.id % 2 === 0 ? "end" : "start"}>
        <MessageContent>
          <Bubble variant={line.id % 2 === 0 ? "default" : "muted"}>
            <BubbleContent>{line.text}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  ));
}

function viewportOf(canvasElement: HTMLElement) {
  const viewport = canvasElement.querySelector<HTMLElement>(
    '[data-slot="message-scroller-viewport"]'
  );
  if (!viewport) {
    throw new Error("viewport not rendered");
  }
  return viewport;
}

function distanceFromBottom(viewport: HTMLElement) {
  return viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
}

export const Default: Story = {
  render: () => (
    <MessageScrollerProvider>
      <MessageScroller className="h-72 w-80 rounded-xl border">
        <MessageScrollerViewport>
          <MessageScrollerContent className="p-4">
            <Thread items={lines(1, 12)} />
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = viewportOf(canvasElement);
    const jump = canvasElement.querySelector<HTMLButtonElement>(
      '[data-slot="message-scroller-button"]'
    );

    await expect(viewport).toHaveAttribute("role", "region");
    await expect(viewport).toHaveAccessibleName("Messages");
    await expect(canvas.getByRole("log")).toBeInTheDocument();

    // Opens at the latest message, with the jump button hidden and inert.
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));
    await expect(jump).toHaveAttribute("data-active", "false");
    await expect(jump).toHaveAttribute("inert");
    // It leaves at two thirds of its enter, and its hover and press fills
    // still ease, as every Button's do.
    const style = () => getComputedStyle(jump as HTMLButtonElement);
    await expect(style().transitionDuration).toBe("0.12s");
    await expect(style().transitionProperty).toContain("background-color");

    // Scrolling up reveals the button.
    viewport.scrollTop = 0;
    viewport.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(jump).toHaveAttribute("data-active", "true"));
    await expect(jump).not.toHaveAttribute("inert");
    await expect(style().transitionDuration).toBe("0.18s");
    await expect(jump).toHaveAccessibleName("Scroll to latest message");

    // It takes the reader back to the latest message.
    if (jump) {
      await userEvent.click(jump);
    }
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2), {
      timeout: 3000,
    });
    await waitFor(() => expect(jump).toHaveAttribute("data-active", "false"));
  },
};

function FollowingThread() {
  const [items, setItems] = useState(() => lines(1, 8));
  return (
    <div className="flex flex-col gap-3">
      <MessageScrollerProvider autoScroll>
        <MessageScroller className="h-72 w-80 rounded-xl border">
          <MessageScrollerViewport>
            <MessageScrollerContent className="p-4">
              <Thread items={items} />
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <Button
        onClick={() =>
          setItems((current) => [...current, ...lines(current.length + 1, 1)])
        }
        size="sm"
        variant="outline"
      >
        Add a message
      </Button>
    </div>
  );
}

export const FollowsNewMessages: Story = {
  render: () => <FollowingThread />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = viewportOf(canvasElement);
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));

    // At the bottom, a new message keeps the view pinned to it.
    await userEvent.click(
      canvas.getByRole("button", { name: "Add a message" })
    );
    await waitFor(() =>
      expect(canvas.getByText(/^Message 9,/)).toBeInTheDocument()
    );
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));

    // Once the reader scrolls up, new messages no longer pull them down.
    viewport.dispatchEvent(
      new WheelEvent("wheel", { bubbles: true, deltaY: -400 })
    );
    viewport.scrollTop = 0;
    viewport.dispatchEvent(new Event("scroll"));
    await userEvent.click(
      canvas.getByRole("button", { name: "Add a message" })
    );
    await waitFor(() =>
      expect(canvas.getByText(/^Message 10,/)).toBeInTheDocument()
    );
    await expect(viewport.scrollTop).toBeLessThan(2);
  },
};

function HistoryThread() {
  const [items, setItems] = useState(() => lines(21, 10));
  return (
    <div className="flex flex-col gap-3">
      <Button
        onClick={() =>
          setItems((current) => [...lines(current[0].id - 10, 10), ...current])
        }
        size="sm"
        variant="outline"
      >
        Load earlier
      </Button>
      <MessageScrollerProvider>
        <MessageScroller className="h-72 w-80 rounded-xl border">
          {/* Chromium's own scroll anchoring would hide a regression; Safari has
              none, so switch it off to test the scroller's restore. */}
          <MessageScrollerViewport className="[overflow-anchor:none]">
            <MessageScrollerContent className="p-4">
              <Thread items={items} />
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  );
}

export const KeepsPlaceOnPrepend: Story = {
  render: () => <HistoryThread />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = viewportOf(canvasElement);
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));

    const offsetOf = (id: string) => {
      const item = canvasElement.querySelector(`[data-message-id="${id}"]`);
      return (
        (item?.getBoundingClientRect().top ?? 0) -
        viewport.getBoundingClientRect().top
      );
    };
    // Let the opening scroll settle over a few frames (as upstream's browser
    // test does) so the scroller has captured the row the reader is on.
    await new Promise((resolve) => setTimeout(resolve, 250));
    const before = offsetOf("30");

    await userEvent.click(canvas.getByRole("button", { name: "Load earlier" }));
    await waitFor(() =>
      expect(canvas.getByText(/^Message 11,/)).toBeInTheDocument()
    );
    // The message the reader was looking at stays where it was.
    await waitFor(() =>
      expect(Math.abs(offsetOf("30") - before)).toBeLessThan(2)
    );
  },
};
