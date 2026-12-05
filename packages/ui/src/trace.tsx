"use client";

// Adapted from shadcn/ui's trace (MIT). Keystone changes: hover is gated
// through the `hover:` variant (never a `:hover` inside an arbitrary
// selector), focus uses the outline pattern, sides are logical, the running
// shimmer is `ks-shimmer` (frozen by reduced motion through the duration
// tokens), and the collapsible parts sit on Keystone's Collapsible.

import { ChevronRight } from "lucide-react";
import type * as React from "react";
import { Children } from "react";

import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  type CollapsibleProps,
  CollapsibleTrigger,
  type CollapsibleTriggerProps,
} from "./collapsible";
import { cn, mergeClassName } from "./utils";

// =============================================================================
// Trace (Root)
// =============================================================================
export interface TraceProps extends React.ComponentProps<"div"> {}

/**
 * A list of rows. Any element that directly wraps a `TraceLine` (a link, or a
 * Modal, Drawer or Popover trigger) is styled as a row: it shrinks to the
 * line, takes the focus outline, and lifts the line to the foreground on
 * hover.
 */
function Trace({ className, ...props }: TraceProps) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-col gap-2",
        "*:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:cursor-pointer *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:text-start",
        "*:has-[>[data-slot=trace-line]]:focus-visible:outline-2 *:has-[>[data-slot=trace-line]]:focus-visible:outline-ring/50 *:has-[>[data-slot=trace-line]]:focus-visible:outline-offset-2",
        // A press lifts the line as hover does: the feedback on a phone.
        "*:has-[>[data-slot=trace-line]]:touch-manipulation *:has-[>[data-slot=trace-line]]:active:*:data-[slot=trace-line]:not-data-[status=error]:text-foreground *:has-[>[data-slot=trace-line]]:hover:*:data-[slot=trace-line]:not-data-[status=error]:text-foreground",
        className
      )}
      data-slot="trace"
      {...props}
    />
  );
}

// =============================================================================
// TraceLine
// =============================================================================
export type TraceStatus = "running" | "error" | "pending";

export interface TraceLineProps extends React.ComponentProps<"span"> {
  /**
   * The state of the work the line reports. Leave it unset for work that is
   * done.
   */
  status?: TraceStatus;
}

function TraceLine({ className, status, ...props }: TraceLineProps) {
  return (
    <span
      className={cn(
        "flex w-fit min-w-0 max-w-full items-center gap-2 text-muted-foreground text-sm",
        "transition-[color,opacity] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "in-[a,button]:cursor-pointer",
        "data-[status=error]:text-destructive data-[status=pending]:opacity-60",
        "data-[status=running]:*:data-[slot=trace-title]:ks-shimmer",
        className
      )}
      data-slot="trace-line"
      data-status={status}
      {...props}
    />
  );
}

// =============================================================================
// TraceIcon
// =============================================================================
export interface TraceIconProps extends React.ComponentProps<"span"> {}

/**
 * A decorative icon slot. Before the title it names the action; after the
 * title it is an indicator (a chevron, an external-link arrow).
 */
function TraceIcon({ className, ...props }: TraceIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [[data-slot=trace-title]~&]:-ms-1",
        className
      )}
      data-slot="trace-icon"
      {...props}
    />
  );
}

// =============================================================================
// TraceTitle
// =============================================================================
export interface TraceTitleProps extends React.ComponentProps<"span"> {}

/**
 * The plain text of `children`: its strings and numbers joined, as
 * `{verb} {command}` renders them, with whitespace collapsed the way the line
 * shows it. Element children are left out, because their text may be for
 * screen readers only ("opens in a new tab"). `undefined` when there is none.
 */
function textOf(children: React.ReactNode): string | undefined {
  let text = "";
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    }
  }
  return text.replace(/\s+/g, " ").trim() || undefined;
}

/**
 * One sentence on one line. It truncates, and shimmers while running. Its
 * text children become the `title`, so a cut command or path can still be
 * read in full; pass `title` yourself when the text sits in elements.
 */
function TraceTitle({ children, className, title, ...props }: TraceTitleProps) {
  return (
    <span
      className={cn("min-w-0 truncate", className)}
      data-slot="trace-title"
      title={title ?? textOf(children)}
      {...props}
    >
      {children}
    </span>
  );
}

// =============================================================================
// TraceDescription
// =============================================================================
export interface TraceDescriptionProps extends React.ComponentProps<"span"> {}

/**
 * Secondary text after the title: a count, a duration, a diff stat. It keeps
 * its width while the title gives way. Only past the line less 4rem (room for
 * the icon and the start of the title), such as an error name at 200% text,
 * is it cut too, with its text as the `title`.
 */
