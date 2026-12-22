"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";
import { useId, useState } from "react";

export default function SegmentedControlControlled() {
  const descriptionId = useId();
  const [mode, setMode] = useState("private");
  return (
    <div className="flex w-80 max-w-full flex-col gap-3 text-center">
      <SegmentedControl
        aria-label="Answer mode"
        aria-describedby={descriptionId}
        className="w-full"
        onValueChange={setMode}
        value={mode}
      >
        <SegmentedControlItem value="private">
          Private buttons
        </SegmentedControlItem>
        <SegmentedControlItem value="poll">Native poll</SegmentedControlItem>
      </SegmentedControl>
      <p className="text-muted-foreground text-sm" id={descriptionId}>
        {mode === "private"
          ? "Players answer in private."
          : "Players vote in a poll."}
      </p>
    </div>
  );
}
