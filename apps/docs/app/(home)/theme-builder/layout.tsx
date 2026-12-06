import type { Metadata } from "next";
import type { ReactNode } from "react";

import { THEME_PENDING_ATTRIBUTE } from "./constants";

export const metadata: Metadata = {
  title: "Theme builder",
  description:
    "Pick colors, radius, fonts and density for Keystone UI, preview them live and install the theme with one command.",
  alternates: { canonical: "/theme-builder" },
  openGraph: { url: "/theme-builder" },
};

/**
 * Runs while the HTML parses, before the preview paints. A link's theme is
 * in its query string, which the page applies once it has hydrated, so the
 * preview is hidden until then (app/global.css) instead of painting the
 * default theme and repainting. The preview clears the mark when the link's
 * theme is in; the timeout shows it anyway if the page never hydrates. A
 * page without JavaScript never runs this and shows the default theme.
 */
function holdPreviewForLinkTheme(attribute: string, timeout: number) {
  if (location.search.length > 1) {
    const root = document.documentElement;
    root.setAttribute(attribute, "");
    setTimeout(() => root.removeAttribute(attribute), timeout);
  }
}

const SCRIPT = `(${holdPreviewForLinkTheme.toString()})(${JSON.stringify(
  THEME_PENDING_ATTRIBUTE
)},3000)`;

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
 *
 * `dvh`, the visible height, so the controls stay on screen while a phone's
 * URL bar shows. `data-app-shell` turns off pull-to-refresh on the page
 * (app/global.css): nothing here scrolls but the preview.
 */
export default function ThemesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: built from a local function and a constant, no user input */}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div
        className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden"
        data-app-shell=""
      >
        {children}
      </div>
    </>
  );
}
