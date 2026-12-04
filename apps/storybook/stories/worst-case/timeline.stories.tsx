import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES, INITIALS, NAMES, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { expectNoOverlap } from "./geometry";

/**
 * Timeline in the default demo's composition (an avatar marker, a sentence,
 * a relative time), on a 320px phone, in a 280px sidebar, in RTL and at
 * 200% text.
 *
 * What Timeline renders, and where it comes from:
 *
 * | Value   | Source                                   | Limit                 |
 * | ------- | ---------------------------------------- | --------------------- |
 * | event   | `TimelineContent`: who, action, subject  | minmax(0,1fr) column  |
 * | marker  | `TimelineMarker` children                | 24px                  |
 * | time    | `TimelineTime` text, `dateTime`          | nowrap, auto column   |
 *
 * leads-01 writes "emailed {every recipient} about", so the worst subject is
 * an unbreakable email, a file name or a URL.
 */
const meta = {
  title: "Testing/Worst case/Timeline",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Event {
  action: string;
  initials: string;
  subject: string;
  when: string;
  who: string;
}

const DEMO: Event[] = [
  {
    who: "Priya Silva",
    initials: "PS",
    action: "replied to",
    subject: "Quarterly check-in",
    when: "2 weeks ago",
  },
  {
    who: "Jane Moore",
    initials: "JM",
    action: "sent a $15,120 invoice",
    subject: "INV-00013",
    when: "1 month ago",
  },
];

const WORST: Event[] = [
  {
    who: NAMES.withSuffix,
    initials: INITIALS.widest,
    action: `emailed ${EMAILS.long} about`,
    subject: "Quarterly check-in",
    when: "2 weeks ago",
  },
  {
    who: "Jane Moore",
    initials: "JM",
    action: "uploaded",
    subject: FILE_NAMES.camera,
    when: "11 months ago",
  },
  {
    who: "Jane Moore",
    initials: "JM",
    action: "shared",
    subject: URLS.long,
    when: "now",
  },
];

function Events({ events }: { events: Event[] }) {
  return (
    <Timeline aria-label="Activity">
      {events.map((event) => (
        <TimelineItem key={`${event.action}-${event.subject}`}>
          <TimelineMarker>
            <Avatar size="sm">
              <AvatarFallback className="text-[10px]">
                {event.initials}
              </AvatarFallback>
            </Avatar>
          </TimelineMarker>
          <TimelineContent>
            {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
            <a href="#activity">{event.subject}</a>
          </TimelineContent>
          <TimelineTime dateTime="2026-11-14">{event.when}</TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  );
}

/** No spill, and no event text painted under its time. */
async function expectEventsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const item of root.querySelectorAll('[data-slot="timeline-item"]')) {
      expectNoOverlap(
        item.querySelector('[data-slot="timeline-content"]') as Element,
        item.querySelector('[data-slot="timeline-time"]') as Element
      );
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Events events={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEventsHold(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Events events={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Events events={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Events events={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectEventsHold(canvasElement);
  },
};

/**
 * At 200% text the time goes under its event, so the event keeps the row:
 * its column is most of the item, not a few letters wide.
 */
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Events events={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEventsHold(canvasElement);
    const [root] = worstCaseRoots(canvasElement);
    const narrow = [
      ...root.querySelectorAll('[data-slot="timeline-item"]'),
    ].filter((item) => {
      const content = item.querySelector(
        '[data-slot="timeline-content"]'
      ) as Element;
      return (
        content.getBoundingClientRect().width <
        item.getBoundingClientRect().width * 0.6
      );
    });
    await expect(narrow).toHaveLength(0);
  },
};
