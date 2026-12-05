"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { cn, mergeClassName } from "./utils";

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      className={mergeClassName(
        cn(
          // Base styles. `touch-manipulation`: two quick taps toggle twice
          // instead of zooming the page. The browser's tap flash stays, the
          // press feedback for a box with no hover tone.
          "peer relative flex size-4 shrink-0 touch-manipulation items-center justify-center rounded-sm border",
          "border-input bg-input-bg",
          // Smooth color transitions
          "transition-colors duration-(--duration-fast,125ms)",
          // Click area extension — bumped toward AAA touch target (~36×24)
          "after:absolute after:-inset-x-4 after:-inset-y-3",
          // Checked state
          "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground",
          // Focus styles - outside border like buttons
          "focus:ring-0 focus:ring-offset-0 focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
          // Invalid styles - border change always, outline only on focus, no transition
          "aria-invalid:border-destructive aria-invalid:transition-none dark:aria-invalid:border-destructive/50",
          "aria-invalid:focus-visible:outline-destructive/50",
          "aria-invalid:data-checked:border-destructive aria-invalid:data-checked:bg-destructive aria-invalid:data-checked:text-destructive-foreground",
          // Disabled styles. Base UI renders a <span>, so :disabled never matches;
          // data-disabled is what dims it outside a Field.
          "disabled:cursor-not-allowed disabled:opacity-50 group-has-disabled/field:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50"
        ),
        className
      )}
      data-slot="checkbox"
      {...props}
    >
      <CheckboxPrimitive.Indicator
        className={cn(
          "grid place-content-center text-current [&>svg]:size-3.5",
          // The check is drawn, like Toggle's indicator: `pathLength` makes
          // the stroke one unit long, so a dash offset of 1 hides it and 0
          // draws it in. Unchecking runs it back. Kept mounted so both play
          // out; the draw waits a beat for the box to fill.
          "[&_path]:transition-[stroke-dashoffset] [&_path]:delay-[calc(var(--duration-fast,125ms)*0.6)] [&_path]:duration-(--duration-base,180ms) [&_path]:ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
          "[&_path]:[stroke-dasharray:1] [&_path]:[stroke-dashoffset:1]",
          "data-[checked]:[&_path]:[stroke-dashoffset:0] data-[indeterminate]:[&_path]:[stroke-dashoffset:0]"
        )}
        data-slot="checkbox-indicator"
        keepMounted
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
          <path
            d="M3.5 8.5l3 3 6-6.5"
            pathLength={1}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
