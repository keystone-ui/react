"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type * as React from "react";
import { useId } from "react";

import { cn } from "./utils";

// =============================================================================
// Timeline
// =============================================================================

export interface TimelineProps extends React.ComponentProps<"ol"> {
  /**
   * Row height, on the control ladder: `default` rows are 40px, `sm` rows
   * 32px. A row that wraps grows; the marker stays beside its first line.
   * @default "default"
   */
  size?: "default" | "sm";
}

/**
 * An ordered list of events, in the order you supply them: an activity
 * feed, a record's history, an audit log.
 *
 * Put `TimelineItem`s straight inside it, or `TimelineGroup`s that each hold
 * their own items under a heading ("Earlier this month"). A line joins each
 * item's marker to the next one's within a list; it doesn't cross a group
 * heading, and the last item of a list has none.
 */
const Timeline = ({
  className,
  size = "default",
  ref,
  ...props
}: TimelineProps & React.RefAttributes<HTMLOListElement>) => (
  <ol
    className={cn(
      // Groups are spaced apart; items placed straight in the timeline sit
      // flush, since their own padding spaces them.
      "group/timeline flex flex-col gap-6 text-sm has-[>[data-slot=timeline-item]]:gap-0",
      // A size container, so a narrow timeline (a phone at 200% text) can
      // move each time under its event (see TimelineTime). `w-full` keeps
      // it from collapsing where a shrink-to-fit parent would size it from
      // its content, which a size container no longer reports.
      "@container/timeline w-full",
      className
    )}
    data-size={size}
    data-slot="timeline"
    ref={ref}
    {...props}
  />
);

Timeline.displayName = "Timeline";

// =============================================================================
// TimelineGroup
// =============================================================================

export interface TimelineGroupProps
  extends Omit<React.ComponentProps<"li">, "title"> {
  /** The group's heading, such as "September". */
  label: React.ReactNode;
}

/**
 * A run of events under a heading. Renders an `li` of the timeline holding
 * the heading and a nested list labelled by it, so a screen reader announces
 * the heading with the list.
 */
const TimelineGroup = ({
  children,
  className,
  label,
  ref,
  ...props
}: TimelineGroupProps & React.RefAttributes<HTMLLIElement>) => {
  const labelId = useId();
  return (
    <li
      className={cn("flex flex-col gap-1", className)}
      data-slot="timeline-group"
      ref={ref}
      {...props}
    >
      <div
        className="font-medium text-foreground"
        data-slot="timeline-group-label"
        id={labelId}
      >
        {label}
      </div>
      <ol aria-labelledby={labelId} className="flex flex-col">
        {children}
      </ol>
    </li>
  );
};

TimelineGroup.displayName = "TimelineGroup";

// =============================================================================
// TimelineItem
// =============================================================================

export interface TimelineItemProps extends React.ComponentProps<"li"> {}

/**
 * One event: a `TimelineMarker`, the `TimelineContent` and optionally a
 * `TimelineTime`, in three columns. The vertical padding plus the 24px
 * marker make a 40px row (32px with a 20px marker at `size="sm"`).
 */
const TimelineItem = ({
  className,
  ref,
  ...props
}: TimelineItemProps & React.RefAttributes<HTMLLIElement>) => (
  <li
    className={cn(
      "group/timeline-item grid min-h-(--ks-control-md,2.5rem) grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 py-2 group-data-[size=sm]/timeline:min-h-(--ks-control-sm,2rem) group-data-[size=sm]/timeline:py-1.5",
      className
    )}
    data-slot="timeline-item"
    ref={ref}
    {...props}
  />
);

TimelineItem.displayName = "TimelineItem";

// =============================================================================
// TimelineMarker
// =============================================================================

export interface TimelineMarkerProps extends React.ComponentProps<"span"> {}

/**
 * The item's marker, and the line down to the next item's marker.
 *
 * Holds an avatar, an icon or a company mark, centred in a 24px slot (20px
 * at `size="sm"`). Leave it empty for a plain dot. It is decorative: name
 * who or what in the content, not only in the marker.
 */
