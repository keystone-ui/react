"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";

export default function SegmentedControlDisabled() {
  return (
    <SegmentedControl aria-label="Export format" defaultValue="csv">
      <SegmentedControlItem value="csv">CSV</SegmentedControlItem>
      <SegmentedControlItem disabled value="xlsx">
        XLSX
      </SegmentedControlItem>
      <SegmentedControlItem value="json">JSON</SegmentedControlItem>
    </SegmentedControl>
  );
}
