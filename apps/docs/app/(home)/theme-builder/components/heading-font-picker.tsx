"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { type FontId, fontIds, fonts } from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

import { SteadyLabel } from "./steady-label";

interface HeadingFontPickerProps {
  setState: SetThemeState;
  state: ThemeState;
}

/** Labels for the trigger, which otherwise shows the raw value. */
const items = Object.fromEntries(fonts.map((f) => [f.id, f.label]));

function isFontId(value: unknown): value is FontId {
  return (fontIds as readonly unknown[]).includes(value);
}

/**
 * Shows the font headings actually use, by name. An absent `heading` means
 * "same as body", so the trigger shows the body font; picking the body font
 * clears `heading` again, and headings keep following the body font when it
 * changes.
 */
export function HeadingFontPicker({ state, setState }: HeadingFontPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Heading font</span>
      <Select
        items={items}
        onValueChange={(val) =>
          setState({
            heading: isFontId(val) && val !== state.font ? val : null,
          })
        }
        value={state.heading ?? state.font}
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
