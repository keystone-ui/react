"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  type RadiusId,
  radiusOptions,
  STYLE_FORCED_RADIUS,
} from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface RadiusPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/** Labels for the trigger, which otherwise shows the raw value. */
const items = Object.fromEntries(radiusOptions.map((o) => [o.id, o.label]));

export function RadiusPicker({ state, setState }: RadiusPickerProps) {
  // Sharp squares every corner, so it owns the radius while it's picked.
  const forced = STYLE_FORCED_RADIUS[state.style] !== undefined;
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Radius</span>
      <Select
        disabled={forced}
        items={items}
        onValueChange={(val) => setState({ radius: val as RadiusId })}
        value={forced ? "none" : state.radius}
      >
        <SelectTrigger size="sm">
          <SteadyLabel labels={Object.values(items)}>
            <SelectValue />
          </SteadyLabel>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {radiusOptions.map((opt) => (
              <SelectItem key={opt.id} value={opt.id}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
