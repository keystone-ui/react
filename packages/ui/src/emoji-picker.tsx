"use client";

import {
  type Emoji,
  type EmojiPickerListCategoryHeaderProps,
  type EmojiPickerListEmojiProps,
  type EmojiPickerListRowProps,
  EmojiPicker as EmojiPickerPrimitive,
} from "frimousse";
import { Search as SearchIcon } from "lucide-react";
import type * as React from "react";
import { buttonVariants } from "./button";
import { InputGroup, InputGroupAddon } from "./input-group";
import { Spinner } from "./spinner";
import { cn } from "./utils";

/**
 * An emoji picker built on frimousse: search, categories and keyboard
 * navigation, styled with Keystone's tokens. It renders the picker surface
 * only; put it in a Popover to open it from a button.
 *
 * By default frimousse downloads the emoji data from jsDelivr
 * (`cdn.jsdelivr.net/npm/emojibase-data`) and caches it in localStorage. To
 * keep your users' requests on your own origin, host the emojibase-data files
 * and pass `emojibaseUrl`, or hand over the data with `resolveEmojiData`.
 */

// =============================================================================
// EmojiPicker (Root)
// =============================================================================
export type EmojiPickerProps = React.ComponentProps<
  typeof EmojiPickerPrimitive.Root
>;

function EmojiPicker({ className, ...props }: EmojiPickerProps) {
  return (
    <EmojiPickerPrimitive.Root
      className={cn(
        // Takes its container's corners; see IconPicker. Never wider than
        // its container: at 200% text the rows are wider than a phone, and
        // the viewport scrolls them sideways instead.
        "isolate flex h-80 w-fit max-w-full flex-col rounded-[inherit] bg-popover text-popover-foreground",
        className
      )}
      data-slot="emoji-picker"
      {...props}
    />
  );
}

// =============================================================================
// EmojiPickerSearch
// =============================================================================
export type EmojiPickerSearchProps = React.ComponentProps<
  typeof EmojiPickerPrimitive.Search
>;

function EmojiPickerSearch({
  className,
  placeholder = "Search emoji",
  ...props
}: EmojiPickerSearchProps) {
  return (
    <div className="px-1 pt-2 pb-1" data-slot="emoji-picker-search-wrapper">
      {/* The 32px rung: the picker lives in a popup, beside 32px cells. */}
      <InputGroup size="sm">
        <InputGroupAddon>
          <SearchIcon aria-hidden />
        </InputGroupAddon>
        <EmojiPickerPrimitive.Search
          className={cn(
            // Fills the group, so the group's size alone sets the height.
            "flex h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-1 pointer-fine:text-sm text-base shadow-none outline-hidden dark:bg-transparent",
            "placeholder:text-muted-foreground/70",
            className
          )}
          data-slot="input-group-control"
          placeholder={placeholder}
          {...props}
        />
      </InputGroup>
    </div>
  );
}

// =============================================================================
// EmojiPickerContent
// =============================================================================
function EmojiPickerRow({
  children,
  className,
  ...props
}: EmojiPickerListRowProps) {
  return (
    <div
      {...props}
      className={cn("scroll-my-1 px-1", className)}
      data-slot="emoji-picker-row"
    >
      {children}
    </div>
  );
}

function EmojiPickerEmoji({
  emoji,
  className,
  ...props
}: EmojiPickerListEmojiProps) {
  return (
    <button
      {...props}
      className={cn(
        // 28px rounded squares with a 20px emoji, as Linear sizes them.
        // @container and min-w-0: a row narrower than its columns (a
        // sidebar, large text) narrows the squares, and the emoji shrinks
        // with its square. Without it the glyph set the floor, and Noto
        // Color Emoji (Linux, Android), at 1.25em, pushed a row of eleven
        // past a 280px sidebar. The emoji is 20/26 of the square's content
        // box (28px less its 1px border a side), so a full square draws
        // the whole 20px. touch-manipulation: quick taps across the grid
        // each pick an emoji instead of zooming the page.
        "@container flex size-7 min-w-0 cursor-pointer touch-manipulation items-center justify-center rounded-md border border-transparent bg-clip-padding leading-none data-active:bg-accent",
        className
      )}
      data-slot="emoji-picker-emoji"
      type="button"
    >
      <span className="text-[min(20px,calc(100cqi*20/26))]">{emoji.emoji}</span>
    </button>
  );
}

