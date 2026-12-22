"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";

export default function SegmentedControlSizes() {
  return (
    <div className="flex flex-col items-center gap-4">
      {(["sm", "default", "lg"] as const).map((size) => (
        <SegmentedControl
          aria-label={`Range (${size})`}
          defaultValue="7d"
          key={size}
          size={size}
        >
          <SegmentedControlItem value="1d">1D</SegmentedControlItem>
          <SegmentedControlItem value="7d">7D</SegmentedControlItem>
          <SegmentedControlItem value="1m">1M</SegmentedControlItem>
          <SegmentedControlItem value="1y">1Y</SegmentedControlItem>
        </SegmentedControl>
      ))}
    </div>
  );
}
