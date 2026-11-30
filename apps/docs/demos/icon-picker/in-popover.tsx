"use client";

import { Button } from "@keystoneui/react/button";
import { IconPicker, IconPickerValue } from "@keystoneui/react/icon-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { useState } from "react";

export default function IconPickerInPopover() {
  const [value, setValue] = useState<string | null>("briefcase green");
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          render={
            <Button aria-label="Change icon" size="icon" variant="outline" />
          }
        >
          <IconPickerValue className="size-5" value={value} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-fit p-0">
          <IconPicker
            onValueChange={(next, reason) => {
              setValue(next);
              // Stay open while the colour or Shuffle changes the icon.
              if (reason !== "color" && reason !== "shuffle") {
                setOpen(false);
              }
            }}
            value={value}
          />
        </PopoverContent>
      </Popover>
      <span className="font-medium text-sm">Enterprise deals</span>
    </div>
  );
}
