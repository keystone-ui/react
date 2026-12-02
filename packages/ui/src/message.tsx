import type * as React from "react";
import { cn } from "./utils";

/*
 * One turn in a conversation: an avatar beside a column of header, bubbles and
 * footer. `align="end"` mirrors the row for the current user's own messages.
 * The parts are layout only; the speech itself goes in a `Bubble`.
 *
 * Layout adapted from shadcn/ui's Message (MIT).
 */

type MessageAlign = "start" | "end";

/** A run of consecutive messages, spaced tighter than separate turns. */
function MessageGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-2", className)}
      data-slot="message-group"
      {...props}
    />
  );
}

interface MessageProps extends React.ComponentProps<"div"> {
  /**
   * Which side the message sits on. `end` is for the current user's own
   * messages: it puts the avatar on the end side and aligns the content there.
   * @default "start"
   */
  align?: MessageAlign;
}

function Message({ align = "start", className, ...props }: MessageProps) {
  return (
    <div
      className={cn(
        "group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse",
        className
      )}
      data-align={align}
      data-slot="message"
      {...props}
    />
  );
}

/**
 * Holds an `Avatar` (or an icon) at the bottom of the turn. With a
 * `MessageFooter` present it lifts to the last bubble rather than the footer:
 * by the footer's fixed 24px row plus the column's 6px gap.
 */
function MessageAvatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full group-has-data-[slot=message-footer]/message:-translate-y-7.5",
        className
      )}
      data-slot="message-avatar"
      {...props}
    />
  );
}

/** The column of header, bubbles and footer. */
function MessageContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "wrap-break-word flex w-full min-w-0 flex-col gap-1.5 group-data-[align=end]/message:items-end",
        className
      )}
      data-slot="message-content"
      {...props}
    />
  );
}

const MESSAGE_META =
  "flex min-h-4 min-w-0 max-w-full items-center gap-1.5 px-3 font-medium text-muted-foreground text-xs group-has-data-[variant=ghost]/message:px-0";

/** The author's name and the time above the bubbles. */
function MessageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(MESSAGE_META, className)}
      data-slot="message-header"
      {...props}
    />
  );
}

/**
 * Delivery state, the time or message actions below the bubbles. One row of a
 * fixed 24px (the `xs` rung, so `size="icon-xs"` actions fit) so the avatar
 * can line up with the last bubble whatever the footer holds.
 */
function MessageFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        MESSAGE_META,
        "h-6 shrink-0 group-data-[align=end]/message:justify-end",
        className
      )}
      data-slot="message-footer"
      {...props}
    />
  );
}

export type { MessageAlign, MessageProps };
export {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
};
