"use client";

import type * as React from "react";
import { cn } from "./utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /**
   * Optional additional className for the textarea
   */
  className?: string;
}

export const Textarea = ({
  className,
  ref,
  ...props
}: TextareaProps & React.RefAttributes<HTMLTextAreaElement>) => (
  <textarea
    className={cn(
      "bg-input-bg pointer-fine:text-sm text-base",
      "rounded-md border border-input",
      "field-sizing-content flex min-h-16 w-full px-3 py-2 shadow-xs outline-none transition-[color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
      "placeholder:text-muted-foreground/70",
      "focus:border-ring focus:ring-1 focus:ring-ring focus:ring-inset",
      "aria-invalid:border-destructive aria-invalid:ring-destructive dark:aria-invalid:ring-destructive",
      "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
      "resize-none",
      className
    )}
    data-slot="textarea"
    ref={ref}
    {...props}
  />
);

Textarea.displayName = "Textarea";
