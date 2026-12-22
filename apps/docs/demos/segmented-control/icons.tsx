"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@keystoneui/react/segmented-control";
import { Columns3, LayoutGrid, List } from "lucide-react";

export default function SegmentedControlIcons() {
  return (
    <SegmentedControl aria-label="Project layout" defaultValue="list">
      <SegmentedControlItem aria-label="List" value="list">
        <List />
      </SegmentedControlItem>
      <SegmentedControlItem aria-label="Grid" value="grid">
        <LayoutGrid />
      </SegmentedControlItem>
      <SegmentedControlItem aria-label="Board" value="board">
        <Columns3 />
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
