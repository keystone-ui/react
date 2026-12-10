"use client";

import { Button } from "@keystoneui/react/button";
import { Separator } from "@keystoneui/react/separator";
import { cn } from "@keystoneui/react/utils";
import { RotateCcw, Shuffle } from "lucide-react";

import {
  chartIds,
  densityIds,
  fontIds,
  radiusIds,
  styleIds,
} from "../constants";
import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";
import { baseColorIds, primaryPresets } from "../theme-data";

import { BaseColorPicker } from "./base-color-picker";
import { ChartColorPicker } from "./chart-color-picker";
import { DensityPicker } from "./density-picker";
import { FontPicker } from "./font-picker";
import { HeadingFontPicker } from "./heading-font-picker";
import { PrimaryColorPicker } from "./primary-color-picker";
import { RadiusPicker } from "./radius-picker";
import { StylePicker } from "./style-picker";

interface CustomizerProps {
  className?: string;
  setState: SetThemeState;
  state: ThemeState;
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Every setting except the mode: a random theme the builder can encode.
 * Headings follow the body font half the time, as most themes do.
 */
export function randomTheme(): Partial<ThemeState> {
  const preset = pick(Object.values(primaryPresets));
  const font = pick(fontIds);
  return {
    base: pick(baseColorIds),
    chart: pick(chartIds),
    density: pick(densityIds),
    font,
    heading: Math.random() < 0.5 ? null : pick(fontIds),
    primaryC: preset.chroma,
    primaryH: preset.hue,
    primaryL: preset.lightness,
    radius: pick(radiusIds),
    style: pick(styleIds),
  };
}

/** Every setting back to its default; the mode is the viewer's, so it stays. */
const RESET: Partial<Record<keyof ThemeState, null>> = {
  base: null,
  chart: null,
  density: null,
  font: null,
  heading: null,
  primaryC: null,
  primaryH: null,
  primaryL: null,
  radius: null,
  style: null,
};

/**
 * The builder's controls, in shadcn's /create order: structure (style and
 * density), then colour, then type and radius. The desktop sidebar and the phone drawer
 * both render this, so the two can't list different settings.
 *
 * Triggers fill the column, so the column's edge is the only ragged one.
 */
export function Customizer({ className, setState, state }: CustomizerProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 [&_[data-slot=popover-trigger]]:w-full [&_[data-slot=select-trigger]]:w-full",
        className
      )}
      data-slot="customizer"
    >
      <StylePicker setState={setState} state={state} />
      <DensityPicker setState={setState} state={state} />
      <Separator />
      <BaseColorPicker setState={setState} state={state} />
      <PrimaryColorPicker setState={setState} state={state} />
      <ChartColorPicker setState={setState} state={state} />
      <Separator />
      <HeadingFontPicker setState={setState} state={state} />
      <FontPicker setState={setState} state={state} />
      <RadiusPicker setState={setState} state={state} />
      <div className="mt-auto grid grid-cols-2 gap-2 pt-2">
        <Button
          onClick={() => setState(randomTheme())}
          size="sm"
          variant="outline"
        >
          <Shuffle />
          Random
        </Button>
        <Button onClick={() => setState(RESET)} size="sm" variant="outline">
          <RotateCcw />
          Reset
        </Button>
      </div>
    </div>
  );
}
