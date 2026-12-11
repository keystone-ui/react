"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { type DensityId, densityOptions } from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface DensityPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/** Labels for the trigger, which otherwise shows the raw value. */
const items = Object.fromEntries(densityOptions.map((o) => [o.id, o.label]));

/**
 * How big the controls are: the `--ks-control-*` ladder. Combines with any
 * style, which sets shape.
 */
export function DensityPicker({ state, setState }: DensityPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Density</span>
      <Select
        items={items}
        onValueChange={(val) => setState({ density: val as DensityId })}
        value={state.density}
      >
        <SelectTrigger size="sm">
          <SteadyLabel labels={Object.values(items)}>
            <SelectValue />
          </SteadyLabel>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {densityOptions.map((opt) => (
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
