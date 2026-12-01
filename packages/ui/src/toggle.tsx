"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

// A pressed toggle is a faint foreground fill with full-strength text, the
// selected filter chip's recipe, so selection reads the same across the
// library. Dark mode only raises the mix (`--ks-toggle-on`), it adds no
// `dark:` fill of its own, so a consumer's `dark:active:bg-*` still wins on
// a pressed item. The outline variant's dark rest and hover fills read
// their colour from variables that a pressed item swaps for the pressed
// fill: the classes themselves are unchanged, so their specificity and
// order (and every consumer override) are what they were. As fixed fills
// they outranked the pressed fill and left a pressed toggle looking off. Secondary keeps its solid
// foreground fill in both themes.
const toggleVariants = cva(
  "group/toggle inline-flex shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-md bg-transparent font-medium text-muted-foreground text-sm transition-[scale,color,background-color,border-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [-webkit-tap-highlight-color:transparent] hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:scale-[0.97] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-[color-mix(in_oklab,var(--foreground)_var(--ks-toggle-on,8%),transparent)] aria-pressed:text-foreground dark:[--ks-toggle-on:10%] [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-xs [--ks-toggle-dark-hover:color-mix(in_oklab,var(--input)_50%,transparent)] [--ks-toggle-dark-rest:var(--input-bg)] hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-(--ks-toggle-dark-rest) dark:hover:bg-(--ks-toggle-dark-hover) aria-pressed:[--ks-toggle-dark-hover:color-mix(in_oklab,var(--foreground)_10%,transparent)] aria-pressed:[--ks-toggle-dark-rest:color-mix(in_oklab,var(--foreground)_10%,transparent)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover hover:text-secondary-foreground aria-pressed:bg-foreground aria-pressed:text-background",
      },
      // Shares Button's ladder: sm 32px, default 40px, lg 48px. Padding is
      // deliberately NOT Button's -- it sets an icon-only toggle's width, and
      // px-4 would make a 40px-tall icon toggle 48px wide.
      size: {
        default:
          "h-(--ks-control-md,2.5rem) min-w-(--ks-control-md,2.5rem) px-3",
        sm: "h-(--ks-control-sm,2rem) min-w-(--ks-control-sm,2rem) px-2.5",
        lg: "h-(--ks-control-lg,3rem) min-w-(--ks-control-lg,3rem) px-3.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ToggleVariantsProps = VariantProps<typeof toggleVariants>;

// ---------------------------------------------------------------------------
// Toggle
// ---------------------------------------------------------------------------

export interface ToggleProps
  extends TogglePrimitive.Props,
    ToggleVariantsProps {
  /**
   * The size of the toggle.
   * @default "default"
   */
  size?: "sm" | "default" | "lg";
  /**
   * The visual style of the toggle.
   * @default "default"
   */
  variant?: "default" | "outline" | "secondary";
}

function Toggle({ className, variant, size, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      className={mergeClassName(
        cn(toggleVariants({ variant, size })),
        className
      )}
      data-slot="toggle"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export type { ToggleVariantsProps };
export { Toggle, toggleVariants };
