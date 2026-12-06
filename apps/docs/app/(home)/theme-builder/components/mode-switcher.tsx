"use client";

import { Button } from "@keystoneui/react/button";
import { Moon as MoonIcon, Sun as SunIcon } from "lucide-react";

import type { SetThemeState, ThemeState } from "../hooks/use-theme-state";

interface ModeSwitcherProps {
  className?: string;
  setState: SetThemeState;
  state: ThemeState;
}

/**
 * Switches the preview between its light and dark tokens. Named for the
 * preview, since the site's own theme toggle sits in the header above it.
 */
export function ModeSwitcher({
  className,
  state,
  setState,
}: ModeSwitcherProps) {
  const isDark = state.mode === "dark";
  const label = isDark
    ? "Show the preview in light mode"
    : "Show the preview in dark mode";

  return (
    <Button
      aria-label={label}
      className={className}
      onClick={() => setState({ mode: isDark ? "light" : "dark" })}
      size="icon-sm"
      title={label}
      variant="outline"
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
