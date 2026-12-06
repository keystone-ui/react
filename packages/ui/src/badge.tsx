"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Status tones
// ---------------------------------------------------------------------------

/** The two appearances of a status tone. */
const SOLID = "solid";
const SOFT = "soft";

/**
 * The red status tone is `error`. `destructive` is its deprecated alias: it
 * draws exactly what `error` draws, in either appearance, and keeps
 * `data-variant="destructive"` so existing selectors still match.
 */
const RED_TONE_NAMES = ["error", "destructive"] as const;

const STATUS_TONE_NAMES: readonly string[] = [
  "success",
  "warning",
  "info",
  ...RED_TONE_NAMES,
];

/**
 * Status colours are Tailwind palette steps, not theme tokens: Badge is the
 * one component allowed a palette of its own (`status-tokens.test.ts`).
 * Soft is a borderless tint: the solid fill's colour at 10% (15% in dark
 * mode, and for amber, which is too light to show at 10% on white), with a
 * text step that stays legible on that tint. In a table the row lines already
 * frame each cell, so a border would be one outline too many.
 *
 * Four soft text colours are a palette step moved by OKLCH lightness only
 * (chroma and hue kept): light warning (amber-700) and error (red-700) a
 * little darker, dark info (blue-400) and error (red-400) a little lighter.
 * The plain steps fall under 4.5:1 on a selected or hovered table row
 * (`bg-muted`, `bg-muted/50`); `apps/docs/tests/badge-soft-contrast.test.ts`
 * holds every soft tone to 4.5:1 on all three rows.
 */
const STATUS_COLORS = {
  success: {
    [SOLID]: "bg-green-700 text-green-50 dark:bg-green-500 dark:text-green-950",
    [SOFT]:
      "bg-green-700/10 text-green-800 dark:bg-green-500/15 dark:text-green-400",
  },
  warning: {
    [SOLID]: "bg-amber-400 text-amber-950",
    [SOFT]:
      "bg-amber-400/15 text-[oklch(53.6%_0.163_48.998)] dark:text-amber-400",
  },
  info: {
    [SOLID]: "bg-blue-600 text-blue-50 dark:bg-blue-400 dark:text-blue-950",
    [SOFT]:
      "bg-blue-600/10 text-blue-700 dark:bg-blue-400/15 dark:text-[oklch(74%_0.165_254.624)]",
  },
  red: {
    [SOLID]: "bg-red-700 text-red-50 dark:bg-red-400 dark:text-red-950",
    [SOFT]:
      "bg-red-700/10 text-[oklch(49.1%_0.213_27.518)] dark:bg-red-400/15 dark:text-[oklch(75.5%_0.191_22.216)]",
  },
} as const;

/**
 * A linked status Badge keeps its fill on hover and underlines instead. The
 * offset is 2px, as for the link variant: Badge clips overflow, and at
 * size="sm" a 4px offset puts the underline outside the 16px box.
 */
const STATUS_LINK =
  "underline-offset-2 [a,button]:hover:underline [a,button]:active:underline";

/**
 * The red tone keeps the focus-ring colour `destructive` always had, so a
 * consumer who adds a ring width (`focus-visible:ring-2`) keeps its colour.
 */
const RED_RING =
  "focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40";

type StatusVariant =
  | "success"
  | "warning"
  | "info"
  | (typeof RED_TONE_NAMES)[number];

/**
 * A soft tone's BadgeDot is the hue's 500 step in both themes: brighter than
 * the text step, so the dot reads at a glance while the label stays quiet.
 * It is a variable, not a fill class, so a consumer's `fill-*` on the dot
 * still wins. A solid Badge has none and its dot takes the label colour.
 */
const STATUS_DOTS = {
  success: "[--badge-dot:var(--color-green-500)]",
  warning: "[--badge-dot:var(--color-amber-500)]",
  info: "[--badge-dot:var(--color-blue-500)]",
  red: "[--badge-dot:var(--color-red-500)]",
} as const;

