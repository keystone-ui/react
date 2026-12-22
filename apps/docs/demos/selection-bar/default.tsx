"use client";

import { Button } from "@keystoneui/react/button";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";
import { Trash as TrashIcon } from "lucide-react";
import { useState } from "react";

export default function SelectionBarDefault() {
  const [open, setOpen] = useState(true);

  return (
    <div className="relative flex min-h-[220px] w-full items-end justify-center pb-4">
      <Button
        className="absolute top-4 right-4"
        onClick={() => setOpen((o) => !o)}
        size="sm"
        variant="outline"
      >
        {/* Both labels share one grid cell, so the button keeps the longer
            one's width and its edge stays where it was clicked. */}
        <span className="grid *:col-start-1 *:row-start-1">
          <span className={open ? undefined : "invisible"}>Hide selection</span>
          <span className={open ? "invisible" : undefined}>Show selection</span>
        </span>
      </Button>

      <SelectionBar open={open} position="inline">
        <SelectionBarClose onClick={() => setOpen(false)} />
        <SelectionBarGroup>
          <SelectionBarLabel>3 items selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton>Move</SelectionBarButton>
        <SelectionBarButton>Tag</SelectionBarButton>
        <SelectionBarSeparator />
        <SelectionBarButton tone="destructive">
          <TrashIcon />
          Delete
        </SelectionBarButton>
      </SelectionBar>
    </div>
  );
}
