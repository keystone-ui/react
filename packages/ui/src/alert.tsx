import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const alertVariants = cva(
  [
    // A size container, so a narrow alert can put its action on a row of
    // its own (see AlertAction).
    "group/alert @container/alert relative grid w-full gap-0.5 rounded-lg border px-4 py-3 text-start text-sm",
    // SVG boilerplate
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    // Columns: the icon (when an SVG is a direct child), the text, and the
    // action (when present). The text track is minmax(0,1fr), so an
    // unbreakable file name or URL wraps instead of widening the alert.
    "has-[>svg]:grid-cols-[auto_minmax(0,1fr)] has-[>svg]:gap-x-2",
    "has-data-[slot=alert-action]:grid-cols-[minmax(0,1fr)_auto] has-data-[slot=alert-action]:gap-x-2",
    "has-[>svg]:has-data-[slot=alert-action]:grid-cols-[auto_minmax(0,1fr)_auto]",
    // Icon spans both title + description rows
    "*:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "border-border-muted bg-card text-card-foreground *:data-[slot=alert-description]:text-muted-foreground",
        // Status variants tint the surface from the status token and colour
        // the icon from its text token (`--success-text`, `--warning-text`,
        // falling back to the fill inline for an older base.css; `--info`
        // and `--destructive` serve as both). The fills are tuned
        // as fills: a `text-warning` icon on its tint is under 2:1. The text
        // stays neutral; the icon and border carry the signal, as Toast's do.
        success:
          "border-success/30 bg-success/10 text-card-foreground *:data-[slot=alert-description]:text-muted-foreground *:[svg]:text-(--success-text,var(--success))",
        warning:
          "border-warning/40 bg-warning/10 text-card-foreground *:data-[slot=alert-description]:text-muted-foreground *:[svg]:text-(--warning-text,var(--warning))",
        error:
          "border-destructive/30 bg-destructive/10 text-card-foreground *:data-[slot=alert-description]:text-muted-foreground *:[svg]:text-destructive",
        info: "border-info/30 bg-info/10 text-card-foreground *:data-[slot=alert-description]:text-muted-foreground *:[svg]:text-info",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

type AlertVariantsProps = VariantProps<typeof alertVariants>;

// ---------------------------------------------------------------------------
// Alert
// ---------------------------------------------------------------------------

export interface AlertProps
  extends React.ComponentProps<"div">,
    AlertVariantsProps {
  /**
   * The visual style of the alert.
   * @default "default"
   */
  variant?: "default" | "success" | "warning" | "error" | "info";
}

const Alert = ({
  className,
  variant,
  ref,
  ...props
}: AlertProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn(alertVariants({ variant }), className)}
    data-slot="alert"
    ref={ref}
    role="alert"
    {...props}
  />
);

Alert.displayName = "Alert";

// ---------------------------------------------------------------------------
// AlertTitle
// ---------------------------------------------------------------------------

export interface AlertTitleProps extends React.ComponentProps<"div"> {}

const AlertTitle = ({
  className,
  ref,
  ...props
}: AlertTitleProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "wrap-anywhere col-start-1 font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_a]:active:text-foreground",
      className
    )}
    data-slot="alert-title"
    ref={ref}
    {...props}
  />
);

AlertTitle.displayName = "AlertTitle";

// ---------------------------------------------------------------------------
// AlertDescription
// ---------------------------------------------------------------------------

export interface AlertDescriptionProps extends React.ComponentProps<"div"> {}

const AlertDescription = ({
  className,
  ref,
  ...props
}: AlertDescriptionProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "wrap-anywhere col-start-1 text-balance text-sm group-has-[>svg]/alert:col-start-2 md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_a]:active:text-foreground [&_p:not(:last-child)]:mb-4",
      className
    )}
    data-slot="alert-description"
    ref={ref}
    {...props}
  />
);

AlertDescription.displayName = "AlertDescription";

// ---------------------------------------------------------------------------
// AlertAction
// ---------------------------------------------------------------------------

export interface AlertActionProps extends React.ComponentProps<"div"> {}

const AlertAction = ({
  className,
  ref,
  ...props
}: AlertActionProps & React.RefAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // The last grid column, beside the title and description: in flow, so
      // a long or translated label pushes the text over instead of covering
      // it, and it sits at the inline end in RTL. -me-1 keeps it where the
      // old absolute `right-3` put it.
      "col-[-2/-1] row-span-2 row-start-1 ms-2 -me-1 self-start",
      // When the alert's content box is under 16rem (a narrow column, or 200%
      // text) it gets a row of its own under the text, which would otherwise
      // be squeezed to nothing. The title and description name their column,
      // so they never flow into the one this leaves empty.
      "@max-3xs/alert:col-span-full @max-3xs/alert:row-auto @max-3xs/alert:mx-0 @max-3xs/alert:mt-1.5",
      className
    )}
    data-slot="alert-action"
    ref={ref}
    {...props}
  />
);

AlertAction.displayName = "AlertAction";

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export { Alert, AlertAction, AlertDescription, AlertTitle, alertVariants };
