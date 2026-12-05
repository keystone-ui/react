"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "./utils";

/*
 * A note between the messages of a thread: a day divider ("Today"), an event
 * ("Agent joined", "Handed to a person") or a live status ("Thinking"). It
 * has no role of its own. Pass `role="status"` to a marker whose text changes
 * while the person watches, so the change is announced.
 *
 * Adapted from shadcn/ui's Marker (MIT).
 */

const markerVariants = cva(
  "group/marker relative flex min-h-4 w-full items-center gap-2 text-start text-muted-foreground text-sm [&_svg:not([class*='size-'])]:size-4 [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground [a]:active:text-foreground",
  {
    variants: {
      variant: {
        default: "",
        separator:
          "before:me-1 before:h-px before:min-w-0 before:flex-1 before:bg-border after:ms-1 after:h-px after:min-w-0 after:flex-1 after:bg-border",
        border: "border-border border-b pb-2",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

type MarkerProps = useRender.ComponentProps<"div"> &
  VariantProps<typeof markerVariants>;

/**
 * The row. `variant="separator"` centres the content between two rules, for
 * a day divider; `border` underlines the row. Pass `render` to make it a
 * link or a button.
 */
function Marker({
  className,
  render,
  variant = "default",
  ...props
}: MarkerProps) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(markerVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "marker",
      variant,
    },
  });
}

/**
 * A decorative icon or `Spinner` before the text. Hidden from assistive
 * technology. Its box is one line tall and sits at the top of the row, so the
 * icon stays beside the first line of a label that wraps.
 */
function MarkerIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-lh w-4 shrink-0 items-center justify-center self-start [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      data-slot="marker-icon"
      {...props}
    />
  );
}

/**
 * The text. Add `ks-shimmer` for a status that is still running. In a
 * separator it keeps its natural width while it fits and shrinks to wrap
 * when it does not, so a long label never pushes the row wider.
 */
function MarkerContent({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "wrap-break-word min-w-0 group-data-[variant=separator]/marker:flex-initial group-data-[variant=separator]/marker:text-center *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground *:[a]:active:text-foreground",
        className
      )}
      data-slot="marker-content"
      {...props}
    />
  );
}

export type { MarkerProps };
export { Marker, MarkerContent, MarkerIcon, markerVariants };
