"use client";

import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cva, type VariantProps } from "class-variance-authority";
import { createContext, useContext, useMemo } from "react";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VIEW_BOX_SIZE = 100;
const STROKE_WIDTH = 8;
const RADIUS = (VIEW_BOX_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const circularProgressVariants = cva("", {
  variants: {
    color: {
      default: "[--progress-indicator:var(--primary)]",
      success:
        "[--progress-indicator:var(--success,oklch(0.627_0.194_149.214))]",
      warning: "[--progress-indicator:var(--warning,oklch(0.769_0.188_70.08))]",
      destructive: "[--progress-indicator:var(--destructive)]",
    },
    size: {
      sm: "size-12",
      default: "size-16",
      lg: "size-24",
    },
  },
  defaultVariants: {
    color: "default",
    size: "default",
  },
});

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface CircularProgressContextValue {
  max: number;
  min: number;
  value: number | null;
}

const CircularProgressContext = createContext<CircularProgressContextValue>({
  value: 0,
  min: 0,
  max: 100,
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CircularProgressColor = NonNullable<
  VariantProps<typeof circularProgressVariants>["color"]
>;

export type CircularProgressSize = NonNullable<
  VariantProps<typeof circularProgressVariants>["size"]
>;

export interface CircularProgressProps extends ProgressPrimitive.Root.Props {
  /** Color variant of the progress indicator */
  color?: CircularProgressColor;
  /** Size variant */
  size?: CircularProgressSize;
}

export interface CircularProgressTrackProps
  extends React.ComponentProps<"circle"> {}
export interface CircularProgressIndicatorProps
  extends React.ComponentProps<"circle"> {}
export interface CircularProgressValueProps
  extends ProgressPrimitive.Value.Props {}
export interface CircularProgressLabelProps
  extends ProgressPrimitive.Label.Props {}

// ---------------------------------------------------------------------------
// CircularProgress (Root)
// ---------------------------------------------------------------------------

function CircularProgress({
  className,
  children,
  color = "default",
  size = "default",
  value = 0,
  ...props
}: CircularProgressProps) {
  const contextValue = useMemo(
    () => ({
      value: value ?? null,
      min: (props.min as number) ?? 0,
      max: (props.max as number) ?? 100,
    }),
    [value, props.min, props.max]
  );

  return (
    <ProgressPrimitive.Root
      className={mergeClassName(
        cn(
          // A size container (its size is fixed), so the label can measure
          // the hole it sits in.
          "group/circular-progress @container/circular-progress relative inline-flex shrink-0 items-center justify-center",
          circularProgressVariants({ color, size })
        ),
        className
      )}
      data-size={size}
      data-slot="circular-progress"
      value={value}
      {...props}
    >
      <CircularProgressContext.Provider value={contextValue}>
        {children ?? (
          <>
            <CircularProgressTrack />
            <CircularProgressIndicator />
            <CircularProgressValue />
          </>
        )}
      </CircularProgressContext.Provider>
    </ProgressPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// CircularProgressTrack
// ---------------------------------------------------------------------------

function CircularProgressTrack({
  className,
  ...props
}: CircularProgressTrackProps) {
  return (
    <svg
      className="absolute inset-0 size-full"
      fill="none"
      viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    >
      <circle
        className={cn("fill-none stroke-muted", className)}
        cx={VIEW_BOX_SIZE / 2}
        cy={VIEW_BOX_SIZE / 2}
        data-slot="circular-progress-track"
        r={RADIUS}
        strokeWidth={STROKE_WIDTH}
        {...props}
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// CircularProgressIndicator
// ---------------------------------------------------------------------------

function CircularProgressIndicator({
  className,
  ...props
}: CircularProgressIndicatorProps) {
  const { value, min, max } = useContext(CircularProgressContext);

  // An empty range (`min` equal to `max`) would divide by zero and hand NaN
  // to the stroke: the ring reads full once the value reaches `max`.
  let normalizedValue: number | null = null;
  if (value !== null && max > min) {
    normalizedValue = Math.min(
      100,
      Math.max(0, ((value - min) / (max - min)) * 100)
    );
  } else if (value !== null) {
    normalizedValue = value >= max ? 100 : 0;
  }

  const strokeDashoffset =
    normalizedValue === null
      ? CIRCUMFERENCE * 0.75
      : CIRCUMFERENCE - (normalizedValue / 100) * CIRCUMFERENCE;

  return (
    <svg
      className={cn(
        "absolute inset-0 size-full -rotate-90",
        value === null && "animate-spin"
      )}
      fill="none"
      viewBox={`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`}
    >
      <circle
        className={cn(
          "fill-none stroke-[var(--progress-indicator)]",
          "transition-[stroke-dashoffset] duration-(--duration-slow,250ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          className
        )}
        cx={VIEW_BOX_SIZE / 2}
        cy={VIEW_BOX_SIZE / 2}
        data-slot="circular-progress-indicator"
        r={RADIUS}
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        strokeWidth={STROKE_WIDTH}
        {...props}
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// CircularProgressValue
// ---------------------------------------------------------------------------

function CircularProgressValue({
  className,
  ...props
}: CircularProgressValueProps) {
  return (
    <ProgressPrimitive.Value
      className={mergeClassName(
        cn(
          "relative font-semibold text-foreground tabular-nums",
          "group-data-[size=sm]/circular-progress:text-xs",
          "group-data-[size=default]/circular-progress:text-sm",
          "group-data-[size=lg]/circular-progress:text-base"
        ),
        className
      )}
      data-slot="circular-progress-value"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// CircularProgressLabel
// ---------------------------------------------------------------------------

/**
 * Sits in the ring's hole, so it is capped at 70% of the ring's width (the
 * hole is 84%, narrower above and below its middle) and wraps, hyphenated
 * where the page's `lang` allows, rather than painting over the ring.
 */
function CircularProgressLabel({
  className,
  ...props
}: CircularProgressLabelProps) {
  return (
    <ProgressPrimitive.Label
      className={mergeClassName(
        cn(
          "wrap-anywhere relative max-w-[70cqi] hyphens-auto text-center text-muted-foreground leading-tight",
          "group-data-[size=sm]/circular-progress:text-[10px]",
          "group-data-[size=default]/circular-progress:text-xs",
          "group-data-[size=lg]/circular-progress:text-sm"
        ),
        className
      )}
      data-slot="circular-progress-label"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export {
  CircularProgress,
  CircularProgressIndicator,
  CircularProgressLabel,
  CircularProgressTrack,
  CircularProgressValue,
  circularProgressVariants,
};
