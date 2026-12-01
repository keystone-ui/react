"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { RelativeTime } from "@keystoneui/react/relative-time";
import { useEffect, useState } from "react";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const EVENTS = [
  {
    id: 1,
    initials: "AM",
    who: "Ana Moreno",
    what: "approved the payout",
    ago: 20 * 1000,
  },
  {
    id: 2,
    initials: "JK",
    who: "Jonas Klein",
    what: "commented on the ticket",
    ago: 12 * MINUTE,
  },
  {
    id: 3,
    initials: "PS",
    who: "Priya Shah",
    what: "changed the limit",
    ago: 5 * HOUR,
  },
  {
    id: 4,
    initials: "LT",
    who: "Leo Tan",
    what: "opened the ticket",
    ago: 30 * HOUR,
  },
];

export default function RelativeTimeActivityFeed() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, []);
  return (
    <ul className="flex w-full max-w-sm flex-col gap-4">
      {EVENTS.map((event) => (
        <li className="flex items-start gap-3" key={event.id}>
          <Avatar size="sm">
            <AvatarFallback>{event.initials}</AvatarFallback>
          </Avatar>
          <p className="text-sm">
            <span className="font-medium">{event.who}</span> {event.what}
            <br />
            <RelativeTime
              className="text-muted-foreground text-xs"
              date={now === null ? null : now - event.ago}
              numeric="auto"
            />
          </p>
        </li>
      ))}
    </ul>
  );
}
