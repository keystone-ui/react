"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { type StyleId, styleOptions } from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface StylePickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/** Labels for the trigger, which otherwise shows the raw value. */
const items = Object.fromEntries(styleOptions.map((o) => [o.id, o.label]));

/**
 * The shape preset: corners and card elevation. Never a colour or a size,
 * so it combines with any density.
 */
export function StylePicker({ state, setState }: StylePickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Style</span>
      <Select
        items={items}
        onValueChange={(val) => setState({ style: val as StyleId })}
        value={state.style}
      >
        <SelectTrigger size="sm">
          <SteadyLabel labels={Object.values(items)}>
            <SelectValue />
          </SteadyLabel>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {styleOptions.map((opt) => (
              <SelectItem className="h-auto py-1.5" key={opt.id} value={opt.id}>
                <span className="flex flex-col gap-0.5">
                  <span>{opt.label}</span>
                  <span className="whitespace-normal text-muted-foreground text-xs">
                    {opt.description}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
