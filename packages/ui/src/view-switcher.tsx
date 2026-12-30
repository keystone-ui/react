"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { Button } from "./button";
import { Reel, type ReelProps } from "./reel";

interface ViewSwitcherItem<Value extends string = string> {
  /** Pass a formatted string to use your list's number format. */
  count?: number | string;
  disabled?: boolean;
  /** Decorative content before the label. */
  icon?: ReactNode;
  label: string;
  /** Stable and unique within this group. */
  value: Value;
}

interface ViewSwitcherProps<Value extends string = string>
  extends Pick<ReelProps, "arrows" | "className"> {
  /** Accessible name of the button group. */
  "aria-label"?: string;
  items: readonly ViewSwitcherItem<Value>[];
  onValueChange: (value: Value) => void;
  value: Value;
}

function moveFocus(event: KeyboardEvent<HTMLButtonElement>) {
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
  ) {
    return;
  }
  const button = event.currentTarget;
  const group = button.parentElement;
  if (!group) {
    return;
  }
  const enabled = Array.from(
    group.querySelectorAll<HTMLButtonElement>(":scope > button:enabled")
  );
  const index = enabled.indexOf(button);
  if (index < 0) {
    return;
  }
  event.preventDefault();
  const rtl = getComputedStyle(group).direction === "rtl";
  const step = (event.key === "ArrowRight") === rtl ? -1 : 1;
  enabled[(index + step + enabled.length) % enabled.length].focus();
}

/** Switch between views of the same list. The parent owns selection and counts. */
function ViewSwitcher<Value extends string>({
  "aria-label": label = "Views",
  arrows,
  className,
  items,
  value,
  onValueChange,
}: ViewSwitcherProps<Value>) {
  return (
    <Reel arrows={arrows} className={className}>
      <div
        aria-label={label}
        className="flex w-max gap-1"
        data-slot="view-switcher"
        role="group"
      >
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <Button
              aria-label={
                item.count == null ? item.label : `${item.label} ${item.count}`
              }
              aria-pressed={selected}
              data-selected={selected ? "" : undefined}
              data-slot="view-switcher-item"
              disabled={item.disabled}
              key={item.value}
              onClick={() => {
                if (!selected) {
                  onValueChange(item.value);
                }
              }}
              onKeyDown={moveFocus}
              size="sm"
              type="button"
              variant={selected ? "secondary" : "ghost"}
            >
              {item.icon}
              {item.label}
              {item.count != null && (
                <span
                  className="text-muted-foreground tabular-nums"
                  data-slot="view-switcher-count"
                >
                  {" "}
                  {item.count}
                </span>
              )}
            </Button>
          );
        })}
      </div>
    </Reel>
  );
}

export type { ViewSwitcherItem, ViewSwitcherProps };
export { ViewSwitcher };
