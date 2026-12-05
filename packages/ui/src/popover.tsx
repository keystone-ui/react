"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type * as React from "react";
import { cn, mergeClassName } from "./utils";

// =============================================================================
// Popover (Root)
// =============================================================================
function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

// =============================================================================
// PopoverTrigger
// =============================================================================
export interface PopoverTriggerProps extends PopoverPrimitive.Trigger.Props {}

function PopoverTrigger({ className, ...props }: PopoverTriggerProps) {
  return (
    <PopoverPrimitive.Trigger
      className={className}
      data-slot="popover-trigger"
      {...props}
    />
  );
}

// =============================================================================
// PopoverContent
// =============================================================================
export interface PopoverContentProps extends PopoverPrimitive.Popup.Props {
  /**
   * Alignment of the content relative to the trigger
   * @default "center"
   */
  align?: "start" | "center" | "end";
  /**
   * Offset along the alignment axis
   * @default 0
   */
  alignOffset?: number;
  /**
   * Side of the trigger to position the popup
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  /**
   * Offset from the trigger
   * @default 4
   */
  sideOffset?: number;
}

// Content taller than the room beside the trigger (200% text, a short
// screen, a pasted description) scrolls instead of running off the screen,
// and a flick past its end stops there instead of scrolling the page behind
// the popup. An arrow sits outside the popup's box, where a scroller would
// clip it, so a popup holding a PopoverArrow keeps its unclipped box.
const POPUP_SCROLLS =
  "max-h-(--available-height) overflow-y-auto overflow-x-hidden overscroll-y-contain has-[[data-slot=popover-arrow]]:max-h-none has-[[data-slot=popover-arrow]]:overflow-visible";

// A className that sets its own overflow (a date picker's `w-auto
// overflow-hidden p-0`) keeps the popup's box as it was: under someone
// else's `overflow-hidden`, a height cap would cut the content off.
const OWN_OVERFLOW = /(?:^|[\s:!])overflow-/;

function setsOwnOverflow(className: PopoverContentProps["className"]) {
  return typeof className === "string" && OWN_OVERFLOW.test(className);
}

function PopoverContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        className="z-(--z-popover,60) outline-none"
        side={side}
        sideOffset={sideOffset}
      >
        <PopoverPrimitive.Popup
          className={mergeClassName(
            cn(
              "bg-popover text-popover-foreground ring-popup-ring [--ks-table-surface:var(--popover)]",
              "wrap-break-word w-72 max-w-(--available-width) origin-(--transform-origin) rounded-lg p-4 shadow-lg outline-none ring-1",
              !setsOwnOverflow(className) && POPUP_SCROLLS
            ),
            className
          )}
          data-slot="popover-content"
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

// =============================================================================
// PopoverHeader
// =============================================================================
export interface PopoverHeaderProps extends React.ComponentProps<"div"> {}

function PopoverHeader({ className, ...props }: PopoverHeaderProps) {
  return (
    <div
      className={cn("flex flex-col gap-1 pb-2", className)}
      data-slot="popover-header"
      {...props}
    />
  );
}

// =============================================================================
// PopoverTitle
// =============================================================================
export interface PopoverTitleProps extends PopoverPrimitive.Title.Props {}

function PopoverTitle({ className, ...props }: PopoverTitleProps) {
  return (
    <PopoverPrimitive.Title
      // wrap-anywhere: a title or description can carry an email, a URL or
      // a file name, also in a row beside a close button.
      className={mergeClassName("wrap-anywhere font-medium text-sm", className)}
      data-slot="popover-title"
      {...props}
    />
  );
}

// =============================================================================
// PopoverDescription
// =============================================================================
export interface PopoverDescriptionProps
  extends PopoverPrimitive.Description.Props {}

function PopoverDescription({ className, ...props }: PopoverDescriptionProps) {
  return (
    <PopoverPrimitive.Description
      className={mergeClassName(
        "wrap-anywhere text-muted-foreground text-sm",
        className
      )}
      data-slot="popover-description"
      {...props}
    />
  );
}

// =============================================================================
// PopoverClose
// =============================================================================
export interface PopoverCloseProps extends PopoverPrimitive.Close.Props {}

function PopoverClose({ className, ...props }: PopoverCloseProps) {
  return (
    <PopoverPrimitive.Close
      className={className}
      data-slot="popover-close"
      {...props}
    />
  );
}

// =============================================================================
// PopoverArrow
// =============================================================================
export interface PopoverArrowProps extends PopoverPrimitive.Arrow.Props {}

function PopoverArrow({ className, children, ...props }: PopoverArrowProps) {
  return (
    <PopoverPrimitive.Arrow
      className={mergeClassName(
        "data-[side=bottom]:top-[-8px] data-[side=left]:right-[-13px] data-[side=top]:bottom-[-8px] data-[side=right]:left-[-13px] data-[side=left]:rotate-90 data-[side=right]:-rotate-90 data-[side=top]:rotate-180",
        className
      )}
      data-slot="popover-arrow"
      {...props}
    >
      {children ?? <PopoverArrowSvg />}
    </PopoverPrimitive.Arrow>
  );
}

function PopoverArrowSvg(props: React.ComponentProps<"svg">) {
  return (
    <svg fill="none" height="10" viewBox="0 0 20 10" width="20" {...props}>
      <path
        className="fill-popover"
        d="M9.66437 2.60207L4.80758 6.97318C4.07308 7.63423 3.11989 8 2.13172 8H0V10H20V8H18.5349C17.5468 8 16.5936 7.63423 15.8591 6.97318L11.0023 2.60207C10.622 2.2598 10.0447 2.25979 9.66437 2.60207Z"
      />
      <path
        className="fill-popup-ring dark:fill-none"
        d="M8.99542 1.85876C9.75604 1.17425 10.9106 1.17422 11.6713 1.85878L16.5281 6.22989C17.0789 6.72568 17.7938 7.00001 18.5349 7.00001L15.89 7L11.0023 2.60207C10.622 2.2598 10.0447 2.2598 9.66436 2.60207L4.77734 7L2.13171 7.00001C2.87284 7.00001 3.58774 6.72568 4.13861 6.22989L8.99542 1.85876Z"
      />
      <path
        className="fill-none dark:fill-popup-ring"
        d="M10.3333 3.34539L5.47654 7.71648C4.55842 8.54279 3.36693 9 2.13172 9H0V8H2.13172C3.11989 8 4.07308 7.63423 4.80758 6.97318L9.66437 2.60207C10.0447 2.25979 10.622 2.2598 11.0023 2.60207L15.8591 6.97318C16.5936 7.63423 17.5468 8 18.5349 8H20V9H18.5349C17.2998 9 16.1083 8.54278 15.1901 7.71648L10.3333 3.34539Z"
      />
    </svg>
  );
}

export type { PopoverRootProps as PopoverProps } from "@base-ui/react/popover";
// =============================================================================
// Exports
// =============================================================================
export {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
