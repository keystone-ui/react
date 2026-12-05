"use client";

import { Bookmark, Home, Inbox, Search, User } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface BottomNavItem {
  /** A positive count shows a Badge over the icon; 0 or none shows nothing. */
  count?: number;
  /** What a screen reader hears after the label, e.g. "3 unread". */
  countLabel?: string;
  href: string;
  /**
   * An element, e.g. `<Home />`, not the component itself: an element can be
   * passed from a Server Component page, a component function cannot.
   */
  icon: ReactNode;
  label: string;
}

const defaultItems: BottomNavItem[] = [
  { href: "/home", icon: <Home />, label: "Home" },
  { href: "/search", icon: <Search />, label: "Search" },
  {
    count: 3,
    countLabel: "3 unread",
    href: "/inbox",
    icon: <Inbox />,
    label: "Inbox",
  },
  { href: "/saved", icon: <Bookmark />, label: "Saved" },
  { href: "/profile", icon: <User />, label: "Profile" },
];

/**
 * Focus clearance at the bottom of the document's scrollport, below `md` on
 * screen: a focused control is scrolled clear of the bar (and 1rem past it),
 * not to the very bottom of the screen under it. Only the end side: the
 * start side belongs to the page (a sticky header's offset), and the bar
 * never touches it. `html` belongs to the app, not to this block, so the bar
 * brings the rule with it as a React 19 hoisted `<style>`: it lands in
 * `<head>` once, however many bars render, and only matches while the
 * document holds a bar. An app that keeps a left route mounted but hidden
 * (Next's `cacheComponents`) still holds the bar, so the end padding can stay
 * in force on its other phone-width pages; it only adds room at the bottom
 * when the browser scrolls something into view, never changes the layout.
 */
const SCROLL_PADDING_CSS = `@media screen and (width < 48rem) {
  html:where(:has([data-slot="bottom-nav"])) {
    scroll-padding-block-end: calc(var(--bottom-nav-height, 4rem) + env(safe-area-inset-bottom) + 1rem);
  }
}`;

/**
 * A phone's main navigation: four or five links in a bar fixed to the bottom
 * of the screen, hidden from `md` up, where a sidebar takes its place.
 *
 * The bar is exactly `--bottom-nav-height` (4rem unless `:root` sets it; its
 * top border included) plus the device's bottom safe area. The page keeps
 * ordinary document scrolling and reserves that same sum below `md`, so the
 * last row ends above the bar:
 *
 *   <main className="pb-[calc(var(--bottom-nav-height,4rem)+env(safe-area-inset-bottom))] md:pb-0 print:pb-0">…</main>
 *
 * A keyboard-focused control is kept clear of the bar by the scroll-padding
 * rule above, which the bar adds itself. Set a custom `--bottom-nav-height`
 * on `:root`, where both the bar and that rule read it. The safe area is only
 * non-zero when the viewport meta has `viewport-fit=cover`.
 *
 * Swap the `<a>` for your router's link component if it renders an `<a>`.
 */
export function BottomNav({
  currentHref,
  items = defaultItems,
  label = "Main",
}: {
  currentHref: string;
  items?: BottomNavItem[];
  label?: string;
}) {
  return (
    <>
      {/* biome-ignore lint/suspicious/noUnknownAttribute: React 19's `precedence` hoists this style into <head>, once */}
      <style href="keystone-bottom-nav-scroll-padding" precedence="default">
        {SCROLL_PADDING_CSS}
      </style>
      <nav
        aria-label={label}
        className="fixed inset-x-0 bottom-0 z-(--z-sticky) h-[calc(var(--bottom-nav-height,4rem)+env(safe-area-inset-bottom))] border-border border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden print:static"
        data-slot="bottom-nav"
      >
        {/* Five equal cells: each link fills its own cell, so a link can never
          reach into its neighbour's, whatever the text size. */}
        <ul className="mx-auto flex h-full max-w-md items-stretch px-1">
          {items.map((item) => {
            const isCurrent = item.href === currentHref;
            const hasCount = Boolean(item.count && item.count > 0);
            return (
              <li className="flex min-w-0 flex-1" key={item.href}>
                {/* A tab bar, not a list of links: a tap answers at once
                    (`touch-manipulation`), a long press neither selects the
                    label nor opens a link preview, and the press lights the
                    item and its pill as the current one does, in place of
                    the browser's tap flash. */}
                <a
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "group flex min-h-[44px] w-full min-w-0 cursor-pointer touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-md px-1 font-medium text-muted-foreground text-xs transition-[color,outline-color] duration-(--duration-fast) ease-(--ease-ks-out) [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:-outline-offset-2 active:text-foreground",
                    isCurrent && "text-foreground"
                  )}
                  href={item.href}
                >
                  {/* The icon's row spans the link's padding box, so a count
                    badge can reach past the pill but never out of its own
                    link. */}
                  <span className="relative -mx-1 flex justify-center self-stretch">
                    <span className="flex h-7 w-12 max-w-[calc(100%-0.5rem)] items-center justify-center rounded-full transition-[background-color] duration-(--duration-fast) ease-(--ease-ks-out) group-active:bg-secondary group-aria-[current=page]:bg-secondary">
                      <span
                        aria-hidden="true"
                        className="flex [&_svg]:size-5 [&_svg]:shrink-0"
                      >
                        {item.icon}
                      </span>
                    </span>
                    {hasCount ? (
                      // The badge starts just past the icon's middle, on its
                      // inline-end corner, whatever the count's width. The
                      // spacer gives way when a wide count would leave the
                      // link, sliding the badge back over the icon instead.
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -top-1 flex"
                      >
                        <span className="w-[calc(50%+0.125rem)] min-w-0 shrink" />
                        {/* px-1: at 320px, 99+ then fits the half cell
                          beside the icon's middle. */}
                        <Badge
                          className="min-w-4 shrink-0 px-1 tabular-nums"
                          size="sm"
                        >
                          {(item.count ?? 0) > 99 ? "99+" : item.count}
                        </Badge>
                      </span>
                    ) : null}
                  </span>
                  <span className="max-w-full truncate" title={item.label}>
                    {item.label}
                    {hasCount ? (
                      <span className="sr-only">
                        ({item.countLabel ?? item.count})
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
