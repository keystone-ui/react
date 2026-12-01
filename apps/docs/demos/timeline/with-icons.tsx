"use client";

import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";
import {
  Plus as CreatedIcon,
  CircleDot as StageIcon,
  CircleCheck as WonIcon,
} from "lucide-react";

const history = [
  {
    action: "moved it to",
    at: "2026-11-28",
    icon: WonIcon,
    stage: "Won",
    when: "Nov 28",
    who: "Dana Fischer",
  },
  {
    action: "moved it to",
    at: "2026-11-11",
    icon: StageIcon,
    stage: "Negotiation",
    when: "Nov 11",
    who: "Dana Fischer",
  },
  {
    action: "created the lead in",
    at: "2026-10-24",
    icon: CreatedIcon,
    stage: "New",
    when: "Oct 24",
    who: "Chen Wei",
  },
];

export default function TimelineWithIcons() {
  return (
    <Timeline aria-label="Stage history" className="w-full max-w-xl">
      {history.map((event) => (
        <TimelineItem key={event.at}>
          <TimelineMarker>
            <event.icon />
          </TimelineMarker>
          <TimelineContent>
            {event.who} <TimelineAction>{event.action}</TimelineAction>{" "}
            {event.stage}
          </TimelineContent>
          <TimelineTime dateTime={event.at}>{event.when}</TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
