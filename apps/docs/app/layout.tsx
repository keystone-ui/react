import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { IntentLink } from "@/components/intent-link";
import { DocsSearchDialog } from "@/components/search-dialog";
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

// `viewport-fit=cover` makes env(safe-area-inset-*) report real values, so the
// Drawer, Toast and SelectionBar padding clears the notch and home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`${geistSans.variable} ${geistMono.variable} ks-scrollbar`}
      lang="en"
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col antialiased">
        {/* Every fumadocs link (sidebar, navbar, breadcrumbs, cards, MDX)
            prefetches the route's shared App Shell on sight and the page
            itself on hover/focus/touch. See components/intent-link.tsx. */}
        <RootProvider
          components={{ Link: IntentLink }}
          search={{ SearchDialog: DocsSearchDialog }}
        >
          {children}
        </RootProvider>
      </body>
    </html>
  );
}
