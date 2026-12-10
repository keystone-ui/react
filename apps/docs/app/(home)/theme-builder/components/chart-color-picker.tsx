"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { type ChartId, chartIds, chartPalettes } from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface ChartColorPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

const items = Object.fromEntries(
  chartIds.map((id) => [id, chartPalettes[id].label])
);

/** The five slots in the preview's mode, so a swatch matches its chart. */
function Swatches({ id, mode }: { id: ChartId; mode: ThemeState["mode"] }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 -space-x-1">
      {chartPalettes[id][mode].map((color) => (
        <span
          className="size-3.5 rounded-full ring-2 ring-background"
          key={color}
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

/**
 * Categorical palettes only, each checked by tests/palette.test.ts: see
 * `chartPalettes` for why a single-hue ramp isn't offered.
 */
export function ChartColorPicker({ state, setState }: ChartColorPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Chart colors</span>
      <Select
        items={items}
        onValueChange={(val) => setState({ chart: val as ChartId })}
        value={state.chart}
      >
        <SelectTrigger size="sm">
          <span className="flex min-w-0 items-center gap-2">
            <Swatches id={state.chart} mode={state.mode} />
            <SteadyLabel labels={Object.values(items)}>
              <SelectValue />
            </SteadyLabel>
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {chartIds.map((id) => (
              <SelectItem key={id} value={id}>
                <span className="flex items-center gap-2">
                  <Swatches id={id} mode={state.mode} />
                  {chartPalettes[id].label}
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