const TimelineMarker = ({
  children,
  className,
  ref,
  ...props
}: TimelineMarkerProps & React.RefAttributes<HTMLSpanElement>) => (
  <span
    // Spans the time's own row too in a narrow timeline, so the connector
    // still runs on to the next marker.
    className="col-start-1 @max-3xs/timeline:row-span-2 row-start-1 flex flex-col items-center self-stretch"
    data-slot="timeline-marker-column"
  >
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-6 shrink-0 items-center justify-center text-muted-foreground group-data-[size=sm]/timeline:size-5 [&_svg:not([class*='size-'])]:size-4",
        // An empty marker draws a dot.
        "empty:after:size-2 empty:after:rounded-full empty:after:bg-muted-foreground/60 empty:after:content-['']",
        className
      )}
      data-slot="timeline-marker"
      ref={ref}
      {...props}
    >
      {children}
    </span>
    {/* Runs to this item's bottom edge and on through the next item's top
        padding, stopping 4px short of its marker: 8 + 8 - 4 = 12px past the
        bottom (6 + 6 - 4 = 8px at sm). The last item of a list has none. */}
    <span
      aria-hidden="true"
      className="mt-1 -mb-3 w-px flex-1 bg-border group-last/timeline-item:hidden group-data-[size=sm]/timeline:-mb-2"
      data-slot="timeline-connector"
    />
  </span>
);

TimelineMarker.displayName = "TimelineMarker";

// =============================================================================
// TimelineContent
// =============================================================================

export interface TimelineContentProps extends React.ComponentProps<"div"> {}

/**
 * What happened, as a sentence: the subject at full contrast, the verb in a
 * `TimelineAction`, then the object, often a link. Links get a quiet
 * underline that strengthens on hover.
 */
const TimelineContent = ({
  className,
  ref,
  ...props
}: TimelineContentProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // 2px down, so a 20px line of text centres on the 24px marker beside
      // it. The sm marker is 20px, the same as the line. `wrap-anywhere`
      // breaks an unbreakable subject (an email, a file name, a URL) inside
      // the column instead of painting it over the time.
      "wrap-anywhere col-start-2 row-start-1 min-w-0 pt-0.5 text-foreground group-data-[size=sm]/timeline:pt-0",
      "[&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_a]:transition-[text-decoration-color] [&_a]:duration-(--duration-fast,125ms) [&_a]:hover:decoration-current [&_a]:active:decoration-current",
      className
    )}
    data-slot="timeline-content"
    ref={ref}
    {...props}
  />
);

TimelineContent.displayName = "TimelineContent";

// =============================================================================
// TimelineAction
// =============================================================================

export interface TimelineActionProps extends React.ComponentProps<"span"> {}

/** The verb of an event ("replied to", "moved it to"), muted. */
const TimelineAction = ({
  className,
  ref,
  ...props
}: TimelineActionProps & React.RefAttributes<HTMLSpanElement>) => (
  <span
    className={cn("text-muted-foreground", className)}
    data-slot="timeline-action"
    ref={ref}
    {...props}
  />
);

TimelineAction.displayName = "TimelineAction";

// =============================================================================
// TimelineTime
// =============================================================================

export interface TimelineTimeProps extends useRender.ComponentProps<"time"> {}

/**
 * When it happened, at the end of the row. Render the friendly form as the
 * text ("2 weeks ago") and the exact one in `dateTime`, or pass
 * `render={<RelativeTime date={…} />}` to let RelativeTime write and update
 * both while the row keeps its column.
 */
const TimelineTime = ({ className, render, ...props }: TimelineTimeProps) =>
  useRender({
    defaultTagName: "time",
    render,
    props: mergeProps<"time">(
      {
        className: cn(
          // 12px, a step below the event: it is the least important part of
          // the row. The 20px line keeps it centred on the event's first line.
          "col-start-3 row-start-1 whitespace-nowrap pt-0.5 text-end text-muted-foreground text-xs/5 tabular-nums group-data-[size=sm]/timeline:pt-0",
          // Under 16rem (a phone at 200% text) it goes under the event, so
          // the event keeps the row's width instead of a few letters a line.
          "@max-3xs/timeline:col-start-2 @max-3xs/timeline:row-start-2 @max-3xs/timeline:pt-0 @max-3xs/timeline:text-start",
          className
        ),
      },
      props
    ),
    state: { slot: "timeline-time" },
  });

TimelineTime.displayName = "TimelineTime";

// =============================================================================
// Exports
// =============================================================================

export {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
};
