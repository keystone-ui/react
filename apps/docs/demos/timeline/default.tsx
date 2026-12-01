"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";

const events = [
  {
    action: "replied to",
    at: "2026-11-14",
    id: "e1",
    initials: "PS",
    subject: "Quarterly check-in",
    when: "2 weeks ago",
    who: "Priya Silva",
  },
  {
    action: "messaged Priya about",
    at: "2026-11-13",
    id: "e2",
    initials: "JM",
    subject: "Quarterly check-in",
    when: "2 weeks ago",
    who: "Jane Moore",
  },
  {
    action: "sent a $15,120 invoice",
    at: "2026-10-28",
    id: "e3",
    initials: "JM",
    subject: "INV-00013",
    when: "1 month ago",
    who: "Jane Moore",
  },
];

export default function TimelineDefault() {
  return (
    <Timeline aria-label="Activity" className="w-full max-w-xl">
      {events.map((event) => (
        <TimelineItem key={event.id}>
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
          <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
