"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "./utils";

/*
 * The surface a chat message is written on. `Bubble` sets the tone and side;
 * `BubbleContent` is the painted box, and can render as a button or link when
 * the whole bubble is pressable (a suggestion, a retry). Several bubbles from
 * one sender go in a `BubbleGroup`.
 *
 * Adapted from shadcn/ui's Bubble (MIT).
 */

/** Consecutive bubbles from one sender. */
function BubbleGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-1", className)}
      data-slot="bubble-group"
      {...props}
    />
  );
}

// With reactions, the bubble is a one-column grid: the content in one row and
// the pill in the row on its reactions side (see `bubbleReactionsVariants`).
// The pill is in flow, so a pill wider than a short reply ("ok") widens the
// bubble instead of hanging off its start edge over the avatar.
const bubbleVariants = cva(
  "group/bubble relative flex w-fit min-w-0 max-w-[80%] flex-col gap-1 has-[>[data-slot=bubble-reactions]]:grid has-[>[data-slot=bubble-reactions]]:gap-0 has-[>[data-slot=bubble-reactions]]:*:col-start-1 data-[variant=ghost]:max-w-full data-[align=end]:self-end group-data-[align=end]/message:self-end",
  {
    variants: {
      variant: {
        // `hover:` after the arbitrary part, never `:hover` inside it: only
        // the variant is gated to a mouse, so a tapped bubble does not stay
        // in its hover tone. `active:` gives a touch press the same tone, so
        // the browser's tap highlight is off on a pressable bubble. A plain
        // bubble keeps it (the property inherits, and a link in the message
        // text draws no press of its own), and so does a ghost bubble, which
        // has no tone.
        default:
          "*:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground [&>[data-slot=bubble-content]:is(button,a)]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=bubble-content]:is(button,a)]:hover:bg-primary/90 [&>[data-slot=bubble-content]:is(button,a)]:active:bg-primary/90",
        secondary:
          "*:data-[slot=bubble-content]:bg-secondary *:data-[slot=bubble-content]:text-secondary-foreground [&>[data-slot=bubble-content]:is(button,a)]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=bubble-content]:is(button,a)]:hover:bg-secondary-hover [&>[data-slot=bubble-content]:is(button,a)]:active:bg-secondary-hover",
        muted:
          "*:data-[slot=bubble-content]:bg-muted *:data-[slot=bubble-content]:text-foreground [&>[data-slot=bubble-content]:is(button,a)]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=bubble-content]:is(button,a)]:hover:bg-accent [&>[data-slot=bubble-content]:is(button,a)]:active:bg-accent",
        outline:
          "*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-background [&>[data-slot=bubble-content]:is(button,a)]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=bubble-content]:is(button,a)]:hover:bg-accent [&>[data-slot=bubble-content]:is(button,a)]:active:bg-accent",
        ghost:
          "*:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:border-0 *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0",
        destructive:
          "*:data-[slot=bubble-content]:bg-destructive/10 *:data-[slot=bubble-content]:text-destructive [&>[data-slot=bubble-content]:is(button,a)]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=bubble-content]:is(button,a)]:hover:bg-destructive/15 [&>[data-slot=bubble-content]:is(button,a)]:active:bg-destructive/15",
      },
    },
    defaultVariants: {
      variant: "muted",
    },
  }
);

type BubbleVariant = NonNullable<
  VariantProps<typeof bubbleVariants>["variant"]
>;

interface BubbleProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof bubbleVariants> {
  /**
   * Which side the bubble sits on. Inside a `Message`, the message's own
   * `align` already places it.
   * @default "start"
   */
  align?: "start" | "end";
}

function Bubble({
  align = "start",
  className,
  variant = "muted",
  ...props
}: BubbleProps) {
  return (
    <div
      className={cn(bubbleVariants({ variant }), className)}
      data-align={align}
      data-slot="bubble"
      data-variant={variant}
      {...props}
    />
  );
}

type BubbleContentProps = useRender.ComponentProps<"div">;

/**
 * The painted box. Pass `render={<button type="button" />}` or
 * `render={<a href="…" />}` to make the whole bubble pressable; it then gets
 * the outline focus ring and a hover tone.
 */
function BubbleContent({ className, render, ...props }: BubbleContentProps) {
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "wrap-break-word w-fit min-w-0 max-w-full overflow-hidden rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed group-data-[align=end]/bubble:self-end group-data-[align=end]/bubble:justify-self-end group-data-[align=end]/message:justify-self-end [&_pre]:overflow-x-auto [a,button]:cursor-pointer [a,button]:touch-manipulation [a,button]:text-start [a,button]:transition-[background-color,color] [a,button]:duration-(--duration-fast,125ms) [a,button]:ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [a,button]:focus-visible:outline-2 [a,button]:focus-visible:outline-ring/50 [a,button]:focus-visible:outline-offset-2",
          className
        ),
      },
      props
    ),
    render,
    state: {
      slot: "bubble-content",
    },
  });
}

// In its own row of the bubble's grid (see `bubbleVariants`), aligned to a
// corner. Its first row of reactions, one line plus `py-0.5` (1lh + 0.25rem),
// reaches a quarter into the content and three quarters out past the bubble,
// through negative margins that cancel that row's height, so one row takes
// width but no height. As a corner-aligned grid item it is as wide as its
// reactions, so it widens a short reply's bubble; past the bubble's cap it
// wraps whole reactions onto more rows, each count still beside its emoji
// (`whitespace-nowrap`), and only those extra rows take height. No `w-max`: a
// max-content width would set the grid track's minimum and push the pill out
// of the bubble on a wide emoji font.
const bubbleReactionsVariants = cva(
  "relative z-1 flex shrink-0 flex-wrap items-center justify-center gap-1 whitespace-nowrap rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-background has-[button]:p-0",
  {
    variants: {
      side: {
        top: "row-start-1 -mt-[calc(0.75lh+0.1875rem)] -mb-[calc(0.25lh+0.0625rem)]",
        bottom:
          "row-start-2 -mt-[calc(0.25lh+0.0625rem)] -mb-[calc(0.75lh+0.1875rem)]",
      },
      align: {
        start: "ms-3 justify-self-start",
        end: "me-3 justify-self-end",
      },
    },
    defaultVariants: {
      side: "bottom",
      align: "end",
    },
  }
);

interface BubbleReactionsProps extends React.ComponentProps<"div"> {
  /** @default "end" */
  align?: "start" | "end";
  /** @default "bottom" */
  side?: "top" | "bottom";
}

/**
 * Emoji reactions pinned to a bubble's edge, ringed in `--background`. Inside
 * a filled card, pass `className="ring-card"` so the ring matches the surface.
 */
function BubbleReactions({
  align = "end",
  className,
  side = "bottom",
  ...props
}: BubbleReactionsProps) {
  return (
    <div
      className={cn(bubbleReactionsVariants({ side, align }), className)}
      data-align={align}
      data-side={side}
      data-slot="bubble-reactions"
      {...props}
    />
  );
}

export type {
  BubbleContentProps,
  BubbleProps,
  BubbleReactionsProps,
  BubbleVariant,
};
export { Bubble, BubbleContent, BubbleGroup, BubbleReactions, bubbleVariants };
