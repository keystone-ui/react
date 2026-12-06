import type * as React from "react";
import { Children } from "react";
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

// `wrap-anywhere`: the author's name is a bare text run, an anonymous flex
// item as wide as its longest word, so an email or a handle with no display
// name would push the row (and the scroller) sideways.
const MESSAGE_META =
  "wrap-anywhere flex min-h-4 min-w-0 max-w-full items-center gap-1.5 px-3 font-medium text-muted-foreground text-xs group-has-data-[variant=ghost]/message:px-0";

/**
 * The author's name and the time above the bubbles. When they do not fit on
 * one line the header wraps between them: a long name takes the whole line
 * and the time drops under it, whole, instead of both breaking into narrow
 * columns side by side.
 */
function MessageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(MESSAGE_META, "flex-wrap gap-y-0", className)}
      data-slot="message-header"
      {...props}
    />
  );
}

/**
 * Puts each run of bare text (adjacent strings and numbers) in a span that can
 * cut itself with an ellipsis, with the run as its `title`. A flex row cannot
 * ellipsize its own text, which sits in an anonymous flex item. Elements, and
 * runs of only whitespace, pass through untouched.
 */
function ellipsizeText(children: React.ReactNode): React.ReactNode {
  const out: React.ReactNode[] = [];
  let text = "";
  const flush = () => {
    const title = text.replace(/\s+/g, " ").trim();
    if (title) {
      out.push(
        <span
          className="min-w-0 truncate"
          key={`text-${out.length}`}
          title={title}
        >
          {text}
        </span>
      );
    } else if (text) {
      out.push(text);
    }
    text = "";
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}

/**
 * Delivery state, the time or message actions below the bubbles. One row of a
 * fixed 24px (the `xs` rung, so `size="icon-xs"` actions fit) so the avatar
 * can line up with the last bubble whatever the footer holds. Text that does
 * not fit the row ends in an ellipsis, with the full text as its `title`.
 */
function MessageFooter({
  children,
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        MESSAGE_META,
        "h-6 shrink-0 group-data-[align=end]/message:justify-end",
        className
      )}
      data-slot="message-footer"
      {...props}
    >
      {ellipsizeText(children)}
    </div>
  );
}

interface MessageTypingProps extends React.ComponentProps<"div"> {
  /**
   * Sweep a shimmer across the text while it shows. Stops under reduced
   * motion.
   * @default true
   */
  shimmer?: boolean;
}

/**
 * Says someone is writing: "Oliver is typing…", or `MessageTypingDots` in
 * place of a bubble. A polite `status`, so the words are announced; with dots
 * only, give it an `aria-label`. Mount it while they type and remove it when
 * their message arrives.
 */
function MessageTyping({
  className,
  shimmer = true,
  ...props
}: MessageTypingProps) {
  return (
    <div
      className={cn(
        // Text flows as one sentence ("<b>Oliver</b> is typing…" wraps after
        // the name, not into columns), so the row is only a flex row around
        // the dots. `py-1` keeps one line of text at the 24px row height.
        "wrap-anywhere min-h-6 w-fit min-w-0 max-w-full py-1 text-muted-foreground text-xs [&_b,&_strong]:font-medium",
        "has-data-[slot=message-typing-dots]:flex has-data-[slot=message-typing-dots]:items-center has-data-[slot=message-typing-dots]:gap-1 has-data-[slot=message-typing-dots]:py-0",
        shimmer && "ks-shimmer",
        className
      )}
      data-slot="message-typing"
      role="status"
      {...props}
    />
  );
}

/** Three pulsing dots in a bubble-shaped box; decorative. */
function MessageTypingDots({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded-xl bg-muted px-3",
        className
      )}
      data-slot="message-typing-dots"
      {...props}
    >
      {/* The dots keep pulsing under reduced motion, as a spinner keeps
          spinning: base.css exempts `message-typing-dot`. A frozen "someone
          is writing" reads as a hung thread. The stagger reads
          `--duration-fade`, which reduced motion leaves alone, so the dots
          stay out of step there too: 0, 250 and 500ms. */}
      {[0, 1, 2].map((dot) => (
        <span
          className="size-1.5 animate-pulse rounded-full bg-muted-foreground"
          data-slot="message-typing-dot"
          key={dot}
          style={{
            animationDelay: `calc(var(--duration-fade, 125ms) * ${dot * 2})`,
          }}
        />
      ))}
    </span>
  );
}

export type { MessageAlign, MessageProps, MessageTypingProps };
export {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
  MessageTyping,
  MessageTypingDots,
};
