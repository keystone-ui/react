"use client";

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import type * as React from "react";
import { createContext, useContext, useState } from "react";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

// biome-ignore-start lint/suspicious/noExplicitAny: render/className accept Base UI's state generic, which varies per part
type RenderProp =
  | React.ReactElement
  | ((props: any, state: any) => React.ReactElement);
type ClassNameProp = string | ((state: any) => string);
// biome-ignore-end lint/suspicious/noExplicitAny: render/className accept Base UI's state generic, which varies per part

type CollapsibleRootBaseProps = Omit<
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Root>,
  "className" | "render"
>;

type CollapsibleTriggerBaseProps = Omit<
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Trigger>,
  "className" | "render"
>;

type CollapsiblePanelBaseProps = Omit<
  React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Panel>,
  "className" | "render" | "keepMounted" | "hiddenUntilFound"
>;

export type CollapsibleProps = CollapsibleRootBaseProps & {
  /** Optional class name or function that returns a class name */
  className?: ClassNameProp;
  /** Optional render function */
  render?: RenderProp;
};

export type CollapsibleTriggerProps = CollapsibleTriggerBaseProps & {
  /** Optional class name or function that returns a class name */
  className?: ClassNameProp;
  /** Optional render function */
  render?: RenderProp;
};

export type CollapsibleContentProps = CollapsiblePanelBaseProps & {
  /** Whether to keep the panel mounted when closed @default false */
  keepMounted?: boolean;
  /** Whether to use hidden="until-found" for browser search @default false */
  hiddenUntilFound?: boolean;
  /** Optional class name or function that returns a class name */
  className?: ClassNameProp;
  /** Optional render function */
  render?: RenderProp;
};

// ---------------------------------------------------------------------------
// Collapsible (root)
// ---------------------------------------------------------------------------

/**
 * Whether a trigger press came from the keyboard: Enter and Space dispatch a
 * click with no pointer detail, as Base UI tests for Menu and Popover.
 */
function isKeyboardToggle(
  eventDetails: CollapsiblePrimitive.Root.ChangeEventDetails
): boolean {
  return (
    eventDetails.reason === "trigger-press" &&
    (eventDetails.event as UIEvent | undefined)?.detail === 0
  );
}

/** Whether the panel last opened or closed from the keyboard. */
const CollapsibleInstantContext = createContext(false);

/**
 * A panel opened or closed from the keyboard shows or hides at once
 * (`data-instant` on the content, which base.css reads), like a Menu or a
 * Popover: a keyboard user toggling sections is not kept waiting.
 */
const Collapsible = ({
  className,
  onOpenChange,
  ref,
  ...props
}: CollapsibleProps &
  React.RefAttributes<
    React.ComponentRef<typeof CollapsiblePrimitive.Root>
  >) => {
  const [instant, setInstant] = useState(false);
  return (
    <CollapsibleInstantContext value={instant}>
      <CollapsiblePrimitive.Root
        className={className}
        data-slot="collapsible"
        onOpenChange={(open, eventDetails) => {
          setInstant(isKeyboardToggle(eventDetails));
          onOpenChange?.(open, eventDetails);
        }}
        ref={ref}
        {...props}
      />
    </CollapsibleInstantContext>
  );
};

Collapsible.displayName = "Collapsible";

// ---------------------------------------------------------------------------
// CollapsibleTrigger
// ---------------------------------------------------------------------------

const CollapsibleTrigger = ({
  className,
  ref,
  ...props
}: CollapsibleTriggerProps &
  React.RefAttributes<
    React.ComponentRef<typeof CollapsiblePrimitive.Trigger>
  >) => (
  <CollapsiblePrimitive.Trigger
    className={className}
    data-slot="collapsible-trigger"
    ref={ref}
    {...props}
  />
);

CollapsibleTrigger.displayName = "CollapsibleTrigger";

// ---------------------------------------------------------------------------
// CollapsibleContent
// ---------------------------------------------------------------------------

const CollapsibleContent = ({
  className,
  ref,
  ...props
}: CollapsibleContentProps &
  React.RefAttributes<
    React.ComponentRef<typeof CollapsiblePrimitive.Panel>
  >) => {
  const instant = useContext(CollapsibleInstantContext);
  const baseClasses = cn(
    "overflow-hidden",
    // CSS transition on height — smoothly cancellable mid-animation.
    // base.css drops it under reduced motion and on a keyboard toggle.
    "h-[var(--collapsible-panel-height)] transition-[height] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
    // Enter: start from 0 height
    "data-[starting-style]:h-0",
    // Exit: collapse to 0 height
    "data-[ending-style]:h-0"
  );

  return (
    <CollapsiblePrimitive.Panel
      className={mergeClassName(baseClasses, className)}
      data-instant={instant ? "" : undefined}
      data-slot="collapsible-content"
      keepMounted
      ref={ref}
      {...props}
    />
  );
};

CollapsibleContent.displayName = "CollapsibleContent";

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
