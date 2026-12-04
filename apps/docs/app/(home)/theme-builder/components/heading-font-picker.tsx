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

/** The option for "no separate heading font"; it clears `heading`. */
const SAME_AS_BODY = "same";

/** Labels for the trigger, which otherwise shows the raw value. */
const items: Record<string, string> = {
  [SAME_AS_BODY]: "Same as body",
  ...Object.fromEntries(fonts.map((f) => [f.id, f.label])),
};

function isFontId(value: unknown): value is FontId {
  return (fontIds as readonly unknown[]).includes(value);
}

export function HeadingFontPicker({ state, setState }: HeadingFontPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-foreground text-xs">Heading font</span>
      <Select
        items={items}
        onValueChange={(val) =>
          setState({ heading: isFontId(val) ? val : null })
        }
        value={state.heading ?? SAME_AS_BODY}
      >
        <SelectTrigger size="sm">
          <SteadyLabel labels={Object.values(items)}>
            <SelectValue />
          </SteadyLabel>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value={SAME_AS_BODY}>Same as body</SelectItem>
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
