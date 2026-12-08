"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { useMemo } from "react";
import { Label } from "./label";
import { Separator } from "./separator";
import { cn } from "./utils";

// =============================================================================
// FieldSet
// =============================================================================
export interface FieldSetProps extends React.ComponentProps<"fieldset"> {}

export function FieldSet({ className, ...props }: FieldSetProps) {
  return (
    <fieldset
      className={cn(
        // min-w-0: a fieldset's default min-inline-size is min-content, so an
        // unbreakable token anywhere inside widened it past its container.
        "flex min-w-0 flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3",
        className
      )}
      data-slot="field-set"
      {...props}
    />
  );
}

// =============================================================================
// FieldLegend
// =============================================================================
export interface FieldLegendProps extends React.ComponentProps<"legend"> {
  /**
   * Visual variant of the legend
   * @default "legend"
   */
  variant?: "legend" | "label";
}

export function FieldLegend({
  className,
  variant = "legend",
  ...props
}: FieldLegendProps) {
  return (
    <legend
      className={cn(
        "mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
        className
      )}
      data-slot="field-legend"
      data-variant={variant}
      {...props}
    />
  );
}

// =============================================================================
// FieldGroup
// =============================================================================
export interface FieldGroupProps extends React.ComponentProps<"div"> {}

export function FieldGroup({ className, ...props }: FieldGroupProps) {
  return (
    <div
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-6 data-[slot=checkbox-group]:gap-3 [&>[data-slot=field-group]]:gap-4",
        className
      )}
      data-slot="field-group"
      {...props}
    />
  );
}

// =============================================================================
// Field
// =============================================================================
const fieldVariants = cva(
  // min-w-0: Fields side by side in a `flex-row` FieldGroup share the row
  // instead of each holding its control's widest content.
  "group/field flex w-full min-w-0 gap-2 data-[invalid=true]:text-destructive",
  {
    variants: {
      orientation: {
        vertical: "flex-col [&>*]:w-full [&>.sr-only]:w-auto",
        // A FieldTitle in the row sizes from its text, not `w-fit`: fit-content
        // resolves against the whole row and ignores a sibling's negative
        // margin (a pill's hidden checkbox), so the title came out narrower
        // than its text and FieldLabel's wrap-anywhere broke it mid-word.
        // A checkbox, radio or switch sits beside the first line of a label
        // that wraps, not halfway down it; the label shrinks around it.
        // Beside any other control (an input, a select, a slider) the label
        // never shrinks below its own width and takes at most half the row,
        // so a short label keeps its whole word and a long one wraps instead
        // of squeezing the control. The control after it takes the rest of
        // the row, so a narrow one still sits at the row's end. A row of
        // nothing but buttons (a form's Cancel and Submit) wraps, so large
        // text on a phone stacks them instead of pushing the last one out;
        // it wraps upwards, so the primary (last) lands on top, as the
        // Modal, Drawer and AlertDialog footers stack theirs.
        horizontal: [
          "not-has-[>:not([data-slot=button])]:flex-wrap-reverse",
          "flex-row items-center has-[>[data-slot=field-content]]:items-start has-[>[role=checkbox],>[role=radio],>[role=switch]]:items-start [&>[data-slot=field-label]]:flex-auto [&>[data-slot=field-title]]:w-auto [&>[role=checkbox]]:mt-px [&>[role=radio]]:mt-px",
          "not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]+*]:ms-auto not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]]:max-w-1/2 not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]]:shrink-0",
        ],
        responsive: [
          "@md/field-group:flex-row flex-col @md/field-group:items-center @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:[&>*]:w-auto [&>*]:w-full [&>.sr-only]:w-auto @md/field-group:[&>[data-slot=field-label]]:flex-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
          "@md/field-group:has-[>[role=checkbox],>[role=radio],>[role=switch]]:items-start @md/field-group:has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[role=checkbox]]:mt-px @md/field-group:has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[role=radio]]:mt-px",
          "@md/field-group:not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]+*]:ms-auto @md/field-group:not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]]:max-w-1/2 @md/field-group:not-has-[>[role=checkbox],>[role=radio],>[role=switch]]:[&>[data-slot=field-label]]:shrink-0",
        ],
      },
    },
    defaultVariants: {
      orientation: "vertical",
    },
  }
);

export interface FieldProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof fieldVariants> {}

export function Field({
  className,
  orientation = "vertical",
  ...props
}: FieldProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: Field wraps any control type, not strictly form-related
    <div
      className={cn(fieldVariants({ orientation }), className)}
      data-orientation={orientation}
      data-slot="field"
      role="group"
      {...props}
    />
  );
}

