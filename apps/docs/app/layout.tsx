import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { IntentLink } from "@/components/intent-link";
import { DocsSearchDialog } from "@/components/search-dialog";
import { ThemeColorSync } from "@/components/theme-color-sync";
import { ThemeHotKey } from "@/components/theme-hotkey";
import { THEME_COLOR } from "@/lib/theme-color";
import "./global.css";

const geistSans = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

const DESCRIPTION =
  "Beautiful, accessible React components built with Tailwind CSS v4 and Base UI.";

export const metadata: Metadata = {
  // Resolves relative Open Graph URLs (and the generated opengraph-image).
  metadataBase: new URL("https://keystoneui.io"),
  title: {
    default: "Keystone UI",
    template: "%s | Keystone UI",
  },
  description: DESCRIPTION,
  // Icons for "Add to Home Screen" and installed tabs; favicon.ico, icon.svg
  // and apple-icon.png in app/ are picked up by file convention.
  manifest: "/site.webmanifest",
  // No title, description or url here: Next merges `openGraph`/`twitter`
  // only when the current segment sets them, so a root value would pin every
  // page's social card to the home page. Left unset, each card takes the
  // page's own resolved title and description.
  openGraph: {
    type: "website",
    siteName: "Keystone UI",
  },
  twitter: {
    card: "summary_large_image",
  },
};

// - `viewport-fit=cover` makes env(safe-area-inset-*) report real values, so
//   the Drawer, Toast and SelectionBar padding clears the notch and home
//   indicator. The page then reaches under the notch in landscape, which is
//   why global.css pads <body> by the side insets.
// - `interactive-widget=resizes-content` makes Android's keyboard shrink the
//   layout viewport, so `dvh` (the search dialog's cap, the theme builder)
//   ends above the keyboard instead of behind it.
// - No `maximum-scale` or `user-scalable`: pinch zoom stays. Inputs are 16px
//   on touch, which is what stops iOS zooming into a focused field.
// - `themeColor` is the page's `--background` per system scheme;
//   ThemeColorSync follows the site's own theme class from there.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`${geistSans.variable} ${geistMono.variable} ks-scrollbar`}
      lang="en"
      suppressHydrationWarning
    >
      {/* `svh`, not `screen`: 100vh is the viewport with the URL bar
          hidden, so a short page scrolled by the bar's height on a phone. */}
      <body className="flex min-h-svh flex-col antialiased">
        {/* Every fumadocs link (sidebar, navbar, breadcrumbs, cards, MDX)
            prefetches the route's shared App Shell on sight and the page
            itself on hover/focus/touch. See components/intent-link.tsx. */}
        {/* Fumadocs' D hotkey crossfades the page; ThemeHotKey keeps the
            key and drops the animation. */}
        <RootProvider
          components={{ Link: IntentLink }}
          search={{ SearchDialog: DocsSearchDialog }}
          theme={{ hotKey: false }}
        >
          <ThemeColorSync />
          <ThemeHotKey />
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
