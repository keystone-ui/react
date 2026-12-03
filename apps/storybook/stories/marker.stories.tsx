import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Message, MessageContent } from "@keystoneui/react/message";
import { Spinner } from "@keystoneui/react/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bot, Search, UserRound } from "lucide-react";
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
