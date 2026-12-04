"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { type FontId, fonts } from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface FontPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/** Labels for the trigger, which otherwise shows the raw value. */
const items = Object.fromEntries(fonts.map((f) => [f.id, f.label]));

export function FontPicker({ state, setState }: FontPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Body font</span>
      <Select
        items={items}
        onValueChange={(val) => setState({ font: val as FontId })}
        value={state.font}
      >
        <SelectTrigger size="sm">
          <SteadyLabel labels={Object.values(items)}>
            <SelectValue />
          </SteadyLabel>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {fonts.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
