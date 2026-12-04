"use client";

import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cva, type VariantProps } from "class-variance-authority";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const progressVariants = cva("", {
  variants: {
    color: {
      default: "[--progress-indicator:var(--primary)]",
      success:
        "[--progress-indicator:var(--success,oklch(0.627_0.194_149.214))]",
      warning: "[--progress-indicator:var(--warning,oklch(0.769_0.188_70.08))]",
      destructive: "[--progress-indicator:var(--destructive)]",
    },
  },
  defaultVariants: {
    color: "default",
  },
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProgressColor = NonNullable<
  VariantProps<typeof progressVariants>["color"]
>;

export interface ProgressProps extends ProgressPrimitive.Root.Props {
  /** Color variant of the progress indicator */
  color?: ProgressColor;
}

export interface ProgressTrackProps extends ProgressPrimitive.Track.Props {}
export interface ProgressIndicatorProps
  extends ProgressPrimitive.Indicator.Props {}
export interface ProgressLabelProps extends ProgressPrimitive.Label.Props {}
export interface ProgressValueProps extends ProgressPrimitive.Value.Props {}

// ---------------------------------------------------------------------------
// Progress (Root)
// ---------------------------------------------------------------------------

function Progress({
  className,
  children,
  color = "default",
  ...props
}: ProgressProps) {
  return (
    <ProgressPrimitive.Root
      className={mergeClassName(
        cn("flex w-full flex-col gap-2", progressVariants({ color })),
        className
      )}
      data-slot="progress"
      {...props}
    >
      {children ?? (
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </ProgressPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// ProgressTrack
// ---------------------------------------------------------------------------

function ProgressTrack({ className, ...props }: ProgressTrackProps) {
  return (
    <ProgressPrimitive.Track
      className={mergeClassName(
        "relative h-1 w-full overflow-hidden rounded-full bg-muted",
        className
      )}
      data-slot="progress-track"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// ProgressIndicator
// ---------------------------------------------------------------------------

function ProgressIndicator({ className, ...props }: ProgressIndicatorProps) {
  return (
    <ProgressPrimitive.Indicator
      className={mergeClassName(
        cn(
          "h-full rounded-full bg-[var(--progress-indicator)]",
          // Smooth fill animation (reduced motion handled globally by base.css).
          // This stays a `width` transition: Base UI sets the percentage as an
          // inline `width` and does not expose it as a variable, so there is
          // nothing a transform could read.
          "transition-[width] duration-(--duration-slow,250ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          // Indeterminate: animated sliding bar
          "data-[indeterminate]:w-1/3 data-[indeterminate]:animate-progress-indeterminate"
        ),
        className
      )}
      data-slot="progress-indicator"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// ProgressLabel
// ---------------------------------------------------------------------------

/**
 * Wraps, breaking an unbreakable file name where it must, so the value
 * beside it stays in the row; `leading-snug` keeps the wrapped lines apart.
 */
function ProgressLabel({ className, ...props }: ProgressLabelProps) {
  return (
    <ProgressPrimitive.Label
      className={mergeClassName(
        "wrap-anywhere font-medium text-sm leading-snug",
        className
      )}
      data-slot="progress-label"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// ProgressValue
// ---------------------------------------------------------------------------

function ProgressValue({ className, ...props }: ProgressValueProps) {
  return (
    <ProgressPrimitive.Value
      className={mergeClassName(
        // A label beside it wraps; the value keeps its width and one line.
        "shrink-0 whitespace-nowrap text-muted-foreground text-sm tabular-nums",
        className
      )}
      data-slot="progress-value"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
  progressVariants,
};
