"use client";

import {
  BarChart3Icon,
  Building2Icon,
  CheckSquareIcon,
  HomeIcon,
  InboxIcon,
  type LucideIcon,
  RotateCcwIcon,
  TargetIcon,
  ZapIcon,
} from "lucide-react";
import { SettingsPageHeader, settingsRowId } from "@/components/settings-parts";
import { Button } from "@/components/ui/button";
import {
  SortableHandle,
  SortableItem,
  SortableList,
} from "@/components/ui/sortable-list";
import { Switch } from "@/components/ui/switch";
import {
  type SidebarItem,
  type SidebarSettings,
  setSidebarItemShown,
  sidebarIsDefault,
  visibleSidebarItems,
} from "@/components/workflow-model";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  automations: ZapIcon,
  customers: Building2Icon,
  home: HomeIcon,
  inbox: InboxIcon,
  leads: TargetIcon,
  reports: BarChart3Icon,
  tasks: CheckSquareIcon,
};

export function SidebarPage({
  defaults,
  description,
  items,
  onChange,
  settings,
}: {
  defaults: SidebarSettings;
  description: string;
  items: readonly SidebarItem[];
  onChange: (settings: SidebarSettings) => void;
  settings: SidebarSettings;
}) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const visible = visibleSidebarItems(items, settings);

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Sidebar" />

      <section
        aria-labelledby="sidebar-pages-title"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("sidebar-pages")}
      >
        <div className="flex min-h-8 items-center justify-between gap-3">
          <h2 className="font-medium" id="sidebar-pages-title">
            Pages{" "}
            <span className="text-muted-foreground tabular-nums">
              {visible.length} of {items.length} shown
            </span>
          </h2>
          <Button
            disabled={sidebarIsDefault(settings, defaults)}
            onClick={() => onChange(defaults)}
            size="sm"
            variant="outline"
          >
            <RotateCcwIcon />
            Reset to default
          </Button>
        </div>

        <div className="grid items-start gap-4 md:grid-cols-[1fr_14rem]">
          <SortableList
            aria-labelledby="sidebar-pages-title"
            className="rounded-xl border border-border-muted bg-card"
            getItemLabel={(id) => byId.get(id)?.label ?? id}
            onValueChange={(order) => onChange({ ...settings, order })}
            value={settings.order}
          >
            {settings.order.map((id) => {
              const item = byId.get(id);
              if (!item) {
                return null;
              }
              const Icon = ICONS[id] ?? HomeIcon;
              const shown = item.required || !settings.hidden.includes(id);
              const switchId = `sidebar-item-${id}`;
              return (
                <SortableItem
                  className="flex items-center gap-3 border-border-muted not-last:border-b bg-card px-3 py-2.5 first:rounded-t-xl last:rounded-b-xl data-dragging:rounded-lg data-dragging:shadow-md"
                  id={id}
                  key={id}
                >
                  <SortableHandle aria-label={`Reorder ${item.label}`} />
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0",
                      shown ? "text-foreground" : "text-muted-foreground"
                    )}
                  />
                  <label
                    className={cn(
                      "flex min-w-0 flex-1 flex-col text-sm",
                      !shown && "text-muted-foreground"
                    )}
                    htmlFor={switchId}
                  >
                    <span className="truncate font-medium">{item.label}</span>
                    {item.required ? (
                      <span className="text-muted-foreground text-xs">
                        Always shown
                      </span>
                    ) : null}
                  </label>
                  <Switch
                    checked={shown}
                    disabled={item.required}
                    id={switchId}
                    onCheckedChange={(on) =>
                      onChange(setSidebarItemShown(items, settings, id, on))
                    }
                  />
                </SortableItem>
              );
            })}
          </SortableList>

          <SidebarPreview items={visible} />
        </div>
      </section>
    </div>
  );
}

/** What the sidebar will show, in order, as the list changes. */
function SidebarPreview({ items }: { items: readonly SidebarItem[] }) {
  return (
    <figure className="hidden flex-col gap-2 md:flex">
      <figcaption className="text-muted-foreground text-xs">Preview</figcaption>
      <div
        aria-hidden="true"
        className="flex flex-col gap-0.5 rounded-xl border border-border-muted bg-muted/40 p-2"
      >
        {items.map((item, index) => {
          const Icon = ICONS[item.id] ?? HomeIcon;
          return (
            <div
              className={cn(
                "flex h-8 items-center gap-2 rounded-md px-2 text-sm",
                index === 0 ? "bg-background font-medium shadow-xs" : ""
              )}
              key={item.id}
            >
              <Icon className="size-4 text-muted-foreground" />
              <span className="truncate">{item.label}</span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