function EmojiPickerCategoryHeader({
  category,
  className,
  ...props
}: EmojiPickerListCategoryHeaderProps) {
  return (
    <div
      {...props}
      className={cn(
        // Sticky headers paint the popup's own surface so rows scroll under
        // them; on paper they print in the flow.
        "bg-popover px-2.5 pt-2 pb-1.5 font-medium text-muted-foreground text-xs leading-none print:static",
        className
      )}
      data-slot="emoji-picker-category-header"
    >
      {category.label}
    </div>
  );
}

export type EmojiPickerContentProps = React.ComponentProps<
  typeof EmojiPickerPrimitive.Viewport
> & {
  /** Shown when the search matches nothing. */
  empty?: React.ReactNode;
};

function EmojiPickerContent({
  className,
  empty = "No emoji found.",
  ...props
}: EmojiPickerContentProps) {
  return (
    <EmojiPickerPrimitive.Viewport
      // The grid always overflows its fixed height; a flick past either end
      // stops here instead of scrolling the page (or sidebar) behind it.
      className={cn(
        "no-scrollbar relative flex-1 overscroll-y-contain outline-hidden",
        className
      )}
      data-slot="emoji-picker-viewport"
      {...props}
    >
      <EmojiPickerPrimitive.Loading
        className="absolute inset-0 flex items-center justify-center text-muted-foreground"
        data-slot="emoji-picker-loading"
      >
        <Spinner className="size-4" />
      </EmojiPickerPrimitive.Loading>
      <EmojiPickerPrimitive.Empty
        className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm"
        data-slot="emoji-picker-empty"
      >
        {empty}
      </EmojiPickerPrimitive.Empty>
      <EmojiPickerPrimitive.List
        className="select-none pb-1"
        components={{
          CategoryHeader: EmojiPickerCategoryHeader,
          Emoji: EmojiPickerEmoji,
          Row: EmojiPickerRow,
        }}
        data-slot="emoji-picker-list"
      />
    </EmojiPickerPrimitive.Viewport>
  );
}

// =============================================================================
// EmojiPickerFooter
// =============================================================================

/** The highlighted emoji and its name, or the placeholder, if any. */
function ActiveEmoji({
  emoji,
  placeholder,
}: {
  emoji: Emoji | undefined;
  placeholder: React.ReactNode;
}) {
  if (emoji) {
    return (
      <>
        <span
          aria-hidden
          className="flex size-6 items-center justify-center text-lg"
        >
          {emoji.emoji}
        </span>
        {/* The footer is the only place the name shows: two lines fit the
            bar, so "woman in motorized wheelchair facing right" reads whole
            beside the emoji; anything longer keeps a title. */}
        <span
          className="line-clamp-2 min-w-0 text-xs leading-4"
          title={emoji.label}
        >
          {emoji.label}
        </span>
      </>
    );
  }
  if (!placeholder) {
    return null;
  }
  return (
    <span className="truncate px-0.5 text-muted-foreground text-xs">
      {placeholder}
    </span>
  );
}
export interface EmojiPickerFooterProps extends React.ComponentProps<"div"> {
  /** Shown before an emoji is highlighted. */
  placeholder?: React.ReactNode;
  /**
   * Shows a button at the end that cycles the skin tone of emoji that have
   * one, as frimousse's own picker does. `false` leaves the bar to the name.
   * @default true
   */
  skinToneSelector?: boolean;
}

function EmojiPickerFooter({
  className,
  placeholder = "Select an emoji…",
  skinToneSelector = true,
  ...props
}: EmojiPickerFooterProps) {
  // The bar is always there, at one height, so the grid above never moves
  // when an emoji is highlighted: the placeholder at rest, the highlighted
  // emoji and its name on hover.
  return (
    <div
      className={cn(
        "flex h-10 w-full min-w-0 max-w-(--frimousse-viewport-width) items-center gap-1.5 border-t px-2",
        className
      )}
      data-slot="emoji-picker-footer"
      {...props}
    >
      <EmojiPickerPrimitive.ActiveEmoji>
        {({ emoji }) => <ActiveEmoji emoji={emoji} placeholder={placeholder} />}
      </EmojiPickerPrimitive.ActiveEmoji>
      {skinToneSelector ? (
        <EmojiPickerPrimitive.SkinToneSelector
          className={cn(
            buttonVariants({ size: "icon-sm", variant: "ghost" }),
            "ms-auto text-lg"
          )}
          data-slot="emoji-picker-skin-tone"
        />
      ) : null}
    </div>
  );
}

/** The data `resolveEmojiData` returns, and what `onEmojiSelect` receives. */
export type { Emoji, EmojiData } from "frimousse";
// =============================================================================
// Exports
// =============================================================================
export {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerFooter,
  EmojiPickerSearch,
};
