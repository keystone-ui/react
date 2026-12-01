import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Plus as CreatedIcon,
  CircleDot as StageIcon,
  CircleCheck as WonIcon,
} from "lucide-react";
import { expect } from "storybook/test";

const meta = {
  title: "Components/Timeline",
  component: Timeline,
  parameters: {
    docs: {
      description: {
        component:
          "An ordered list of events: an activity feed, a record's history, an audit log. A line joins each marker to the next within a list.",
      },
    },
  },
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof Timeline>;

const EVENTS = [
  {
    action: "replied to",
    at: "2026-11-14",
    initials: "PS",
    object: "Quarterly check-in",
    when: "2 weeks ago",
    who: "Priya Silva",
  },
  {
    action: "messaged Priya about",
    at: "2026-11-13",
    initials: "JM",
    object: "Quarterly check-in",
    when: "2 weeks ago",
    who: "Jane Moore",
  },
  {
    action: "sent a $15,120 invoice",
    at: "2026-10-28",
    initials: "JM",
    object: "INV-00013",
    when: "1 month ago",
    who: "Jane Moore",
  },
];

function Feed({ size }: { size?: "default" | "sm" }) {
  return (
    <Timeline aria-label="Activity" className="max-w-xl" size={size}>
      {EVENTS.map((event) => (
        <TimelineItem key={event.at + event.who}>
          <TimelineMarker>
            {size === "sm" ? null : (
              <Avatar size="sm">
                <AvatarFallback className="text-[10px]">
                  {event.initials}
                </AvatarFallback>
              </Avatar>
            )}
          </TimelineMarker>
          <TimelineContent>
            {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
            <a href="#activity">{event.object}</a>
          </TimelineContent>
          <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  );
}

/**
 * Each item is one rung tall, and each connector runs from 4px below its
 * marker to 4px above the next marker; the last item has none.
 */
async function expectRhythm(
  canvasElement: HTMLElement,
  { row, marker }: { row: number; marker: number }
) {
  const items = [
    ...canvasElement.querySelectorAll<HTMLElement>("[data-slot=timeline-item]"),
  ];
  const markers = items.map((item) => {
    const box = item
      .querySelector("[data-slot=timeline-marker]")
      ?.getBoundingClientRect();
    if (!box) {
      throw new Error("item without a marker");
    }
    return box;
  });
  const connectors = items.map((item) =>
    item.querySelector("[data-slot=timeline-connector]")
  );
  const measured = items.map((item, index) => {
    const line = connectors[index]?.getBoundingClientRect();
    const next = markers[index + 1];
    return {
      height: item.getBoundingClientRect().height,
      marker: markers[index].height,
      // Gaps above and below the line, or null for the last item's
      // hidden one.
      gaps:
        next && line && line.height > 0
          ? [
              Math.round(line.top - markers[index].bottom),
              Math.round(next.top - line.bottom),
            ]
          : null,
    };
  });
  await expect(measured).toEqual(
    items.map((_, index) => ({
      height: row,
      marker,
      gaps: index < items.length - 1 ? [4, 4] : null,
    }))
  );
}

export const Default: Story = {
  render: () => <Feed />,
  play: async ({ canvasElement }) => {
    await expectRhythm(canvasElement, { marker: 24, row: 40 });
  },
};

export const Compact: Story = {
  render: () => <Feed size="sm" />,
  play: async ({ canvasElement }) => {
    await expectRhythm(canvasElement, { marker: 20, row: 32 });
  },
};

export const Grouped: Story = {
  render: () => (
    <Timeline aria-label="Activity" className="max-w-xl">
      <TimelineGroup label="Earlier this month">
        {EVENTS.slice(0, 2).map((event) => (
          <TimelineItem key={event.at + event.who}>
            <TimelineMarker />
            <TimelineContent>
              {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
              <a href="#activity">{event.object}</a>
            </TimelineContent>
            <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
          </TimelineItem>
        ))}
      </TimelineGroup>
      <TimelineGroup label="October">
        {EVENTS.slice(2).map((event) => (
          <TimelineItem key={event.at + event.who}>
            <TimelineMarker />
            <TimelineContent>
              {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
              <a href="#activity">{event.object}</a>
            </TimelineContent>
            <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
          </TimelineItem>
        ))}
      </TimelineGroup>
    </Timeline>
  ),
  play: async ({ canvasElement }) => {
    // The line never crosses a group heading: each group's last item has
    // none, so two groups of 2 and 1 show exactly one line.
    const visible = [
      ...canvasElement.querySelectorAll<HTMLElement>(
        "[data-slot=timeline-connector]"
      ),
    ].filter((line) => line.getBoundingClientRect().height > 0);
    await expect(visible).toHaveLength(1);
  },
};

export const WithIcons: Story = {
  name: "With Icons",
  render: () => (
    <Timeline aria-label="Stage history" className="max-w-xl">
      {[
        { icon: WonIcon, stage: "Won", when: "Nov 28", who: "Dana Fischer" },
        {
          icon: StageIcon,
          stage: "Negotiation",
          when: "Nov 11",
          who: "Dana Fischer",
        },
        { icon: CreatedIcon, stage: "New", when: "Oct 24", who: "Chen Wei" },
      ].map((event) => (
        <TimelineItem key={event.when}>
          <TimelineMarker>
            <event.icon />
          </TimelineMarker>
          <TimelineContent>
            {event.who} <TimelineAction>moved it to</TimelineAction>{" "}
            {event.stage}
          </TimelineContent>
          <TimelineTime>{event.when}</TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  ),
};
