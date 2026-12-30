"use client";

import { ViewSwitcher } from "@keystoneui/react/view-switcher";
import { useState } from "react";

const items = [
  { value: "open", label: "Open", count: 26 },
  { value: "mine", label: "My leads", count: 6 },
  { value: "won", label: "Won", count: 4 },
  { value: "lost", label: "Lost", count: 2 },
  { value: "all", label: "All", count: 32 },
];

export default function ViewSwitcherOverflow() {
  const [view, setView] = useState("open");
  return (
    <ViewSwitcher
      className="w-full max-w-72"
      arrows="always"
      aria-label="Saved views"
      items={items}
      value={view}
      onValueChange={setView}
    />
  );
}