// =============================================================================
// FieldContent
// =============================================================================
export interface FieldContentProps extends React.ComponentProps<"div"> {}

export function FieldContent({ className, ...props }: FieldContentProps) {
  return (
    <div
      className={cn(
        "group/field-content flex min-w-0 flex-1 flex-col gap-0.5 leading-snug",
        className
      )}
      data-slot="field-content"
      {...props}
    />
  );
}

// =============================================================================
// FieldLabel
// =============================================================================
export interface FieldLabelProps extends React.ComponentProps<typeof Label> {}

export function FieldLabel({ className, ...props }: FieldLabelProps) {
  return (
    <Label
      className={cn(
        // wrap-anywhere: the label is a flex box, so its text is an anonymous
        // flex item that could not shrink below its longest word.
        "group/field-label peer/field-label wrap-anywhere flex w-fit gap-2 leading-snug has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-[>[data-slot=field]]:border-primary/10 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 group-data-[disabled=true]/field:opacity-50 dark:has-data-checked:bg-primary/10 [&>*]:data-[slot=field]:p-2.5",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
        className
      )}
      data-slot="field-label"
      {...props}
    />
  );
}

// =============================================================================
// FieldTitle
// =============================================================================
export interface FieldTitleProps extends React.ComponentProps<"div"> {}

export function FieldTitle({ className, ...props }: FieldTitleProps) {
  return (
    <div
      className={cn(
        "flex w-fit items-center gap-2 font-medium text-sm leading-snug group-data-[disabled=true]/field:opacity-50",
        className
      )}
      data-slot="field-title"
      {...props}
    />
  );
}

// =============================================================================
// FieldDescription
// =============================================================================
export interface FieldDescriptionProps extends React.ComponentProps<"p"> {}

export function FieldDescription({
  className,
  ...props
}: FieldDescriptionProps) {
  return (
    <p
      className={cn(
        "wrap-anywhere text-left font-normal text-muted-foreground text-sm leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
        "nth-last-2:-mt-1 last:mt-0",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a]:hover:text-primary [&>a]:active:text-primary",
        "group-data-[invalid=true]/field:text-destructive",
        className
      )}
      data-slot="field-description"
      {...props}
    />
  );
}

// =============================================================================
// FieldSeparator
// =============================================================================
export interface FieldSeparatorProps extends React.ComponentProps<"div"> {
  children?: React.ReactNode;
}

/**
 * A line across the group, with optional text over its middle. One line of
 * text (or none) keeps it 20px tall; text that wraps (large text, a long
 * translation, a narrow column) makes it grow, breaking a word wider than
 * the column, so it never runs over what comes next. The line stays on the
 * middle of the text and each wrapped line is centred.
 */
export function FieldSeparator({
  children,
  className,
  ...props
}: FieldSeparatorProps) {
  return (
    <div
      className={cn(
        "relative -my-2 min-h-5 text-sm group-data-[variant=outline]/field-group:-mb-2",
        className
      )}
      data-content={!!children}
      data-slot="field-separator"
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          className="wrap-anywhere relative mx-auto block w-fit bg-background px-2 text-center text-muted-foreground"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      )}
    </div>
  );
}

// =============================================================================
// FieldError
// =============================================================================
export interface FieldErrorProps extends React.ComponentProps<"div"> {
  /**
   * Array of error objects with message property
   */
  errors?: Array<{ message?: string } | undefined>;
}

export function FieldError({
  className,
  children,
  errors,
  ...props
}: FieldErrorProps) {
  const content = useMemo(() => {
    if (children) {
      return children;
    }

    if (!errors?.length) {
      return null;
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ];

    if (uniqueErrors?.length === 1) {
      return uniqueErrors[0]?.message;
    }

    return (
      <ul className="ml-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error, index) =>
            // biome-ignore lint/suspicious/noArrayIndexKey: error messages are positional and never reorder
            error?.message && <li key={index}>{error.message}</li>
        )}
      </ul>
    );
  }, [children, errors]);

  if (!content) {
    return null;
  }

  return (
    <div
      className={cn(
        // Fade in (opacity only, so nothing reflows); the input's red border
        // stays instant. wrap-anywhere: a server message can echo an email,
        // a URL or an ID.
        "wrap-anywhere font-normal text-destructive text-sm starting:opacity-0 transition-opacity duration-(--duration-fast,125ms)",
        className
      )}
      data-slot="field-error"
      role="alert"
      {...props}
    >
      {content}
    </div>
  );
}