/**
 * Light text on a solid fill needs medium weight to hold its strokes; the
 * quiet appearances are regular at the default size.
 */
const SOLID_WEIGHT = "font-medium";

const STATUS_TONES: {
  variants: StatusVariant[];
  colors: (typeof STATUS_COLORS)[keyof typeof STATUS_COLORS];
  dot: (typeof STATUS_DOTS)[keyof typeof STATUS_DOTS];
}[] = [
  {
    variants: ["success"],
    colors: STATUS_COLORS.success,
    dot: STATUS_DOTS.success,
  },
  {
    variants: ["warning"],
    colors: STATUS_COLORS.warning,
    dot: STATUS_DOTS.warning,
  },
  { variants: ["info"], colors: STATUS_COLORS.info, dot: STATUS_DOTS.info },
  {
    variants: [...RED_TONE_NAMES],
    colors: STATUS_COLORS.red,
    dot: STATUS_DOTS.red,
  },
];

const statusCompounds = STATUS_TONES.flatMap(({ variants, colors, dot }) =>
  ([SOLID, SOFT] as const).map((appearance) => ({
    variant: variants,
    appearance,
    class:
      appearance === SOLID
        ? `${colors[SOLID]} ${SOLID_WEIGHT}`
        : `${colors[SOFT]} ${dot}`,
  }))
);

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

/**
 * The neutral tint, as a variable so one `bg-foreground/(--badge-tint)` class
 * serves both themes and a consumer's `bg-*` still replaces it. 6% is a step
 * darker than the light page and any row; dark mode needs 10% to clear the
 * page by as much as the status tints do.
 */
const NEUTRAL_TINT =
  "[--badge-tint:6%] [--badge-tint-hover:10%] dark:[--badge-tint:10%] dark:[--badge-tint-hover:15%]";

/**
 * Hover belongs to a Badge rendered as a link or a button; a static label
 * that reacts to the pointer suggests it can be clicked. Each hover has an
 * `active:` twin, the press on a phone, which replaces the browser's grey
 * tap flash.
 *
 * An avatar or mark (`data-slot="avatar"`) sits 4px from the start, as in Tag
 * and ComboboxChip: 3px of padding inside the 1px border every Badge has. That
 * is the reference chip, a Badge rendered as a link to another record.
 */
const badgeClasses = cva(
  `inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-full border border-transparent font-normal transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 has-[[data-slot=avatar]]:ps-0.75 [&_svg:not([class*='size-'])]:size-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [a,button]:cursor-pointer [a,button]:touch-manipulation [a,button]:transition-colors [a,button]:[-webkit-tap-highlight-color:transparent] ${NEUTRAL_TINT}`,
  {
    variants: {
      variant: {
        default: `bg-primary text-primary-foreground ${SOLID_WEIGHT} [a,button]:hover:bg-primary/80 [a,button]:active:bg-primary/80`,
        // Neutral text is the foreground at 70%: quiet beside body text, as a
        // label should be, and 4.5:1 or better on every table row in both
        // themes (`badge-soft-contrast.test.ts`). The fill is a translucent
        // foreground tint, not --secondary: --secondary equals --muted, so on a
        // selected row a bg-secondary Badge vanished. A theme's own
        // --secondary therefore no longer reaches Badge.
        secondary:
          "bg-foreground/(--badge-tint) text-foreground/70 [a,button]:hover:bg-foreground/(--badge-tint-hover) [a,button]:active:bg-foreground/(--badge-tint-hover)",
        success: STATUS_LINK,
        warning: STATUS_LINK,
        info: STATUS_LINK,
        [RED_TONE_NAMES[0]]: `${STATUS_LINK} ${RED_RING}`,
        [RED_TONE_NAMES[1]]: `${STATUS_LINK} ${RED_RING}`,
        // Hover fills use the tint, not bg-muted, which vanishes on a
        // selected row for the same reason as --secondary.
        outline:
          "border-border text-foreground/70 [a,button]:hover:bg-foreground/(--badge-tint) [a,button]:active:bg-foreground/(--badge-tint)",
        ghost:
          "text-foreground/70 [a,button]:hover:bg-foreground/(--badge-tint) [a,button]:active:bg-foreground/(--badge-tint)",
        link: "text-primary underline-offset-2 [a,button]:hover:underline [a,button]:active:underline",
      },
      appearance: {
        [SOLID]: "",
        [SOFT]: "",
      },
      size: {
        default: "h-5 px-2 text-xs",
        // Quiet Badges are 400 at 12px; 10px needs 500 to stay legible. The
        // default variant and solid tones are 500 at both sizes.
        sm: "h-4 px-1.5 font-medium text-[10px]",
      },
    },
    compoundVariants: statusCompounds,
    defaultVariants: {
      variant: "default",
      appearance: SOFT,
      size: "default",
    },
  }
);

