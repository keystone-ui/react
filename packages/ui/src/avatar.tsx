"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import type * as React from "react";
import { cn, mergeClassName } from "./utils";

/*
 * The gap around an overlapped avatar, or around a badge, is cut out of the
 * avatar with a mask instead of drawn as a ring in the page colour. A ring
 * only matches the page background, so on a Card, a popover or a muted row
 * it showed as an outline in the wrong colour; a cut shows whatever is
 * behind the avatar.
 *
 * Everything is computed from local variables, so the geometry can't drift
 * from the sizes:
 *
 * - `--ks-avatar-gap`: the width of the gap (2px, the old ring).
 * - `--ks-avatar-overlap`: how far each item in an AvatarGroup slides under
 *   the one before it. Set on the group, which also applies it as margin.
 * - `--ks-avatar-badge`: the badge's size, per avatar size.
 *
 * The next item's circle is in percentages of the avatar, so an avatar
 * resized with `className` still cuts in the right place. Each cut is a mask
 * layer that is a solid fill (no cut) unless it applies, and the layers
 * intersect. The mask goes on AvatarImage and AvatarFallback, not the root,
 * so it never clips the badge. `--ks-avatar-mask` is only set when there is
 * something to cut, so a lone avatar has no mask at all.
 *
 * To get the ring back, add `[mask-image:none]` to AvatarImage and
 * AvatarFallback (it replaces the mask class) and the ring classes to the
 * avatar.
 */
const AVATAR_CUTS = [
  "[--ks-avatar-gap:2px]",
  "[--ks-avatar-badge:calc(var(--spacing)*2.5)] data-[size=xs]:[--ks-avatar-badge:calc(var(--spacing)*1.5)] data-[size=sm]:[--ks-avatar-badge:calc(var(--spacing)*2)] data-[size=lg]:[--ks-avatar-badge:calc(var(--spacing)*3)]",
  // The next item's centre: half a width past the far edge, less the overlap.
  // Flex follows the writing direction, so in RTL the next item is on the left.
  // Its circle is the avatar's own (50% 50%) with the gap added in the colour
  // stops: Chromium rejects calc(50% + 2px) as a gradient's size.
  "[--ks-avatar-next-x:calc(150%_-_var(--ks-avatar-overlap))] rtl:[--ks-avatar-next-x:calc(var(--ks-avatar-overlap)_-_50%)]",
  "[--ks-avatar-cut-next:linear-gradient(#000,#000)] [--ks-avatar-cut-badge:linear-gradient(#000,#000)]",
  "[[data-slot=avatar-group]>&:not(:last-child)]:[--ks-avatar-cut-next:radial-gradient(50%_50%_at_var(--ks-avatar-next-x)_50%,transparent_calc(100%_+_var(--ks-avatar-gap)_-_0.5px),#000_calc(100%_+_var(--ks-avatar-gap)))]",
  "has-data-[slot=avatar-badge]:[--ks-avatar-cut-badge:radial-gradient(calc(var(--ks-avatar-badge)/2_+_var(--ks-avatar-gap))_calc(var(--ks-avatar-badge)/2_+_var(--ks-avatar-gap))_at_calc(100%_-_var(--ks-avatar-badge)/2)_calc(100%_-_var(--ks-avatar-badge)/2),transparent_calc(100%_-_0.5px),#000_100%)]",
  "[[data-slot=avatar-group]>&:not(:last-child)]:[--ks-avatar-mask:var(--ks-avatar-cut-next),var(--ks-avatar-cut-badge)] has-data-[slot=avatar-badge]:[--ks-avatar-mask:var(--ks-avatar-cut-next),var(--ks-avatar-cut-badge)]",
].join(" ");

/** On the avatar's painted parts: the cuts the root computed, if any. */
const AVATAR_MASK =
  "[mask-composite:intersect] [mask-image:var(--ks-avatar-mask,none)]";

