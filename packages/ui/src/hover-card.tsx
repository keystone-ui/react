"use client";

// Adapted from shadcn/ui's hover-card (MIT), rebuilt on Keystone's popup
// conventions: the Positioner carries the z-index token, the Popup paints the
// popover surface and scales from Base UI's --transform-origin, and the
// enter/exit transition lives in base.css with the other surface popups.

import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";

import { cn, mergeClassName } from "./utils";

// =============================================================================
// HoverCard (Root)
// =============================================================================
export interface HoverCardProps extends PreviewCardPrimitive.Root.Props {}

function HoverCard({ ...props }: HoverCardProps) {
  return <PreviewCardPrimitive.Root data-slot="hover-card" {...props} />;
}

// =============================================================================
// HoverCardTrigger
// =============================================================================
export interface HoverCardTriggerProps
  extends PreviewCardPrimitive.Trigger.Props {
  /**
   * How long the card stays open after the pointer leaves, in milliseconds.
   * @default 300
   */
  closeDelay?: number;
  /**
   * How long the pointer or keyboard focus rests on the trigger before the
   * card opens, in milliseconds.
   * @default 600
   */
  delay?: number;
}

function HoverCardTrigger({
  className,
  delay = 600,
  closeDelay = 300,
  ...props
}: HoverCardTriggerProps) {
  return (
    <PreviewCardPrimitive.Trigger
      // wrap-anywhere: the trigger is usually a mention or a link inside a
      // sentence, and a long handle or URL must wrap with the sentence.
      className={mergeClassName("wrap-anywhere", className)}
      closeDelay={closeDelay}
      data-slot="hover-card-trigger"
      delay={delay}
      {...props}
    />
  );
}

// =============================================================================
// HoverCardContent
// =============================================================================
export interface HoverCardContentProps
  extends PreviewCardPrimitive.Popup.Props {
  /**
   * Alignment of the card relative to the trigger
   * @default "center"
   */
  align?: "start" | "center" | "end";
  /**
   * Offset along the alignment axis
   * @default 0
   */
  alignOffset?: number;
  /**
   * Side of the trigger to position the card
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  /**
   * Offset from the trigger
   * @default 4
   */
  sideOffset?: number;
}

// A card taller than the room beside its trigger (200% text, a long bio)
// scrolls instead of running off the screen.
const CARD_SCROLLS =
  "max-h-(--available-height) overflow-y-auto overflow-x-hidden";

// A className that sets its own overflow keeps the card's box as it was:
// under someone else's `overflow-hidden`, a height cap would cut the
// content off.
const OWN_OVERFLOW = /(?:^|[\s:!])overflow-/;

function setsOwnOverflow(className: HoverCardContentProps["className"]) {
  return typeof className === "string" && OWN_OVERFLOW.test(className);
}

function HoverCardContent({
  className,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: HoverCardContentProps) {
  return (
    <PreviewCardPrimitive.Portal>
      <PreviewCardPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        className="z-(--z-popover,60) outline-none"
        side={side}
        sideOffset={sideOffset}
      >
        <PreviewCardPrimitive.Popup
          className={mergeClassName(
            cn(
              "bg-popover text-popover-foreground ring-popup-ring [--ks-table-surface:var(--popover)]",
              // wrap-break-word: a name, an email or a URL wraps inside the
              // card.
              "wrap-break-word w-64 max-w-(--available-width) origin-(--transform-origin) rounded-lg p-4 text-sm shadow-lg outline-none ring-1",
              !setsOwnOverflow(className) && CARD_SCROLLS
            ),
            className
          )}
          data-slot="hover-card-content"
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  );
}

// =============================================================================
// Exports
// =============================================================================
export { HoverCard, HoverCardContent, HoverCardTrigger };
