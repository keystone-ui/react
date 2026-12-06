"use client";

import { Reel } from "@keystoneui/react/reel";
import { NuqsAdapter } from "nuqs/adapters/react";
import { Suspense, useState } from "react";

import { BaseColorPicker } from "./components/base-color-picker";
import { BuilderHeader } from "./components/builder-header";
import { CodePanel } from "./components/code-panel";
import { DensityPicker } from "./components/density-picker";
import { FontPicker } from "./components/font-picker";
import { HeadingFontPicker } from "./components/heading-font-picker";
import { PreviewContainer } from "./components/preview-container";
import { PrimaryColorPicker } from "./components/primary-color-picker";
import { RadiusPicker } from "./components/radius-picker";
import { useThemeState } from "./hooks/use-theme-state";

function ThemeBuilderInner() {
  const [state, setState] = useThemeState();
  const [isCodeVisible, setCodeVisible] = useState(false);

  return (
    <>
      <BuilderHeader
        isCodeVisible={isCodeVisible}
        onToggleCode={() => setCodeVisible((v) => !v)}
        setState={setState}
        state={state}
      />

      {/* Preview area */}
      <div className="relative flex min-h-0 flex-1 flex-col px-4 pb-4">
        <PreviewContainer state={state} />
        <CodePanel
          isVisible={isCodeVisible}
          onClose={() => setCodeVisible(false)}
          state={state}
        />
      </div>

      {/* Bottom controls: one row, which scrolls sideways when it doesn't
          fit. Wrapped, it took three rows on a phone, and the preview got
          what was left. The Reel's 4px inset (room for focus rings) comes
          out of the padding, and the bottom clears the home indicator. */}
      <div className="border-border border-t px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <Reel className="mx-auto max-w-4xl">
          <div className="flex w-max items-end gap-6">
            <PrimaryColorPicker setState={setState} state={state} />
            <BaseColorPicker setState={setState} state={state} />
            <RadiusPicker setState={setState} state={state} />
            <FontPicker setState={setState} state={state} />
            <HeadingFontPicker setState={setState} state={state} />
            <DensityPicker setState={setState} state={state} />
          </div>
        </Reel>
      </div>
    </>
  );
}

/**
 * The plain React nuqs adapter reads `location.search` after hydration
 * instead of Next's `useSearchParams`. Under Cache Components the Next
 * adapter would suspend during prerendering and turn this route into a
 * partial prerender, which the Worker's cache interception cannot serve.
 * The cost is that a shared link's theme arrives after hydration; the
 * layout's script keeps the preview hidden until it has (see layout.tsx).
 */
export default function ThemeBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-0 flex-1 rounded-xl border border-border bg-muted/20" />
      }
    >
      <NuqsAdapter>
        <ThemeBuilderInner />
      </NuqsAdapter>
    </Suspense>
  );
}