// =============================================================================
// Avatar (Root)
// =============================================================================
export interface AvatarProps extends AvatarPrimitive.Root.Props {
  /**
   * Size variant of the avatar
   * @default "default"
   */
  size?: "xs" | "default" | "sm" | "lg";
}

function Avatar({ className, size = "default", ...props }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={mergeClassName(
        cn(
          "group/avatar relative flex size-8 shrink-0 select-none rounded-full data-[size=lg]:size-10 data-[size=sm]:size-6 data-[size=xs]:size-4",
          AVATAR_CUTS
        ),
        className
      )}
      data-size={size}
      data-slot="avatar"
      {...props}
    />
  );
}

// =============================================================================
// AvatarImage
// =============================================================================
export interface AvatarImageProps extends AvatarPrimitive.Image.Props {}

function AvatarImage({ className, ...props }: AvatarImageProps) {
  return (
    <AvatarPrimitive.Image
      className={mergeClassName(
        cn("aspect-square size-full rounded-full object-cover", AVATAR_MASK),
        className
      )}
      data-slot="avatar-image"
      {...props}
    />
  );
}

// =============================================================================
// AvatarFallback
// =============================================================================
export interface AvatarFallbackProps extends AvatarPrimitive.Fallback.Props {}

function AvatarFallback({ className, ...props }: AvatarFallbackProps) {
  return (
    <AvatarPrimitive.Fallback
      className={mergeClassName(
        cn(
          "flex size-full items-center justify-center rounded-full bg-muted text-muted-foreground text-sm group-data-[size=sm]/avatar:text-xs group-data-[size=xs]/avatar:text-[8px]",
          AVATAR_MASK
        ),
        className
      )}
      data-slot="avatar-fallback"
      {...props}
    />
  );
}

// =============================================================================
// AvatarBadge
// =============================================================================
export interface AvatarBadgeProps extends React.ComponentProps<"span"> {}

function AvatarBadge({ className, ...props }: AvatarBadgeProps) {
  return (
    <span
      className={cn(
        // Sized by the avatar's --ks-avatar-badge, which its cut also reads.
        "absolute right-0 bottom-0 z-10 inline-flex size-(--ks-avatar-badge) select-none items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color",
        "group-data-[size=sm]/avatar:[&>svg]:hidden group-data-[size=xs]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:[&>svg]:size-2 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      data-slot="avatar-badge"
      {...props}
    />
  );
}

// =============================================================================
// AvatarGroup
// =============================================================================
export interface AvatarGroupProps extends React.ComponentProps<"div"> {}

function AvatarGroup({ className, ...props }: AvatarGroupProps) {
  return (
    <div
      className={cn(
        // The overlap is a variable because each avatar's cut reads it too.
        "group/avatar-group flex [--ks-avatar-overlap:calc(var(--spacing)*2)] *:not-first:ms-[calc(var(--ks-avatar-overlap)*-1)]",
        className
      )}
      data-slot="avatar-group"
      {...props}
    />
  );
}

// =============================================================================
// AvatarGroupCount
// =============================================================================
export interface AvatarGroupCountProps extends React.ComponentProps<"div"> {}

/**
 * A circle the avatars' height that grows into a pill for a long count
 * ("+1,279"): the height is fixed, the width only has a floor.
 */
function AvatarGroupCount({ className, ...props }: AvatarGroupCountProps) {
  return (
    <div
      className={cn(
        "relative flex h-8 min-w-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-muted px-1 text-muted-foreground text-sm group-has-data-[size=lg]/avatar-group:h-10 group-has-data-[size=sm]/avatar-group:h-6 group-has-data-[size=lg]/avatar-group:min-w-10 group-has-data-[size=sm]/avatar-group:min-w-6 group-has-data-[size=sm]/avatar-group:text-xs [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      data-slot="avatar-group-count"
      {...props}
    />
  );
}

export {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
};
