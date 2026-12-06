"use client";

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import type * as React from "react";

import { cn, mergeClassName } from "./utils";

// =============================================================================
// Drawer (Root)
// =============================================================================
function Drawer({ ...props }: DrawerPrimitive.Root.Props) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

// =============================================================================
// DrawerTrigger
// =============================================================================
export interface DrawerTriggerProps extends DrawerPrimitive.Trigger.Props {}

function DrawerTrigger({ ...props }: DrawerTriggerProps) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

// =============================================================================
// DrawerPortal
// =============================================================================
export interface DrawerPortalProps extends DrawerPrimitive.Portal.Props {}

function DrawerPortal({ ...props }: DrawerPortalProps) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

// =============================================================================
// DrawerClose
// =============================================================================
export interface DrawerCloseProps extends DrawerPrimitive.Close.Props {}

function DrawerClose({ ...props }: DrawerCloseProps) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

// =============================================================================
// DrawerOverlay
// =============================================================================
export interface DrawerOverlayProps extends DrawerPrimitive.Backdrop.Props {}

function DrawerOverlay({ className, ...props }: DrawerOverlayProps) {
  return (
    <DrawerPrimitive.Backdrop
      className={mergeClassName(
        "fixed inset-0 z-(--z-drawer,40) bg-black/50",
        className
      )}
      data-slot="drawer-overlay"
      {...props}
    />
  );
}

// =============================================================================
// DrawerContent
// =============================================================================
export type DrawerVariant = "flush" | "floating";

export interface DrawerContentProps extends DrawerPrimitive.Popup.Props {
  /**
   * Classes for the overlay (backdrop) this part renders behind itself,
   * merged over its defaults so yours win: `bg-black/20` lightens it,
   * `hidden` removes it.
   *
   * Hiding the backdrop is visual only. By default, the page behind is inert
   * and scroll-locked. On the root, `modal={false}` turns off the focus trap
   * and document scroll lock and lets the page beside the drawer take clicks;
   * add `disablePointerDismissal` to keep the drawer open while it does.
   * `modal="trap-focus"` releases the scroll lock and keeps keyboard focus
   * inside.
   */
  overlayClassName?: string;
  /**
   * Visual style for side drawers (`left` / `right`) on `md+` viewports.
   *
   * - `flush` (default): edges to the viewport, only the inner corners rounded.
   *   Use for navigation drawers and any drawer that should feel attached to
   *   the viewport edge.
   * - `floating`: inset gap on the outer side + top + bottom, all four corners
   *   rounded, soft shadow, slightly wider default. Use for inspector / detail
   *   panels where the user benefits from seeing the underlying list/page
   *   through the visible backdrop.
   *
   * Has no effect for `top` / `bottom` directions or below the `md` breakpoint —
   * those always render flush.
   */
  variant?: DrawerVariant;
}

function DrawerContent({
  className,
  children,
  variant = "flush",
  overlayClassName,
  ...props
}: DrawerContentProps) {
  return (
    <DrawerPortal>
      <DrawerOverlay className={overlayClassName} />
      {/* The viewport spans the screen to position the drawer, so it lets
          presses through and the popup takes them back: a modal drawer still
          blocks the page with Base UI's own backdrop, and a non-modal one
          (`modal={false}`) leaves the page beside it usable. */}
      <DrawerPrimitive.Viewport
        className="pointer-events-none fixed inset-0 z-(--z-drawer,40)"
        data-slot="drawer-viewport"
      >
        <DrawerPrimitive.Popup
          className={mergeClassName(
            cn(
              "group/drawer-content pointer-events-auto fixed z-(--z-drawer,40) flex flex-col bg-popover text-popover-foreground text-sm outline-none [--ks-table-surface:var(--popover)]",
              // Each drawer pads every edge it touches by the device's safe
              // area (0 unless the page sets `viewport-fit=cover`): the home
              // indicator and status bar on a phone held upright, the notch
              // on either side of one held sideways.
              // Bottom (swipeDirection="down", default) — home indicator, and
              // the notch in landscape
              "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:mt-24 data-[swipe-direction=down]:max-h-[80dvh] data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:border-t data-[swipe-direction=down]:pr-[env(safe-area-inset-right)] data-[swipe-direction=down]:pb-[env(safe-area-inset-bottom)] data-[swipe-direction=down]:pl-[env(safe-area-inset-left)]",
              // Top (swipeDirection="up") — status bar, and the notch in
              // landscape
              "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:mb-24 data-[swipe-direction=up]:max-h-[80dvh] data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:border-b data-[swipe-direction=up]:pt-[env(safe-area-inset-top)] data-[swipe-direction=up]:pr-[env(safe-area-inset-right)] data-[swipe-direction=up]:pl-[env(safe-area-inset-left)]",
              // Left (swipeDirection="left") — full height, so the status bar
              // and home indicator as well as the notch
              "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:w-3/4 data-[swipe-direction=left]:rounded-r-xl data-[swipe-direction=left]:border-r data-[swipe-direction=left]:pt-[env(safe-area-inset-top)] data-[swipe-direction=left]:pb-[env(safe-area-inset-bottom)] data-[swipe-direction=left]:pl-[env(safe-area-inset-left)] data-[swipe-direction=left]:sm:max-w-sm",
              // Right (swipeDirection="right") — mirrored
              "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:w-3/4 data-[swipe-direction=right]:rounded-l-xl data-[swipe-direction=right]:border-l data-[swipe-direction=right]:pt-[env(safe-area-inset-top)] data-[swipe-direction=right]:pr-[env(safe-area-inset-right)] data-[swipe-direction=right]:pb-[env(safe-area-inset-bottom)] data-[swipe-direction=right]:sm:max-w-sm",
              // Floating variant — overrides for side drawers at md+ only.
              // Right + floating: detach from right edge, all four corners rounded, full border (the always-on `border-l` already covers the inner edge), shadow, wider cap.
              "data-[variant=floating]:data-[swipe-direction=right]:md:top-3 data-[variant=floating]:data-[swipe-direction=right]:md:right-3 data-[variant=floating]:data-[swipe-direction=right]:md:bottom-3 data-[variant=floating]:data-[swipe-direction=right]:md:max-w-md data-[variant=floating]:data-[swipe-direction=right]:md:rounded-xl data-[variant=floating]:data-[swipe-direction=right]:md:border data-[variant=floating]:data-[swipe-direction=right]:md:shadow-lg",
              // Left + floating: same, mirrored.
              "data-[variant=floating]:data-[swipe-direction=left]:md:top-3 data-[variant=floating]:data-[swipe-direction=left]:md:bottom-3 data-[variant=floating]:data-[swipe-direction=left]:md:left-3 data-[variant=floating]:data-[swipe-direction=left]:md:max-w-md data-[variant=floating]:data-[swipe-direction=left]:md:rounded-xl data-[variant=floating]:data-[swipe-direction=left]:md:border data-[variant=floating]:data-[swipe-direction=left]:md:shadow-lg"
            ),
            className
          )}
          data-slot="drawer-content"
          data-variant={variant}
          {...props}
        >
          {/* Drag handle for bottom drawer */}
          <div className="mx-auto mt-4 hidden h-1 w-[50px] shrink-0 rounded-full bg-muted group-data-[swipe-direction=down]/drawer-content:block" />
          {/* Scrolls its own overflow so naive header/body/footer composition
              can't clip. Y only: `overflow-y: auto` alone promotes the default
              `overflow-x: visible` to `auto` (CSS Overflow L3), which paints a
              phantom gutter on macOS "Show scrollbars: Always" and makes Base
              UI report a bogus cross-axis scroll container, swallowing
              swipe-to-dismiss on diagonal drags. A nested `DrawerBody` shrinks
              to fit, so this region stays inert whenever one is present. */}
          <DrawerPrimitive.Content
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain"
            data-slot="drawer-inner-content"
          >
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPortal>
  );
}

