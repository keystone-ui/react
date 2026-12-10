"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle as LoaderCircleIcon } from "lucide-react";
import type * as React from "react";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const buttonVariants = cva(
  "relative z-0 inline-flex shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-(--ks-control-radius,calc(var(--radius)*0.8)) font-medium text-sm transition-[scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) [-webkit-tap-highlight-color:transparent] focus:ring-0 focus:ring-offset-0 focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-loading:cursor-not-allowed data-loading:active:scale-100 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90 disabled:bg-primary/50 disabled:text-primary-foreground/50 data-loading:bg-primary/50 data-loading:text-primary-foreground/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-hover disabled:bg-secondary/50 disabled:text-secondary-foreground/50 data-loading:bg-secondary/50 data-loading:text-secondary-foreground/50",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:outline-destructive/50 active:bg-destructive/90 disabled:bg-destructive/50 disabled:text-destructive-foreground/50 data-loading:bg-destructive/50 data-loading:text-destructive-foreground/50",
        ghost:
          "bg-transparent hover:bg-accent active:bg-accent disabled:bg-transparent disabled:text-foreground/50 data-loading:bg-transparent data-loading:text-foreground/50",
        outline:
          "border border-input bg-background text-foreground shadow-xs hover:bg-accent hover:text-foreground active:bg-accent active:text-foreground disabled:border-border/50 disabled:bg-transparent disabled:text-foreground/50 aria-expanded:bg-accent aria-expanded:text-foreground aria-expanded:disabled:text-foreground/50 data-loading:border-border/50 data-loading:bg-transparent data-disabled:text-foreground/50 data-loading:text-foreground/50 dark:border-input dark:bg-input-bg dark:active:bg-input/50 dark:hover:bg-input/50",
        // The base turns the browser's tap flash off, so the press needs its
        // own sign: the hover underline.
        link: "text-primary underline-offset-4 hover:underline active:scale-100 active:underline",
      },
      // Only the 24px rung restates the radius. `rounded-md` on a 24px box
      // leaves 4px of straight edge per side and the corner arcs nearly meet,
      // which reads as a lozenge rather than a button; `rounded-sm` leaves 12px.
      // Every other rung keeps the base, so a button of any size lines up with
      // the Input, InputGroup, SelectTrigger and NativeSelect beside it.
      size: {
        default: "h-(--ks-control-md,2.5rem) px-4 py-2",
        xs: "h-(--ks-control-xs,1.5rem) rounded-sm px-2.5 py-1 text-xs",
        sm: "h-(--ks-control-sm,2rem) px-3 py-1.5",
        lg: "h-(--ks-control-lg,3rem) px-5 py-3.5 text-base",
        icon: "size-(--ks-control-md,2.5rem) p-2",
        "icon-xs": "size-(--ks-control-xs,1.5rem) rounded-sm p-0.5",
        "icon-sm": "size-(--ks-control-sm,2rem) p-1.5",
        "icon-lg": "size-(--ks-control-lg,3rem) p-2.5",
      },
      fullWidth: {
        true: "w-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ButtonVariantsProps = VariantProps<typeof buttonVariants>;

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

export interface ButtonProps
  extends ButtonPrimitive.Props,
    ButtonVariantsProps {
  /** Whether the button should span the full width of its container. */
  fullWidth?: boolean;
  /**
   * Shows a loading spinner and disables the button. A loading button stays
   * in the tab order (`aria-disabled`, not the native `disabled`), so focus
   * is not lost when a pressed button starts loading. Pass
   * `focusableWhenDisabled={false}` to opt out.
   */
  isLoading?: boolean;
  /**
   * The size of the button.
   * @default "default"
   */
  size?:
    | "xs"
    | "sm"
    | "default"
    | "lg"
    | "icon"
    | "icon-xs"
    | "icon-sm"
    | "icon-lg";
  /**
   * The visual style of the button.
   * @default "default"
   */
  variant?:
    | "default"
    | "secondary"
    | "destructive"
    | "ghost"
    | "outline"
    | "link";
}

const Button = ({
  className,
  variant = "default",
  size = "default",
  fullWidth,
  isLoading = false,
  disabled,
  focusableWhenDisabled,
  type = "button",
  children,
  ref,
  ...props
}: ButtonProps & React.RefAttributes<HTMLButtonElement>) => {
  const isDisabled = isLoading || disabled;

  return (
    <ButtonPrimitive
      className={mergeClassName(
        cn(
          buttonVariants({ variant, size, fullWidth }),
          isLoading && "relative"
        ),
        className
      )}
      data-loading={isLoading || undefined}
      data-slot="button"
      disabled={isDisabled}
      // Not aria-busy: JAWS can hide the contents of a busy element, which
      // would take the button's name with it. aria-disabled (from
      // focusableWhenDisabled) already says it can't be pressed.
      focusableWhenDisabled={focusableWhenDisabled ?? (isLoading && !disabled)}
      ref={ref}
      type={type}
      {...props}
    >
      {/*
        Children are direct flex items of the button so that a consumer's
        layout overrides land on them — `justify-start` on the button, `ml-auto`
        on a trailing chevron, `flex-1` on a label. A permanent wrapper span is
        shrink-to-fit and self-centering, which silently swallowed all three.
        The wrapper exists only while loading, where it is what the spinner is
        laid over; it is shrink-to-fit there too, so the button keeps its width.
      */}
      {isLoading ? (
        <span className="inline-flex items-center justify-center gap-2 opacity-0">
          {children}
        </span>
      ) : (
        children
      )}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <LoaderCircleIcon
            aria-hidden="true"
            className="animate-spin"
            size={16}
          />
        </div>
      )}
    </ButtonPrimitive>
  );
};

Button.displayName = "Button";

export type { ButtonVariantsProps };
export { Button, buttonVariants };
