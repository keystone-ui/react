"use client";

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import type * as React from "react";
import { Button } from "./button";
import { cn, mergeClassName } from "./utils";

// =============================================================================
// AlertDialog (Root)
// =============================================================================
function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

// =============================================================================
// AlertDialogTrigger
// =============================================================================
export interface AlertDialogTriggerProps
  extends AlertDialogPrimitive.Trigger.Props {}

function AlertDialogTrigger({ ...props }: AlertDialogTriggerProps) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  );
}

// =============================================================================
// AlertDialogPortal
// =============================================================================
export interface AlertDialogPortalProps
  extends AlertDialogPrimitive.Portal.Props {}

function AlertDialogPortal({ ...props }: AlertDialogPortalProps) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

// =============================================================================
// AlertDialogOverlay
// =============================================================================
export interface AlertDialogOverlayProps
  extends AlertDialogPrimitive.Backdrop.Props {}

function AlertDialogOverlay({ className, ...props }: AlertDialogOverlayProps) {
  return (
    <AlertDialogPrimitive.Backdrop
      className={mergeClassName(
        "fixed inset-0 z-[var(--z-modal,50)] bg-black/50",
        className
      )}
      data-slot="alert-dialog-overlay"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogContent
// =============================================================================
export interface AlertDialogContentProps
  extends AlertDialogPrimitive.Popup.Props {
  /**
   * Classes for the overlay (backdrop) this part renders behind itself,
   * merged over its defaults so yours win: `bg-black/20` lightens it,
   * `hidden` removes it.
   *
   * Hiding it is visual only. An alert dialog is always modal: the
   * page behind stays inert and scroll-locked while it is open, with or
   * without the overlay.
   */
  overlayClassName?: string;
  /**
   * The size of the alert dialog.
   * - `"default"` — standard width (max-w-xs on mobile, sm:max-w-sm on desktop)
   * - `"sm"` — compact width (max-w-xs at all breakpoints)
   * @default "default"
   */
  size?: "default" | "sm";
}

function AlertDialogContent({
  className,
  size = "default",
  overlayClassName,
  ...props
}: AlertDialogContentProps) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay className={overlayClassName} />
      <AlertDialogPrimitive.Popup
        className={mergeClassName(
          cn(
            "group/alert-dialog-content fixed top-[50%] left-[50%] z-[var(--z-modal,50)] grid -translate-x-[50%] -translate-y-[50%] gap-4 rounded-xl bg-popover p-4 text-popover-foreground shadow-lg outline-none ring-1 ring-popup-ring [--ks-table-surface:var(--popover)] data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm",
            // A 1rem margin from the viewport's edges, as Modal keeps, and a
            // height cap that scrolls: a long description or 200% text on a
            // short screen otherwise pushes the title and the actions off it.
            // The margin grows to the device's safe area (status bar, home
            // indicator, a landscape notch) when that is larger; centred, so
            // each axis keeps the larger of its two insets.
            "max-h-[calc(100dvh-2*max(1rem,env(safe-area-inset-top),env(safe-area-inset-bottom)))] w-[calc(100%-2*max(1rem,env(safe-area-inset-left),env(safe-area-inset-right)))] overflow-y-auto overscroll-contain",
            // One minmax(0,1fr) track: an unbreakable name in the title cannot
            // widen the popup past its max-width.
            "grid-cols-1"
          ),
          className
        )}
        data-size={size}
        data-slot="alert-dialog-content"
        {...props}
      />
    </AlertDialogPortal>
  );
}

// =============================================================================
// AlertDialogHeader
// =============================================================================
export interface AlertDialogHeaderProps extends React.ComponentProps<"div"> {}

function AlertDialogHeader({ className, ...props }: AlertDialogHeaderProps) {
  return (
    <div
      className={cn(
        "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
        className
      )}
      data-slot="alert-dialog-header"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogFooter
// =============================================================================
export interface AlertDialogFooterProps extends React.ComponentProps<"div"> {}

function AlertDialogFooter({ className, ...props }: AlertDialogFooterProps) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      data-slot="alert-dialog-footer"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogMedia
// =============================================================================
export interface AlertDialogMediaProps extends React.ComponentProps<"div"> {}

function AlertDialogMedia({ className, ...props }: AlertDialogMediaProps) {
  return (
    <div
      className={cn(
        "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
        className
      )}
      data-slot="alert-dialog-media"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogTitle
// =============================================================================
export interface AlertDialogTitleProps
  extends React.ComponentProps<typeof AlertDialogPrimitive.Title> {}

function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <AlertDialogPrimitive.Title
      className={mergeClassName(
        "wrap-anywhere font-(family-name:--font-heading,inherit) font-medium text-base sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
        className
      )}
      data-slot="alert-dialog-title"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogDescription
// =============================================================================
export interface AlertDialogDescriptionProps
  extends React.ComponentProps<typeof AlertDialogPrimitive.Description> {}

function AlertDialogDescription({
  className,
  ...props
}: AlertDialogDescriptionProps) {
  return (
    <AlertDialogPrimitive.Description
      className={mergeClassName(
        "wrap-anywhere text-balance text-muted-foreground text-sm md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground *:[a]:active:text-foreground",
        className
      )}
      data-slot="alert-dialog-description"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogAction
// =============================================================================
export interface AlertDialogActionProps
  extends React.ComponentProps<typeof Button> {}

function AlertDialogAction({ className, ...props }: AlertDialogActionProps) {
  return (
    <Button
      className={mergeClassName("", className)}
      data-slot="alert-dialog-action"
      {...props}
    />
  );
}

// =============================================================================
// AlertDialogCancel
// =============================================================================
export interface AlertDialogCancelProps
  extends AlertDialogPrimitive.Close.Props,
    Pick<React.ComponentProps<typeof Button>, "variant" | "size"> {}

function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: AlertDialogCancelProps) {
  return (
    <AlertDialogPrimitive.Close
      className={mergeClassName("", className)}
      data-slot="alert-dialog-cancel"
      render={<Button size={size} variant={variant} />}
      {...props}
    />
  );
}

// =============================================================================
// Exports
// =============================================================================
export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
};
