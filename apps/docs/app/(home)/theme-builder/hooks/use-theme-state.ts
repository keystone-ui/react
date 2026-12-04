"use client";

import { parseAsFloat, parseAsStringLiteral, useQueryStates } from "nuqs";
import { densityIds, fontIds, radiusIds } from "../constants";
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

/**
 * The theme the builder state describes, as the code, the CSS output and
 * the contrast check take it. "Same as body" resolves to the body font, so a
 * builder left at its defaults encodes to the same k1 code it always has.
 */
export function themeSettingsOf(
  state: Omit<ThemeState, "mode">
): ThemeSettings {
  const { base, density, font, heading, primaryC, primaryH, primaryL, radius } =
    state;
  return {
    base,
    density,
    font,
    heading: heading ?? font,
    primaryC,
    primaryH,
    primaryL,
    radius,
  };
}
