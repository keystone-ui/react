"use client";

import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@keystoneui/react/timeline";

const log = [
  {
    action: "signed in from",
    at: "09:42",
    detail: "Lisbon, Portugal",
    who: "Ada Okonkwo",
  },
  {
    action: "changed the role of",
    at: "09:31",
    detail: "Chen Wei",
    who: "Ada Okonkwo",
  },
  { action: "created an API key", at: "09:12", detail: "", who: "Bruno Silva" },
  {
    action: "exported",
    at: "08:57",
    detail: "Payments.csv",
    who: "Dana Fischer",
  },
];

export default function TimelineCompact() {
  return (
    <Timeline aria-label="Audit log" className="w-full max-w-xl" size="sm">
      {log.map((entry) => (
        <TimelineItem key={entry.at}>
          <TimelineMarker />
          <TimelineContent>
            {entry.who} <TimelineAction>{entry.action}</TimelineAction>{" "}
            {entry.detail}
          </TimelineContent>
          <TimelineTime dateTime={`2026-11-29T${entry.at}`}>
            {entry.at}
          </TimelineTime>
        </TimelineItem>
      ))}
    </Timeline>
  );
}
