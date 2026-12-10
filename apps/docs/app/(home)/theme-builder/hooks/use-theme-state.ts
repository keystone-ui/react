"use client";

import {
  createSerializer,
  parseAsFloat,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import {
  chartIds,
  densityIds,
  fontIds,
  radiusIds,
  styleIds,
} from "../constants";
import { baseColorIds } from "../theme-data";
import type { ThemeSettings } from "../utils/theme-code";

/**
 * Primary color is stored as raw OKLCH components so both presets
 * and custom‑picked colours share the same state model.
 *
 * Defaults match the "zinc" primary preset (neutral dark primary,
 * same as the current Keystone UI default).
 */
export const themeStateParsers = {
  base: parseAsStringLiteral(baseColorIds).withDefault("zinc"),
  primaryL: parseAsFloat.withDefault(0.21),
  primaryC: parseAsFloat.withDefault(0.006),
  primaryH: parseAsFloat.withDefault(285.885),
  radius: parseAsStringLiteral(radiusIds).withDefault("default"),
  // Matches the site the builder lives in, so an untouched builder shows
  // what keystone actually looks like.
  font: parseAsStringLiteral(fontIds).withDefault("geist"),
  // No default: an absent `heading` means "same as body", so headings follow
  // the body font when it changes instead of staying on the old one.
  heading: parseAsStringLiteral(fontIds),
  style: parseAsStringLiteral(styleIds).withDefault("default"),
  chart: parseAsStringLiteral(chartIds).withDefault("default"),
  density: parseAsStringLiteral(densityIds).withDefault("default"),
  mode: parseAsStringLiteral(["light", "dark"] as const).withDefault("dark"),
};

export function useThemeState() {
  return useQueryStates(
    themeStateParsers,
    // `replace`, not `push`: the colour area fires onChange on every drag
    // tick, and each push made the Back button walk through dozens of
    // intermediate themes. The URL still carries the full state for sharing.
    { history: "replace" }
  );
}

export type ThemeState = ReturnType<typeof useThemeState>[0];
export type SetThemeState = ReturnType<typeof useThemeState>[1];

const serializeThemeState = createSerializer(themeStateParsers);

/**
 * The link that opens the builder on `state`. Built from the state, not read
 * from the address bar: nuqs writes the URL a moment after the state
 * changes, so a link read during render could be one edit behind. Settings
 * left at their defaults stay out of it, as they do in the address bar.
 * Browser only.
 */
export function themeLink(state: ThemeState): string {
  return serializeThemeState(
    `${window.location.origin}${window.location.pathname}`,
    state
  );
}

/**
 * The theme the builder state describes, as the code, the CSS output and
 * the contrast check take it. "Same as body" resolves to the body font, so a
 * builder left at its defaults encodes to the same k1 code it always has.
 */
export function themeSettingsOf(
  state: Omit<ThemeState, "mode">
): ThemeSettings {
  const {
    base,
    chart,
    density,
    font,
    heading,
    primaryC,
    primaryH,
    primaryL,
    radius,
  } = state;
  return {
    base,
    chart,
    font,
    heading: heading ?? font,
    primaryC,
    primaryH,
    primaryL,
    radius,
    density,
    style: state.style,
  };
}
