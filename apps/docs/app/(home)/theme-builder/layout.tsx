import type { ReactNode } from "react";

/**
 * Nested under `(home)/layout.tsx`, which supplies the shared `HomeLayout`.
 * This layout only pins the builder to the viewport below the navbar (the
 * home layout's `h-14` header); a second `HomeLayout` here would render the
 * header twice.
 *
 * Pinned, the controls stay at the bottom of the screen and the preview
 * scrolls inside its own box. Fumadocs no longer sets the
 * `--fd-nav-height` this height used to subtract, the height was dropped
 * as invalid, and the page grew to the preview's full length: the controls
 * sat below it and moved whenever a font or density changed its height.
 */
export default function ThemesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden">
      {children}
    </div>
  );
}
