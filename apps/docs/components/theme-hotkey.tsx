"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";

const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/**
 * D toggles light and dark, as Fumadocs' own hotkey does, minus its View
 * Transition. Fumadocs swaps the theme inside `startViewTransition`, a 250ms
 * crossfade of the whole page, and a keyboard shortcut gets no animation.
 * `setTheme` alone is instant: next-themes turns transitions off for the
 * swap (Fumadocs passes `disableTransitionOnChange`). The theme toggle
 * button keeps its crossfade. app/layout.tsx turns Fumadocs' hotkey off.
 *
 * The guards are Fumadocs': a key another handler already took, IME
 * composition, Cmd/Ctrl/Alt, and typing in a field or anywhere inside a
 * dialog.
 */
export function ThemeHotKey() {
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.key.toLowerCase() !== "d" ||
        isTypingTarget(event.target)
      ) {
        return;
      }
      event.preventDefault();
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resolvedTheme, setTheme]);

  return null;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.isContentEditable ||
    TYPING_TAGS.has(target.tagName) ||
    target.closest('[role="dialog"]') !== null
  );
}
