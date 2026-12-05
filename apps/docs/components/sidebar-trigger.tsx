"use client";

import { useSidebar } from "fumadocs-ui/layouts/notebook/slots/sidebar";
import { type ComponentProps, useTransition } from "react";

/**
 * The navbar's sidebar button on a phone: Fumadocs' own, except that it
 * opens and closes the drawer in a transition.
 *
 * The drawer's open state lives in the context around the whole page. A tap
 * is a sync update, and a sync update to that context reaches every
 * Suspense boundary that hasn't hydrated yet (a demo whose code is still
 * loading); React can't wait for those, so it dropped their server HTML for
 * the loading skeleton and the page lost its place. In a transition React
 * hydrates those boundaries first and then opens the drawer. Once the page
 * has hydrated there is nothing to wait for and the drawer opens at once;
 * while it waits, the button shows it is busy.
 */
export function SidebarTrigger({
  children,
  className,
  ...props
}: ComponentProps<"button">) {
  const { open, setOpen } = useSidebar();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      aria-busy={isPending || undefined}
      aria-controls="nd-sidebar-mobile"
      aria-expanded={open}
      aria-label={open ? "Close Sidebar" : "Open Sidebar"}
      className={`${className ?? ""} aria-busy:opacity-60`}
      onClick={() => startTransition(() => setOpen((prev) => !prev))}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
