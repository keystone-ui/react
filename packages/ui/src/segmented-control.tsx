"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cva } from "class-variance-authority";
import { useLayoutEffect, useRef } from "react";
import { cn, mergeClassName, SLIDING_INDICATOR_MOTION } from "./utils";

const controlVariants = cva(
  "group/segments relative inline-grid w-fit max-w-full auto-cols-fr grid-flow-col grid-rows-[auto] rounded-lg bg-muted p-1 align-middle aria-invalid:outline-1 aria-invalid:outline-destructive data-[shape=pill]:rounded-full",
  {
    variants: {
      size: {
        sm: "min-h-(--ks-control-sm,2rem) [--ks-segment-padding:0.5rem]",
        default:
          "min-h-(--ks-control-md,2.5rem) [--ks-segment-padding:0.75rem]",
        lg: "min-h-(--ks-control-lg,3rem) [--ks-segment-padding:1rem]",
      },
    },
  }
);

const corners = "rounded-md group-data-[shape=pill]/segments:rounded-full";
const highlight = "bg-background shadow-sm dark:bg-input-bg";

// An absolute grid child occupies the first column without creating a track.
// Each step is exactly one column, even after a resize or a font swap. No
// pixel measurements or resize observers are needed.
function SegmentIndicator() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const indicator = ref.current;
    const group = indicator?.parentElement;
    if (!(indicator && group)) {
      return;
    }

    // Follow the committed radio, never the click or focus target. A controlled
    // parent can decline the request or wait for confirmation before updating.
    let previous: Element | undefined;
    const sync = () => {
      const items = Array.from(
        group.querySelectorAll(':scope > [role="radio"]')
      );
      const selected = items.find((item) => item.hasAttribute("data-checked"));
      if (previous !== selected) {
        indicator.toggleAttribute("data-sliding", !!previous && !!selected);
      }
      indicator.toggleAttribute("data-ready", !!selected);
      if (selected) {
        indicator.style.setProperty(
          "--ks-segment-offset",
          `${items.indexOf(selected) * 100}%`
        );
      }
      previous = selected;
    };

    sync();
    const observer = new MutationObserver(sync);
    observer.observe(group, {
      attributeFilter: ["data-checked"],
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, []);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "peer/indicator pointer-events-none absolute inset-0 col-[1/2] row-[1/2] hidden translate-x-(--ks-segment-offset) data-ready:block rtl:-translate-x-(--ks-segment-offset)",
        corners,
        highlight,
        SLIDING_INDICATOR_MOTION
      )}
      data-slot="segmented-control-indicator"
      ref={ref}
    />
  );
}

interface SegmentedControlProps<Value extends string = string>
  extends RadioGroup.Props<Value> {
  /** Corner shape of the track and selected segment. */
  shape?: "rounded" | "pill";
  /** Height tier of the whole control, including the inset around each item. */
  size?: "sm" | "default" | "lg";
}

function SegmentedControl<Value extends string = string>({
  children,
  className,
  shape = "rounded",
  size = "default",
  ...props
}: SegmentedControlProps<Value>) {
  return (
    <RadioGroup
      className={mergeClassName(controlVariants({ size }), className)}
      data-shape={shape}
      data-size={size}
      data-slot="segmented-control"
      {...props}
    >
      <SegmentIndicator />
      {children}
    </RadioGroup>
  );
}

type SegmentedControlItemProps = Radio.Root.Props<string>;

function SegmentedControlItem({
  children,
  className,
  ...props
}: SegmentedControlItemProps) {
  return (
    <Radio.Root
      className={mergeClassName(
        cn(
          "relative flex min-w-0 cursor-pointer touch-manipulation select-none items-center justify-center px-(--ks-segment-padding) py-1 text-center font-medium text-muted-foreground text-sm leading-4 [-webkit-tap-highlight-color:transparent] group-data-[size=sm]/segments:py-0.5",
          corners,
          "transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "not-data-disabled:not-data-readonly:hover:text-foreground not-data-disabled:not-data-readonly:active:text-foreground",
          "data-checked:text-foreground forced-colors:data-checked:outline-1",
          // Show the selection in server HTML before the indicator takes over.
          "peer-not-data-ready/indicator:data-checked:bg-background peer-not-data-ready/indicator:data-checked:shadow-sm dark:peer-not-data-ready/indicator:data-checked:bg-input-bg",
          "focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
          "data-disabled:cursor-not-allowed data-readonly:cursor-default data-disabled:opacity-50",
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      data-slot="segmented-control-item"
      {...props}
    >
      {/* Keep the natural padding at full width. In a tight column the
          label can use all but one spacing unit on either side. */}
      <span className="wrap-anywhere flex w-max max-w-[calc(100%+2*var(--ks-segment-padding)-2*var(--spacing))] shrink-0 items-center justify-center gap-1.5 hyphens-auto">
        {children}
      </span>
    </Radio.Root>
  );
}

export type { SegmentedControlItemProps, SegmentedControlProps };
export { SegmentedControl, SegmentedControlItem };
