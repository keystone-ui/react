"use client";

import { Button } from "@keystoneui/react/button";
import { CopyButton } from "@keystoneui/react/copy-button";
import { Code as CodeIcon, SlidersHorizontal } from "lucide-react";

import { THEME_CODE_PANEL_ID } from "../constants";
import {
  type SetThemeState,
  type ThemeState,
  themeLink,
} from "../hooks/use-theme-state";

import { ModeSwitcher } from "./mode-switcher";

/**
 * The builder is a dense screen, so its header buttons sit on the control
 * row's 32px rung with a mouse, and take the ladder's 40px under a finger.
 */
const HEADER_BUTTON = "any-pointer-coarse:size-(--ks-control-md,2.5rem)";

interface BuilderHeaderProps {
  isCodeVisible: boolean;
  /** Opens the settings drawer, the phone's stand-in for the sidebar. */
  onOpenCustomizer: () => void;
  onToggleCode: () => void;
  setState: SetThemeState;
  state: ThemeState;
}

/**
 * The builder's own row, under the site header. It names the page; the
 * site's logo above is the way home, so the brand isn't repeated here.
 */
export function BuilderHeader({
  state,
  setState,
  isCodeVisible,
  onOpenCustomizer,
  onToggleCode,
}: BuilderHeaderProps) {
  return (
    <header className="flex h-14 items-center justify-between px-4">
      <h1 className="font-semibold text-foreground text-sm">Theme builder</h1>

      <div className="flex items-center gap-2">
        <Button
          className="md:hidden"
          onClick={onOpenCustomizer}
          size="sm"
          variant="outline"
        >
          <SlidersHorizontal />
          Customize
        </Button>

        <ModeSwitcher
          className={HEADER_BUTTON}
          setState={setState}
          state={state}
        />

        {/* Confirms only once the link is on the clipboard. The server has
            no window to build the link from; every render in the browser,
            the only place a click can happen, does. */}
        <CopyButton
          aria-label="Copy theme link"
          className={`text-foreground ${HEADER_BUTTON}`}
          title="Copy theme link"
          value={typeof window === "undefined" ? "" : themeLink(state)}
          variant="outline"
        />

        <Button
          aria-controls={THEME_CODE_PANEL_ID}
          aria-expanded={isCodeVisible}
          className={HEADER_BUTTON}
          onClick={onToggleCode}
          size="icon-sm"
          title="View CSS code"
          variant="outline"
        >
          <CodeIcon />
        </Button>
      </div>
    </header>
  );
}
