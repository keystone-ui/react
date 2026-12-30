"use client";

import { ViewSwitcher } from "@keystoneui/react/view-switcher";
import { Star } from "lucide-react";
import { useState } from "react";

const items = [
  { value: "open", label: "Open", count: 26 },
  { value: "starred", label: "Starred", icon: <Star aria-hidden />, count: 0 },
  { value: "archived", label: "Archived", disabled: true },
];

export default function ViewSwitcherIcons() {
  const [view, setView] = useState("open");
  return (
    <ViewSwitcher
      aria-label="Saved views"
      items={items}
      value={view}
      onValueChange={setView}
    />
  );
}
