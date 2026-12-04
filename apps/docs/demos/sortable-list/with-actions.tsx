"use client";

import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@keystoneui/react/sortable-list";
import { Switch } from "@keystoneui/react/switch";
import {
  Inbox as InboxIcon,
  LayoutDashboard as LayoutDashboardIcon,
  type LucideIcon,
  Users as UsersIcon,
  Zap as ZapIcon,
} from "lucide-react";
import { useState } from "react";

const PAGES: Record<string, { icon: LucideIcon; label: string }> = {
  home: { icon: LayoutDashboardIcon, label: "Home" },
  inbox: { icon: InboxIcon, label: "Inbox" },
  people: { icon: UsersIcon, label: "People" },
  automations: { icon: ZapIcon, label: "Automations" },
};

export default function SortableListWithActions() {
  const [order, setOrder] = useState(Object.keys(PAGES));
  const [shown, setShown] = useState<string[]>(["home", "inbox", "people"]);
  return (
    <SortableList
      aria-label="Sidebar pages"
      className="w-full max-w-sm rounded-xl border border-border-muted bg-card"
      getItemLabel={(id) => PAGES[id]?.label ?? id}
      onValueChange={setOrder}
      value={order}
    >
      {order.map((id) => {
        const page = PAGES[id];
        if (!page) {
          return null;
        }
        const Icon = page.icon;
        const switchId = `sidebar-page-${id}`;
        return (
          <SortableItem
            className="flex items-center gap-2 border-border-muted not-last:border-b bg-card px-2 py-2 text-sm first:rounded-t-xl last:rounded-b-xl data-dragging:rounded-lg data-dragging:shadow-md"
            id={id}
            key={id}
          >
            <SortableHandle aria-label={`Reorder ${page.label}`} />
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
            <label className="wrap-anywhere min-w-0 flex-1" htmlFor={switchId}>
              {page.label}
            </label>
            {/* Controls inside an item keep working: only the handle drags. */}
            <Switch
              checked={shown.includes(id)}
              id={switchId}
              onCheckedChange={(on) =>
                setShown((prev) =>
                  on ? [...prev, id] : prev.filter((p) => p !== id)
                )
              }
            />
          </SortableItem>
        );
      })}
    </SortableList>
  );
}
