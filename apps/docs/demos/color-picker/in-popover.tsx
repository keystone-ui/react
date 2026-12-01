"use client";

import { Button } from "@keystoneui/react/button";
import { ColorPicker } from "@keystoneui/react/color-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { useState } from "react";

export default function ColorPickerInPopover() {
  const [color, setColor] = useState("#f87171");
  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger
          render={
            <Button aria-label="Change color" size="icon-sm" variant="ghost" />
          }
        >
          <span
            className="size-3 rounded-full"
            style={{ backgroundColor: color }}
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-2">
          <ColorPicker
            aria-label="Label color"
            onValueChange={setColor}
            value={color}
          />
        </PopoverContent>
      </Popover>
      <span className="font-medium text-sm">Bug</span>
    </div>
  );
}
