"use client";

import {
  type MessageScrollerDefaultScrollPosition,
  MessageScroller as MessageScrollerPrimitive,
  type MessageScrollerScrollAlign,
  type MessageScrollerScrollable,
  type MessageScrollerScrollOptions,
  type MessageScrollerVisibilityState,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller";
import { ArrowDown } from "lucide-react";
import type * as React from "react";
import { Button } from "./button";
import { cn } from "./utils";

/*
 * The scrolling log of a conversation. It opens at the latest message, stays
 * pinned to the bottom while a reply streams in (with `autoScroll`), stops
 * following as soon as the reader scrolls up, keeps the reader's place when
 * older history is prepended, and shows a jump-to-latest button while there is
 * more below.
 *
 * The scroll behaviour is `@shadcn/react`'s headless MessageScroller (MIT);
 * these parts style it. Wrap the tree in `MessageScrollerProvider` and give
 * every turn a `MessageScrollerItem` with a stable `messageId`.
 */

type MessageScrollerProviderProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Provider
>;

/**
 * Holds the scroll state. Options: `autoScroll` (follow new content while the
 * reader is at the bottom), `defaultScrollPosition` (`"end"`, `"start"` or
 * `"last-anchor"`), `scrollEdgeThreshold`, `scrollMargin` and
 * `scrollPreviousItemPeek`.
 */
function MessageScrollerProvider(props: MessageScrollerProviderProps) {
  return <MessageScrollerPrimitive.Provider {...props} />;
}

type MessageScrollerProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Root
>;

/** The positioned frame around the viewport and the jump button. */
function MessageScroller({ className, ...props }: MessageScrollerProps) {
  return (
    <MessageScrollerPrimitive.Root
      className={cn(
        "group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden",
        className
      )}
      data-slot="message-scroller"
      {...props}
    />
  );
}

type MessageScrollerViewportProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Viewport
>;

/**
 * The scroll container: a focusable `region` named "Messages" by default, so
 * keyboard users can scroll it. Fades its edges while there is more to scroll.
 * Hidden for the first frame while it settles on the opening position.
 */
function MessageScrollerViewport({
  className,
  ...props
}: MessageScrollerViewportProps) {
  return (
    <MessageScrollerPrimitive.Viewport
      className={cn(
        "ks-scroll-fade ks-scrollbar size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:-outline-offset-2 data-pending-scroll:invisible",
        className
      )}
      data-slot="message-scroller-viewport"
      {...props}
    />
  );
}

type MessageScrollerContentProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Content
>;

/**
 * The column of turns, rendered as `role="log"` so additions are announced
 * politely. Padding set here is respected when scrolling to a message.
 */
function MessageScrollerContent({
  className,
  ...props
}: MessageScrollerContentProps) {
  return (
    <MessageScrollerPrimitive.Content
      className={cn("flex h-max min-h-full flex-col gap-6", className)}
      data-slot="message-scroller-content"
      {...props}
    />
  );
}

type MessageScrollerItemProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Item
>;

/**
 * One turn. `messageId` lets `scrollToMessage` and the visibility hook find
 * it. `scrollAnchor` marks a turn the view scrolls to the top of when it
 * arrives (a user's new question), so the reply streams in below it.
 */
function MessageScrollerItem({
  className,
  scrollAnchor = false,
  ...props
}: MessageScrollerItemProps) {
  return (
    <MessageScrollerPrimitive.Item
      className={cn("min-w-0 shrink-0", className)}
      data-slot="message-scroller-item"
      scrollAnchor={scrollAnchor}
      {...props}
    />
  );
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type MessageScrollerButtonProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Button
> &
  Pick<React.ComponentProps<typeof Button>, "size" | "variant">;

/**
 * Jumps to the latest message (`direction="end"`, the default) or the first
 * (`"start"`). Shown only while there is more in that direction; while hidden
 * it is inert and out of the tab order. Pass children to replace the arrow,
 * and keep an accessible name when you do.
 */
function MessageScrollerButton({
  behavior = "smooth",
  children,
  className,
  direction = "end",
  onClick,
  render,
  size = "icon-sm",
  variant = "outline",
  ...props
}: MessageScrollerButtonProps) {
  const { scrollToEnd, scrollToStart } = useMessageScroller();

  // `scrollTo({ behavior: "smooth" })` ignores the CSS `scroll-behavior` that
  // base.css resets under reduced motion, so jump instantly here instead.
  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      behavior !== "smooth" ||
      !window.matchMedia(REDUCED_MOTION).matches
    ) {
      return;
    }
    event.preventDefault();
    event.currentTarget.blur();
    const scroll = direction === "start" ? scrollToStart : scrollToEnd;
    scroll({ behavior: "auto" });
  }

  // The transition list keeps Button's colour properties, so its hover and
  // press fills still ease. It leaves at two thirds of its enter, like the
  // popups. The slide and shrink are movement, so they apply only without a
  // reduced-motion preference; with one, base.css fades the button in place.
  return (
    <MessageScrollerPrimitive.Button
      behavior={behavior}
      className={cn(
        "absolute start-1/2 z-1 -translate-x-1/2 rounded-full bg-popover shadow-sm transition-[translate,scale,opacity,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) data-[active=false]:pointer-events-none data-[direction=start]:top-4 data-[direction=end]:bottom-4 data-[active=false]:opacity-0 data-[active=false]:duration-[calc(var(--duration-base,180ms)*2/3)] motion-safe:data-[direction=end]:data-[active=false]:translate-y-full motion-safe:data-[direction=start]:data-[active=false]:-translate-y-full motion-safe:data-[active=false]:scale-95 rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
        className
      )}
      data-direction={direction}
      data-slot="message-scroller-button"
      direction={direction}
      onClick={handleClick}
      render={render ?? <Button size={size} variant={variant} />}
      {...props}
    >
      {children ?? (
        <>
          <ArrowDown aria-hidden="true" />
          <span className="sr-only">
            {direction === "end"
              ? "Scroll to latest message"
              : "Scroll to first message"}
          </span>
        </>
      )}
    </MessageScrollerPrimitive.Button>
  );
}

export type {
  MessageScrollerButtonProps,
  MessageScrollerContentProps,
  MessageScrollerDefaultScrollPosition,
  MessageScrollerItemProps,
  MessageScrollerProps,
  MessageScrollerProviderProps,
  MessageScrollerScrollAlign,
  MessageScrollerScrollable,
  MessageScrollerScrollOptions,
  MessageScrollerViewportProps,
  MessageScrollerVisibilityState,
};
export {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
};
