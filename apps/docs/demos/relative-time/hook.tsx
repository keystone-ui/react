"use client";

import { Badge } from "@keystoneui/react/badge";
import { useRelativeTime } from "@keystoneui/react/relative-time";
import { useEffect, useState } from "react";

export default function RelativeTimeHook() {
  const [lastSeen, setLastSeen] = useState<number | null>(null);
  useEffect(() => {
    setLastSeen(Date.now() - 30 * 1000);
  }, []);
  // Online while the last activity is under five minutes old.
  const { isPending, unit, value } = useRelativeTime({ date: lastSeen });
  const online =
    !isPending && (unit === "second" || (unit === "minute" && value > -5));
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-medium">Ana Moreno</span>
      {!isPending && (
        <Badge variant={online ? "success" : "secondary"}>
          {online ? "Online" : "Away"}
        </Badge>
      )}
    </div>
  );
}
