"use client";

import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";

const CHANNELS = ["Email", "Slack", "SMS", "Push"];

export default function ToggleGroupWithIndicator() {
  return (
    <ToggleGroup
      aria-label="Notify me by"
      defaultValue={["Email", "Slack"]}
      indicator="check"
      multiple
      size="sm"
      spacing={1}
      variant="outline"
    >
      {CHANNELS.map((channel) => (
        <ToggleGroupItem key={channel} value={channel}>
          {channel}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
