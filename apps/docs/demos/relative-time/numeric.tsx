"use client";

import { RelativeTime } from "@keystoneui/react/relative-time";
import { useEffect, useState } from "react";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const AGO = [3 * HOUR, DAY, 7 * DAY, 40 * DAY, 400 * DAY];

export default function RelativeTimeNumeric() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, []);
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
      <span className="font-medium">numeric="always"</span>
      <span className="font-medium">numeric="auto"</span>
      {AGO.map((ms) => {
        const date = now === null ? null : now - ms;
        return [
          <RelativeTime date={date} key={`always-${ms}`} />,
          <RelativeTime date={date} key={`auto-${ms}`} numeric="auto" />,
        ];
      })}
    </div>
  );
}
