"use client";

import { RelativeTime } from "@keystoneui/react/relative-time";
import { useEffect, useState } from "react";

const DAY = 24 * 60 * 60 * 1000;

export default function RelativeTimeFuture() {
  const [renewsAt, setRenewsAt] = useState<number | null>(null);
  useEffect(() => {
    setRenewsAt(Date.now() + 3 * DAY + 60 * 60 * 1000);
  }, []);
  return (
    <p className="text-sm">
      Your plan renews <RelativeTime date={renewsAt} />.
    </p>
  );
}
