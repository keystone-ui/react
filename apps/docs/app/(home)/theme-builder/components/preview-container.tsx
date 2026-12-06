"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

import {
  THEME_PENDING_ATTRIBUTE,
  THEME_PREVIEW_ID,
  THEME_STYLE_ID,
} from "../constants";
import { usePreviewCss } from "../hooks/use-preview-css";
import type { ThemeState } from "../hooks/use-theme-state";

import { DemoComponents } from "./demo-components";

const subscribeToNothing = () => () => undefined;

/**
 * False while hydrating, true from the render right after. That render is
 * the one that also reads the link's theme: nuqs reads the query through
 * `useSyncExternalStore` too, with the defaults as its server snapshot, and
 * React re-renders both stores together once hydration is done.
 */
function useHydrated(): boolean {
  return useSyncExternalStore<boolean>(
    subscribeToNothing,
    () => true,
    () => false
  );
}

interface PreviewContainerProps {
  state: ThemeState;
}

export function PreviewContainer({ state }: PreviewContainerProps) {
  const css = usePreviewCss(state);
  const hydrated = useHydrated();

  // The link's theme is in the DOM by now, before the browser paints: show
  // the preview the layout's script hid.
  useLayoutEffect(() => {
    if (hydrated) {
      document.documentElement.removeAttribute(THEME_PENDING_ATTRIBUTE);
    }
  }, [hydrated]);

  // `overscroll-contain`: scrolling past either end stops here instead of
  // pulling the page (a reload on Android, a bounce on iOS). `data-demo`
  // keeps the docs' own touch styles (global.css) off the components.
  return (
    <>
      <style
        // biome-ignore lint/security/noDangerouslySetInnerHtml: CSS built from the parsed theme state (literal ids and numbers), no free text
        dangerouslySetInnerHTML={{ __html: css }}
        id={THEME_STYLE_ID}
      />
      <div
        className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-xl border border-border"
        data-demo=""
        data-mode={state.mode}
        id={THEME_PREVIEW_ID}
        style={{
          backgroundColor: "var(--background)",
          color: "var(--foreground)",
          fontFamily: "var(--font-sans, var(--font-inter)), sans-serif",
        }}
      >
        <DemoComponents />
      </div>
    </>
  );
}
