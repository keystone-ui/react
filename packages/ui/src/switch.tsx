"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";
import { cn, mergeClassName } from "./utils";

export interface SwitchProps extends SwitchPrimitive.Root.Props {
  /**
   * Size variant of the switch
   * @default "default"
   */
  size?: "sm" | "default";
}

export const Switch = ({
  className,
  size = "default",
  ref,
  ...props
}: SwitchProps & React.RefAttributes<HTMLButtonElement>) => {
  return (
    <SwitchPrimitive.Root
      className={mergeClassName(
        cn(
          "peer group/switch relative inline-flex shrink-0 cursor-pointer touch-manipulation items-center rounded-(--ks-pill-radius,9999px) border border-transparent transition-[background-color,border-color] duration-(--duration-fast,125ms)",
          // Size variants
          "data-[size=default]:h-4.5 data-[size=default]:w-8",
          "data-[size=sm]:h-3.5 data-[size=sm]:w-6",
          // State colors
          "data-checked:bg-primary data-unchecked:bg-input",
          "dark:data-unchecked:bg-input/80",
          // Focus styles - outside outline like buttons
          "focus:ring-0 focus:ring-offset-0 focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
          // Invalid styles
          "aria-invalid:border-destructive aria-invalid:transition-none aria-invalid:focus-visible:outline-destructive/50 dark:aria-invalid:border-destructive/50",
          // Disabled styles
          "data-disabled:cursor-not-allowed data-disabled:opacity-50",
          // Click area extension — bumped toward AAA touch target
          "after:absolute after:-inset-x-4 after:-inset-y-3"
        ),
        className
      )}
      data-size={size}
      data-slot="switch"
      ref={ref}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "pointer-events-none block rounded-(--ks-pill-radius,9999px) ring-0 transition-transform duration-(--duration-fast,125ms) ease-(--ease-ks-in-out,cubic-bezier(0.77,0,0.175,1))",
          "bg-background dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground",
          // Size variants for thumb
          "group-data-[size=default]/switch:size-4",
          "group-data-[size=sm]/switch:size-3",
          // Translation based on state
          "group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)]",
          "group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)]",
          // In RTL the thumb starts at the right edge, so it travels left
          "rtl:group-data-[size=default]/switch:data-checked:-translate-x-[calc(100%-2px)]",
          "rtl:group-data-[size=sm]/switch:data-checked:-translate-x-[calc(100%-2px)]",
          "group-data-[size=default]/switch:data-unchecked:translate-x-0",
          "group-data-[size=sm]/switch:data-unchecked:translate-x-0"
        )}
        data-slot="switch-thumb"
      />
    </SwitchPrimitive.Root>
  );
};

Switch.displayName = "Switch";
