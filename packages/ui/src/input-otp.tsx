"use client";

import { OTPField } from "@base-ui/react/otp-field";
import { Minus as MinusIcon } from "lucide-react";
import type * as React from "react";
import { Spinner } from "./spinner";
import { cn, mergeClassName } from "./utils";

export type InputOTPProps = Omit<OTPField.Root.Props, "render"> & {
  /**
   * Whether the input is in a loading state
   */
  isLoading?: boolean;
};

const InputOTP = ({
  className,
  isLoading = false,
  disabled,
  children,
  ...props
}: InputOTPProps) => (
  // max-w-full and min-w-0 down to the slots: six 40px slots, separators
  // and the spinner are ~320px, wider than a dialog on a phone, so the
  // slots narrow to fit instead of running past it.
  <div className="inline-flex max-w-full items-center gap-2">
    <OTPField.Root
      className={mergeClassName(
        "cn-input-otp flex min-w-0 items-center has-disabled:opacity-50",
        className
      )}
      data-slot="input-otp"
      disabled={disabled || isLoading}
      {...props}
    >
      {children}
    </OTPField.Root>
    {/* Hidden from assistive tech: the disabled slots already say the
        field is busy. */}
    {isLoading && (
      <Spinner aria-hidden="true" className="shrink-0 text-muted-foreground" />
    )}
  </div>
);

InputOTP.displayName = "InputOTP";

export interface InputOTPGroupProps extends React.ComponentProps<"div"> {}

export const InputOTPGroup = ({
  className,
  ref,
  ...props
}: InputOTPGroupProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex min-w-0 items-center gap-2", className)}
    data-slot="input-otp-group"
    ref={ref}
    {...props}
  />
);

InputOTPGroup.displayName = "InputOTPGroup";

export type InputOTPSlotProps = OTPField.Input.Props;

export const InputOTPSlot = ({ className, ...props }: InputOTPSlotProps) => (
  <OTPField.Input
    className={mergeClassName(
      cn(
        // 16px on touch (any width — iPads are wide) to prevent iOS focus zoom
        "bg-input-bg text-center pointer-fine:text-sm text-base tabular-nums",
        "relative h-10 w-10 min-w-0 outline-none transition-[color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "rounded-md border border-input shadow-xs",
        // Focus ring matching the Input component
        "focus:border-ring focus:ring-1 focus:ring-ring focus:ring-inset",
        // Invalid states — `aria-invalid` for keystone Field, `data-[invalid]` from Base UI Field.Root
        "aria-invalid:border-destructive aria-invalid:ring-destructive",
        "data-[invalid]:border-destructive data-[invalid]:ring-destructive",
        // Disabled
        "disabled:cursor-not-allowed"
      ),
      className
    )}
    data-slot="input-otp-slot"
    {...props}
  />
);

InputOTPSlot.displayName = "InputOTPSlot";

export type InputOTPSeparatorProps = OTPField.Separator.Props;

export const InputOTPSeparator = ({
  className,
  children,
  ...props
}: InputOTPSeparatorProps) => (
  <OTPField.Separator
    className={mergeClassName(
      "flex items-center [&_svg:not([class*='size-'])]:size-4",
      className
    )}
    data-slot="input-otp-separator"
    {...props}
  >
    {children ?? <MinusIcon aria-hidden="true" />}
  </OTPField.Separator>
);

InputOTPSeparator.displayName = "InputOTPSeparator";

export { InputOTP };
