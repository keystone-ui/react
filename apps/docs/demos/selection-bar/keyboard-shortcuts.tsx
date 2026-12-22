"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
} from "@keystoneui/react/selection-bar";
import { useEffect, useState } from "react";

const LABELS = ["Billing", "Bug", "Feature request", "Follow up"];

export default function SelectionBarKeyboardShortcuts() {
  const [count, setCount] = useState(3);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const open = count > 0;
  const clear = () => setCount(0);

  // The bar shows the hints; the page binds the keys. Skip typing targets
  // and modified keys so the shortcuts never fight a text field.
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest("input, textarea, select, [contenteditable=true]")
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "e" || key === "u") {
        event.preventDefault();
        setCount(0);
      } else if (key === "l") {
        event.preventDefault();
        setLabelsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="flex min-h-[220px] w-full flex-col items-center justify-end gap-4 pb-4">
      {open ? null : (
        <button
          className="cursor-pointer rounded-md border border-border bg-background px-2 py-1 text-xs hover:bg-accent"
          onClick={() => setCount(3)}
          type="button"
        >
          Select 3 messages
        </button>
      )}
      <SelectionBar onClear={clear} open={open} position="inline">
        <SelectionBarGroup>
          <SelectionBarLabel>{count} selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton onClick={clear} shortcut="E">
          Archive
        </SelectionBarButton>
        <SelectionBarButton onClick={clear} shortcut="U">
          Mark read
        </SelectionBarButton>
        <DropdownMenu onOpenChange={setLabelsOpen} open={labelsOpen}>
          <DropdownMenuTrigger render={<SelectionBarButton shortcut="L" />}>
            Label…
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top">
            <DropdownMenuGroup>
              {LABELS.map((label) => (
                <DropdownMenuItem key={label} onClick={clear}>
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <SelectionBarClose />
      </SelectionBar>
    </div>
  );
}
