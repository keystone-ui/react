"use client";

import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@keystoneui/react/command";
import { useState } from "react";

const HEIGHTS = ["Compact", "Default", "Comfortable"];

export default function CommandWithoutInput() {
  const [height, setHeight] = useState("Default");

  return (
    <Command className="w-56 rounded-lg border" loop>
      <CommandList label="Row height">
        <CommandGroup heading="Row height">
          {HEIGHTS.map((option) => (
            <CommandItem
              data-checked={option === height}
              key={option}
              onSelect={() => setHeight(option)}
              value={option}
            >
              {option}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