// =============================================================================
// DrawerHeader
// =============================================================================
export interface DrawerHeaderProps extends React.ComponentProps<"div"> {}

function DrawerHeader({ className, ...props }: DrawerHeaderProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-0.5 p-4 group-data-[swipe-direction=down]/drawer-content:text-center group-data-[swipe-direction=up]/drawer-content:text-center md:gap-0.5 md:text-left",
        className
      )}
      data-slot="drawer-header"
      {...props}
    />
  );
}

// =============================================================================
// DrawerBody
// =============================================================================
export interface DrawerBodyProps extends React.ComponentProps<"div"> {}

/**
 * Scrolling middle region of a drawer.
 *
 * Place it between `DrawerHeader` and `DrawerFooter` when those should stay
 * pinned while the body scrolls. Without it, `DrawerContent`'s inner region
 * scrolls as a whole — content is still reachable, but the header and footer
 * scroll away with it.
 *
 * Ships horizontal padding only. `DrawerHeader` and `DrawerFooter` are already
 * `p-4`, so vertical padding here would double the gap against them; add `py-*`
 * via `className` for a body that stands alone.
 */
function DrawerBody({ className, ...props }: DrawerBodyProps) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4",
        className
      )}
      data-slot="drawer-body"
      {...props}
    />
  );
}

// =============================================================================
// DrawerFooter
// =============================================================================
export interface DrawerFooterProps extends React.ComponentProps<"div"> {}

// Stacked at every width (a sheet's actions run its full width), reversed
// like ModalFooter's and AlertDialogFooter's stacked state: children go
// Cancel first and the primary last, and the primary lands on top.
function DrawerFooter({ className, ...props }: DrawerFooterProps) {
  return (
    <div
      className={cn(
        "mt-auto flex shrink-0 flex-col-reverse gap-2 p-4",
        className
      )}
      data-slot="drawer-footer"
      {...props}
    />
  );
}

// =============================================================================
// DrawerTitle
// =============================================================================
export interface DrawerTitleProps extends DrawerPrimitive.Title.Props {}

function DrawerTitle({ className, ...props }: DrawerTitleProps) {
  return (
    <DrawerPrimitive.Title
      className={mergeClassName(
        "wrap-anywhere font-(family-name:--font-heading,inherit) font-medium text-base text-foreground",
        className
      )}
      data-slot="drawer-title"
      {...props}
    />
  );
}

// =============================================================================
// DrawerDescription
// =============================================================================
export interface DrawerDescriptionProps
  extends DrawerPrimitive.Description.Props {}

function DrawerDescription({ className, ...props }: DrawerDescriptionProps) {
  return (
    <DrawerPrimitive.Description
      className={mergeClassName(
        "wrap-anywhere text-muted-foreground text-sm",
        className
      )}
      data-slot="drawer-description"
      {...props}
    />
  );
}

// =============================================================================
// Exports
// =============================================================================
export {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
};
