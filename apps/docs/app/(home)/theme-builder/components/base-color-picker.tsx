"use client";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";
import { baseColorIds, baseColors } from "../theme-data";

import { SteadyLabel } from "./steady-label";

interface BaseColorPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/**
 * One option per base, derived from the theme data so a new base can't be
 * left out. The swatch is the base's light `--muted-foreground`, the step
 * where a gray scale's tint is easiest to see.
 */
const swatches = baseColorIds.map((id) => ({
  id,
  label: baseColors[id].label,
  swatch: baseColors[id].light["--muted-foreground"],
}));

export function BaseColorPicker({ state, setState }: BaseColorPickerProps) {
  const currentSwatch =
    swatches.find((s) => s.id === state.base) ?? swatches[0];

  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Base Color</span>
      <Popover>
        <PopoverTrigger className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-2.5 text-foreground text-xs focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2">
          <span
            className="size-4 shrink-0 rounded-full border border-border"
            style={{ backgroundColor: currentSwatch.swatch }}
          />
          <span className="text-muted-foreground">
            <SteadyLabel labels={swatches.map((s) => s.label)}>
              {currentSwatch.label}
            </SteadyLabel>
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          {/* The grays are close, so each option carries its name. */}
          <div className="grid grid-cols-3 gap-1">
            {swatches.map((s) => (
              <button
                aria-pressed={state.base === s.id}
                className="flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-foreground text-xs transition-[background-color] duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring/50 aria-pressed:bg-accent aria-pressed:font-medium"
                key={s.id}
                onClick={() => setState({ base: s.id })}
                type="button"
              >
                <span
                  className="size-4 shrink-0 rounded-full border border-border"
                  style={{ backgroundColor: s.swatch }}
                />
                {s.label}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
