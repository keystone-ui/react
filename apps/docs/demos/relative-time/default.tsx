"use client";

import { RelativeTime } from "@keystoneui/react/relative-time";
import { useEffect, useState } from "react";

const DAY = 24 * 60 * 60 * 1000;

export default function RelativeTimeDefault() {
  const [lastActive, setLastActive] = useState<number | null>(null);
  useEffect(() => {
    // Set after mount: in your app the date comes from your data.
    setLastActive(Date.now() - 15 * DAY);
  }, []);
  return (
    <p className="text-muted-foreground text-sm">
      Last active{" "}
      <RelativeTime className="font-medium text-foreground" date={lastActive} />
    </p>
  );
}
