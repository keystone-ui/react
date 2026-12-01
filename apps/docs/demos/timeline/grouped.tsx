"use client";

import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";

const groups = [
  {
    events: [
      {
        action: "replied to",
        at: "2026-11-14",
        object: "Quarterly check-in",
        when: "2 weeks ago",
        who: "Priya Silva",
      },
      {
        action: "messaged Priya about",
        at: "2026-11-13",
        object: "Quarterly check-in",
        when: "2 weeks ago",
        who: "Jane Moore",
      },
    ],
    label: "Earlier this month",
  },
  {
    events: [
      {
        action: "paid $15,120 for",
        at: "2026-09-30",
        object: "INV-00013",
        when: "2 months ago",
        who: "Northwind Freight",
      },
      {
        action: "started contract",
        at: "2026-09-12",
        object: "CT-1007",
        when: "2 months ago",
        who: "Jane Moore",
      },
    ],
    label: "September",
  },
];

export default function TimelineGrouped() {
  return (
    <Timeline aria-label="Activity" className="w-full max-w-xl">
      {groups.map((group) => (
        <TimelineGroup key={group.label} label={group.label}>
          {group.events.map((event) => (
            <TimelineItem key={`${event.at}-${event.who}`}>
              <TimelineMarker />
              <TimelineContent>
                {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
                <a href="#activity">{event.object}</a>
              </TimelineContent>
              <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
            </TimelineItem>
          ))}
        </TimelineGroup>
      ))}
    </Timeline>
  );
}
