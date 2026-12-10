"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";
import { Children, type ReactNode } from "react";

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
  "group/toggle inline-flex max-w-full shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-(--ks-control-radius,calc(var(--radius)*0.8)) bg-transparent font-medium text-muted-foreground text-sm transition-[scale,color,background-color,border-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [-webkit-tap-highlight-color:transparent] hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-[color-mix(in_oklab,var(--foreground)_var(--ks-toggle-on,8%),transparent)] aria-pressed:text-foreground dark:[--ks-toggle-on:10%] [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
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
   * A check for a row of toggles that each turn something on (sources an
   * agent can read, channels to notify):
   * - `"check"` slides a check in before the label while pressed. At rest
   *   the toggle is its usual width; pressing it widens it smoothly, so its
   *   neighbours slide over rather than jump.
   * - `"checkbox"` keeps a box before the label that fills and draws a
   *   check while pressed. Nothing moves, so it suits long or wrapping rows.
   *   The box is square like Checkbox: a round one reads as a radio.
   */
  indicator?: "check" | "checkbox";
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

const EASE = "ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))";

/**
 * The check is drawn, not faded: `pathLength` makes the stroke one unit
 * long, so a dash offset of 1 hides it and 0 draws it in. The draw waits a
 * beat (60% of the fast duration) so it follows the motion around it, then
 * takes `--duration-base`, as Checkbox's does: the same picture draws at the
 * same speed, and the press settles inside 300ms.
 */
function DrawnCheck({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 16 16"
    >
      <path
        className={cn(
          "transition-[stroke-dashoffset] delay-[calc(var(--duration-fast,125ms)*0.6)] duration-(--duration-base,180ms) [stroke-dasharray:1] [stroke-dashoffset:1] group-aria-pressed/toggle:[stroke-dashoffset:0]",
          EASE
        )}
        d="M3.5 8.5l3 3 6-6.5"
        pathLength={1}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.25}
      />
    </svg>
  );
}

/**
 * The check's column animates from 0 to its width, and a negative margin the
 * size of the toggle's gap cancels that gap at rest, so an unpressed toggle
 * measures exactly what it would without the indicator. Pressed, the margin
 * eases to -2px, leaving 6px between the 14px check and the label.
 */
function ToggleCheck() {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "-me-2 grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,margin,opacity] duration-(--duration-slow,250ms) group-aria-pressed/toggle:-me-0.5 group-aria-pressed/toggle:grid-cols-[1fr] group-aria-pressed/toggle:opacity-100",
        EASE
      )}
      data-indicator="check"
      data-slot="toggle-indicator"
    >
      <span className="min-w-0 overflow-hidden">
        <DrawnCheck
          className={cn(
            "size-3.5 -translate-x-2 transition-[translate] duration-(--duration-slow,250ms) group-aria-pressed/toggle:translate-x-0",
            EASE
          )}
        />
      </span>
    </span>
  );
}

/** A box held in place before the label; pressed, it fills and draws a check. */
function ToggleCheckbox() {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-input-bg shadow-xs",
        "transition-[background-color,border-color,color] duration-(--duration-fast,125ms)",
        "group-aria-pressed/toggle:border-primary group-aria-pressed/toggle:bg-primary group-aria-pressed/toggle:text-primary-foreground",
        EASE
      )}
      data-indicator="checkbox"
      data-slot="toggle-indicator"
    >
      <DrawnCheck className="size-3.5" />
    </span>
  );
}

/**
 * The check a toggle shows before its label while pressed. `Toggle` and
 * `ToggleGroupItem` render it from their `indicator` prop; it reads the
 * pressed state from the toggle it sits in.
 */
function ToggleIndicator({ kind }: { kind: "check" | "checkbox" }) {
  return kind === "check" ? <ToggleCheck /> : <ToggleCheckbox />;
}

/**
 * Bare text in a span that can ellipsize, with its text as a `title`: a
 * toggle is one nowrap line capped at its row's width (`max-w-full`), so a
 * source or channel name wider than the row ends in an ellipsis inside the
 * toggle instead of running past it.
 */
function wrapText(children: ReactNode): ReactNode {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text) {
      out.push(
        <span
          className="min-w-0 truncate"
          key={`text-${out.length}`}
          title={text.trim() || undefined}
        >
          {text}
        </span>
      );
      text = "";
    }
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

function Toggle({
  children,
  className,
  indicator,
  variant,
  size,
  ...props
}: ToggleProps) {
  return (
    <TogglePrimitive
      className={mergeClassName(
        cn(toggleVariants({ variant, size })),
        className
      )}
      data-slot="toggle"
      {...props}
    >
      {indicator ? (
        <>
          <ToggleIndicator kind={indicator} />
          {wrapText(children)}
        </>
      ) : (
        wrapText(children)
      )}
    </TogglePrimitive>
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export type { ToggleVariantsProps };
export { Toggle, ToggleIndicator, toggleVariants };
