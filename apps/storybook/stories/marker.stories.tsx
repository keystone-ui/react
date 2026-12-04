import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Message, MessageContent } from "@keystoneui/react/message";
import { Spinner } from "@keystoneui/react/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bot, History, Search, UserRound } from "lucide-react";
import { expect, within } from "storybook/test";

const meta = {
  title: "Components/Marker",
  component: Marker,
  parameters: {
    docs: {
      description: {
        component:
          "A note between the messages of a thread: a day divider, an event or a live status.",
      },
    },
  },
} satisfies Meta<typeof Marker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
      <Message align="end">
        <MessageContent>
          <Bubble variant="default">
            <BubbleContent>
              My parcel says delivered but it isn't here.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Marker variant="separator">
        <MarkerIcon>
          <UserRound />
        </MarkerIcon>
        <MarkerContent>Handed to a person</MarkerContent>
      </Marker>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const markers = canvasElement.querySelectorAll('[data-slot="marker"]');
    await expect(markers).toHaveLength(2);
    // A plain note, not a landmark or live region.
    await expect(markers[0]).not.toHaveAttribute("role");
    await expect(
      canvasElement.querySelector('[data-slot="marker-icon"]')
    ).toHaveAttribute("aria-hidden", "true");
  },
};

export const Variants: Story = {
  render: () => (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker>
        <MarkerContent>
          A default marker for a note in the thread.
        </MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerContent>Yesterday</MarkerContent>
      </Marker>
      <Marker variant="border">
        <MarkerContent>A border marker closes off a section.</MarkerContent>
      </Marker>
    </div>
  ),
};

/**
 * Regression: a separator's content could not shrink, so a label wider than
 * the row pushed the row, and the page, sideways instead of wrapping.
 */
export const SeparatorLongContent: Story = {
  render: () => (
    <div className="flex w-60 flex-col gap-6">
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
      <Marker variant="separator">
        <MarkerIcon>
          <History />
        </MarkerIcon>
        <MarkerContent className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>Checkpoint: Button renamed</span>
          <Button size="xs" variant="outline">
            Restore checkpoint
          </Button>
        </MarkerContent>
      </Marker>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [short, long] = canvasElement.querySelectorAll<HTMLElement>(
      '[data-slot="marker"]'
    );
    // Neither row is wider than its box: [short, long] overflow, in px.
    await expect(
      [short, long].map((marker) => marker.scrollWidth - marker.clientWidth)
    ).toEqual([0, 0]);

    // The long content wraps inside its row.
    const row = long.getBoundingClientRect();
    const content = long
      .querySelector('[data-slot="marker-content"]')
      ?.getBoundingClientRect();
    await expect(content?.left).toBeGreaterThanOrEqual(row.left - 1);
    await expect(content?.right).toBeLessThanOrEqual(row.right + 1);

    // Content that fits keeps both rules beside it.
    const rules = ["::before", "::after"].map((side) =>
      Number.parseFloat(getComputedStyle(short, side).width)
    );
    await expect(Math.min(...rules)).toBeGreaterThan(40);
  },
};

export const WithIcon: Story = {
  render: () => (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Marker>
        <MarkerIcon>
          <Bot />
        </MarkerIcon>
        <MarkerContent>Agent joined the conversation</MarkerContent>
      </Marker>
      <Marker>
        <MarkerIcon>
          <Search />
        </MarkerIcon>
        <MarkerContent>Looked up order 4821</MarkerContent>
      </Marker>
    </div>
  ),
};

export const Status: Story = {
  render: () => (
    <Marker className="max-w-sm" role="status">
      <MarkerIcon>
        <Spinner />
      </MarkerIcon>
      <MarkerContent className="ks-shimmer">Thinking</MarkerContent>
    </Marker>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The marker is the live region; the spinner's own status is hidden.
    await expect(canvas.getByRole("status")).toHaveTextContent("Thinking");
  },
};