function TraceDescription({
  children,
  className,
  title,
  ...props
}: TraceDescriptionProps) {
  return (
    <span
      className={cn(
        "min-w-0 max-w-[calc(100%-4rem)] shrink-0 truncate in-data-[status=error]:text-destructive text-muted-foreground tabular-nums",
        className
      )}
      data-slot="trace-description"
      title={title ?? textOf(children)}
      {...props}
    >
      {children}
    </span>
  );
}

// =============================================================================
// TraceCollapsible
// =============================================================================
type TraceCollapsibleOpenProps =
  | { open?: undefined }
  | {
      open: boolean;
      onOpenChange: NonNullable<CollapsibleProps["onOpenChange"]>;
    };

export type TraceCollapsibleProps = Omit<CollapsibleProps, "open"> &
  TraceCollapsibleOpenProps;

/**
 * A row that expands. A controlled `open` must come with `onOpenChange`, so
 * the reader's click is never swallowed.
 */
function TraceCollapsible({ className, ...props }: TraceCollapsibleProps) {
  return (
    <Collapsible
      className={mergeClassName("flex w-full min-w-0 flex-col", className)}
      data-slot="trace-collapsible"
      {...props}
    />
  );
}

// =============================================================================
// TraceCollapsibleTrigger
// =============================================================================
export interface TraceCollapsibleTriggerProps extends CollapsibleTriggerProps {}

function TraceCollapsibleTrigger({
  className,
  children,
  ...props
}: TraceCollapsibleTriggerProps) {
  return (
    <CollapsibleTrigger
      className={mergeClassName(
        cn(
          "group/trace-trigger flex w-fit min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-md text-start text-muted-foreground",
          "transition-[color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
          // The press lifts the line as hover does, the feedback on a phone,
          // where hover never applies. The text stays selectable: a step's
          // title is content someone may copy.
          "touch-manipulation hover:not-has-data-[status=error]:text-foreground active:not-has-data-[status=error]:text-foreground active:*:data-[slot=trace-line]:not-data-[status=error]:text-foreground hover:*:data-[slot=trace-line]:not-data-[status=error]:text-foreground",
          "has-data-[status=error]:text-destructive"
        ),
        className
      )}
      data-slot="trace-collapsible-trigger"
      {...props}
    >
      {children}
      <TraceIcon data-slot="trace-collapsible-chevron">
        <ChevronRight className="transition-[rotate] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-data-[panel-open]/trace-trigger:rotate-90 rtl:not-group-data-[panel-open]/trace-trigger:rotate-180" />
      </TraceIcon>
    </CollapsibleTrigger>
  );
}

// =============================================================================
// TraceCollapsibleContent
// =============================================================================
export interface TraceCollapsibleContentProps
  extends Omit<CollapsibleContentProps, "className"> {
  /** Classes for the inner detail column (the one with the guide line). */
  className?: string;
}

/**
 * The detail of a row that expands. It stays mounted while closed (hidden
 * from the page and assistive tech), so nested rows keep their open state.
 * Its indent grows with the text only in a row at least 20rem wide, so
 * nested detail stays readable at large text sizes on a narrow screen.
 */
function TraceCollapsibleContent({
  className,
  children,
  keepMounted = true,
  ...props
}: TraceCollapsibleContentProps) {
  // The indent: a guide line under the row's icon (half the icon, less the
  // 1px line), 1rem before the detail and 0.25rem after it. Each part is
  // capped at its share of a 20rem row (2.5%, 5%, 1.25%), so in a narrower
  // row large text stops widening it, and floored at its size at 16px text,
  // so nothing changes at the default text size. Three levels deep at 200%
  // text in a 320px row, the detail keeps 236px instead of 152px.
  // Percentages, not a container query: inline-size containment would
  // collapse a Trace in a parent that sizes to its content (a w-fit
  // bubble). The floor matters there too: such a parent counts a percentage
  // indent as 0, and without the floor would cut nested titles at 100% text.
  return (
    <CollapsibleContent
      className="min-w-0"
      data-slot="trace-collapsible-content"
      keepMounted={keepMounted}
      {...props}
    >
      <div
        className={cn(
          "wrap-break-word mt-2 mb-1 min-w-0 border-s text-muted-foreground text-sm leading-relaxed",
          "ms-[calc(min(--spacing(2),max(8px,2.5%))-1px)] ps-[min(--spacing(4),max(16px,5%))] pe-[min(--spacing(1),max(4px,1.25%))]",
          className
        )}
        data-slot="trace-collapsible-content-inner"
      >
        {children}
      </div>
    </CollapsibleContent>
  );
}

// =============================================================================
// Exports
// =============================================================================
export {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
};
