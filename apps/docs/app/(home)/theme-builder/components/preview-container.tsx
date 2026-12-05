"use client";

import { THEME_PREVIEW_ID } from "../constants";
import { useCssSync } from "../hooks/use-css-sync";
import type { ThemeState } from "../hooks/use-theme-state";

import { DemoComponents } from "./demo-components";

interface PreviewContainerProps {
  state: ThemeState;
}

export function PreviewContainer({ state }: PreviewContainerProps) {
  useCssSync(state);

  // `overscroll-contain`: scrolling past either end stops here instead of
  // pulling the page (a reload on Android, a bounce on iOS). `data-demo`
  // keeps the docs' own touch styles (global.css) off the components.
  return (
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
  );
}
