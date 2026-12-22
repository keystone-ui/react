"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";

export default function SegmentedControlPill() {
  return (
    <SegmentedControl
      aria-label="Quiz mode"
      defaultValue="private"
      shape="pill"
    >
      <SegmentedControlItem value="private">Private quiz</SegmentedControlItem>
      <SegmentedControlItem value="simultaneous">
        Simultaneous
      </SegmentedControlItem>
      <SegmentedControlItem value="live">Live trivia</SegmentedControlItem>
    </SegmentedControl>
  );
}
