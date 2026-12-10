"use client";

import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@keystoneui/react/drawer";
import { NuqsAdapter } from "nuqs/adapters/react";
import { Suspense, useState } from "react";

import { BuilderHeader } from "./components/builder-header";
import { CodePanel } from "./components/code-panel";
import { Customizer } from "./components/customizer";
import { PreviewContainer } from "./components/preview-container";
import { useThemeState } from "./hooks/use-theme-state";

function ThemeBuilderInner() {
  const [state, setState] = useThemeState();
  const [isCodeVisible, setCodeVisible] = useState(false);
  const [isCustomizerOpen, setCustomizerOpen] = useState(false);

  return (
    <>
      <BuilderHeader
        isCodeVisible={isCodeVisible}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        onToggleCode={() => setCodeVisible((v) => !v)}
        setState={setState}
        state={state}
      />

      {/* The controls sit in a sidebar beside the preview, as on shadcn's
          /create: the preview keeps the full height, and the controls a
          column that a new setting extends downwards instead of a row that
          scrolls sideways. Below md the sidebar is a drawer (the header's
          Customize button), so a phone's screen goes to the preview. */}
      <div className="flex min-h-0 flex-1 gap-4 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <aside
          aria-label="Theme settings"
          className="hidden w-60 shrink-0 overflow-y-auto overscroll-contain rounded-xl border border-border p-4 md:flex"
        >
          <Customizer
            className="min-h-full w-full"
            setState={setState}
            state={state}
          />
        </aside>

        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <PreviewContainer state={state} />
          <CodePanel
            isVisible={isCodeVisible}
            onClose={() => setCodeVisible(false)}
            state={state}
          />
        </div>
      </div>

      <Drawer onOpenChange={setCustomizerOpen} open={isCustomizerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Customize</DrawerTitle>
          </DrawerHeader>
          {/* DrawerContent already pads its bottom by the safe area. */}
          <DrawerBody>
            <Customizer setState={setState} state={state} />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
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