/**
 * Badge's classes, merged so a later class wins over an earlier one of the
 * same property (the default variant's weight over the base weight), so the
 * helper can be applied directly to any element.
 */
const badgeVariants = (props?: Parameters<typeof badgeClasses>[0]) =>
  cn(badgeClasses(props));

// ---------------------------------------------------------------------------
// Badge
// ---------------------------------------------------------------------------

interface BadgeProps
  extends useRender.ComponentProps<"span">,
    VariantProps<typeof badgeClasses> {
  /**
   * How a status tone is filled: a soft, borderless tint, or a solid fill for
   * a count or an alert that has to stand out. Other variants ignore it, so a
   * bare `<Badge>` (the `default` variant) is still a solid primary fill.
   * @default "soft"
   */
  appearance?: typeof SOLID | typeof SOFT;
  /**
   * The size of the badge.
   * @default "default"
   */
  size?: "default" | "sm";
  /**
   * The visual style of the badge. `success`, `warning`, `info` and `error`
   * are status tones and follow `appearance`.
   *
   * `destructive` is deprecated: use `error`. It draws the same Badge
   * (soft by default) and will be removed in a later release.
   * @default "default"
   */
  variant?:
    | "default"
    | "secondary"
    | "success"
    | "warning"
    | "info"
    | "error"
    | BadgeDestructiveVariant
    | "outline"
    | "ghost"
    | "link";
}

/**
 * @deprecated Use `variant="error"`, which draws the same Badge. `destructive`
 * will be removed from Badge in a later release.
 */
type BadgeDestructiveVariant = "destructive";

function Badge({
  className,
  variant = "default",
  appearance = SOFT,
  size,
  render,
  ...props
}: BadgeProps) {
  const isStatus = STATUS_TONE_NAMES.includes(variant);
  return useRender({
    defaultTagName: "span",
    render,
    props: mergeProps<"span">(
      {
        className: badgeVariants({ variant, appearance, size, className }),
      },
      props
    ),
    state: {
      slot: "badge",
      variant,
      appearance: isStatus ? appearance : undefined,
    },
  });
}

// ---------------------------------------------------------------------------
// BadgeDot
// ---------------------------------------------------------------------------

/**
 * A status dot: an icon like any other, so it goes in as a child and takes
 * `data-icon` for its side (`inline-start` unless you say otherwise). In a
 * soft status tone it paints the tone's 500 step, brighter than the label;
 * anywhere else it takes the label's colour. Decorative: the label says the
 * status. Recolour it with a `fill-*` class, such as `fill-destructive`.
 */
function BadgeDot({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-1.5 fill-(--badge-dot,currentColor)", className)}
      data-icon="inline-start"
      data-slot="badge-dot"
      viewBox="0 0 6 6"
      {...props}
    >
      <circle cx="3" cy="3" r="3" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export type { BadgeProps };
export { Badge, BadgeDot, badgeVariants };
