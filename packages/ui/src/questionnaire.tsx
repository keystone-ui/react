"use client";

/**
 * Questionnaire: a multi-step form that asks one question at a time.
 *
 * Adapted from shadcn/ui's Questionnaire (MIT). The behaviour (active item,
 * validation, skipping, keyboard shortcuts, server-rendered progress) comes
 * from the headless `@shadcn/react/questionnaire` package; this file only
 * styles its parts with Keystone tokens and controls.
 */

import { Questionnaire as QuestionnairePrimitive } from "@shadcn/react/questionnaire";
import type * as React from "react";
import { createContext, useContext } from "react";

import { buttonVariants } from "./button";
import { Input } from "./input";
import { Kbd } from "./kbd";
import { cn } from "./utils";

// =============================================================================
// Size
// =============================================================================
// One tier per row: the root's `size` reaches every control inside it, so a
// questionnaire in a dense chat thread uses 32px buttons and input without a
// prop on each part.
type QuestionnaireSize = "sm" | "default";

const QuestionnaireSizeContext = createContext<QuestionnaireSize>("default");

type NavigationSize = "xs" | "sm" | "default" | "lg";
type NavigationVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "ghost"
  | "outline"
  | "link";

interface NavigationButtonProps {
  /**
   * Button size. Defaults to the questionnaire's `size`.
   */
  size?: NavigationSize;
  /**
   * Button variant.
   */
  variant?: NavigationVariant;
}

// =============================================================================
// Questionnaire
// =============================================================================
type QuestionnaireProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Root
> & {
  /**
   * Height tier for the navigation buttons, the text input and the choice
   * rows. Use `"sm"` on dense screens such as a chat thread.
   * @default "default"
   */
  size?: QuestionnaireSize;
};

function Questionnaire({
  className,
  size = "default",
  ...props
}: QuestionnaireProps) {
  return (
    <QuestionnaireSizeContext.Provider value={size}>
      <QuestionnairePrimitive.Root
        className={cn(
          "flex w-full min-w-0 flex-col gap-6 data-[size=sm]:gap-4",
          className
        )}
        data-size={size}
        data-slot="questionnaire"
        {...props}
      />
    </QuestionnaireSizeContext.Provider>
  );
}

// =============================================================================
// QuestionnaireProgress
// =============================================================================
type QuestionnaireProgressProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Progress
>;

function QuestionnaireProgress({
  className,
  ...props
}: QuestionnaireProgressProps) {
  return (
    <QuestionnairePrimitive.Progress
      className={cn(
        "min-h-[1lh] w-fit font-medium text-muted-foreground text-xs tabular-nums",
        className
      )}
      data-slot="questionnaire-progress"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireItem
// =============================================================================
type QuestionnaireItemProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Item
>;

function QuestionnaireItem({ className, ...props }: QuestionnaireItemProps) {
  return (
    <QuestionnairePrimitive.Item
      // A <legend> is not a flex item, so `gap` never spaces the title; the
      // title carries its own bottom margin instead.
      className={cn(
        "flex min-w-0 flex-col gap-4 border-0 p-0 outline-none",
        className
      )}
      data-slot="questionnaire-item"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireTitle
// =============================================================================
type QuestionnaireTitleProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Title
>;

function QuestionnaireTitle({ className, ...props }: QuestionnaireTitleProps) {
  return (
    <QuestionnairePrimitive.Title
      className={cn(
        "font-(family-name:--font-heading,inherit) wrap-anywhere mb-1 text-pretty p-0 font-semibold text-base text-foreground leading-snug",
        "[&:not(:has(~[data-slot=questionnaire-description]))]:mb-4",
        className
      )}
      data-slot="questionnaire-title"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireDescription
// =============================================================================
type QuestionnaireDescriptionProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Description
>;

function QuestionnaireDescription({
  className,
  ...props
}: QuestionnaireDescriptionProps) {
  return (
    <QuestionnairePrimitive.Description
      className={cn(
        "wrap-anywhere text-pretty text-muted-foreground text-sm",
        className
      )}
      data-slot="questionnaire-description"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireChoices
// =============================================================================
type QuestionnaireChoicesProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Choices
>;

function QuestionnaireChoices({
  className,
  ...props
}: QuestionnaireChoicesProps) {
  return (
    <QuestionnairePrimitive.Choices
      // One `minmax(0, 1fr)` track, so a long label wraps in its row instead
      // of widening every row to its own width.
      className={cn("grid min-w-0 grid-cols-1 gap-2", className)}
      data-slot="questionnaire-choices"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireChoice
// =============================================================================
type QuestionnaireChoiceProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Choice
>;

function QuestionnaireChoice({
  children,
  className,
  ...props
}: QuestionnaireChoiceProps) {
  const size = useContext(QuestionnaireSizeContext);

  return (
    <QuestionnairePrimitive.Choice
      className={cn(
        // `wrap-anywhere`: an agent writes the labels, and an identifier, an
        // email or a German compound has nowhere else to break.
        // A query container, so a narrow row (200% text on a phone) can drop
        // the shortcut key and give its room to the label.
        "group/questionnaire-choice @container/questionnaire-choice wrap-anywhere relative flex cursor-pointer select-none items-start gap-3 text-start text-sm",
        "rounded-lg border border-input bg-input-bg shadow-xs",
        "transition-[background-color,border-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        size === "sm"
          ? "min-h-(--ks-control-md,2.5rem) px-3 py-2"
          : "min-h-(--ks-control-lg,3rem) px-4 py-3",
        // A press paints the hover fill, the feedback on a phone, in place of
        // the browser's grey flash over the invisible input (the property
        // inherits down to it).
        "touch-manipulation [-webkit-tap-highlight-color:transparent] hover:bg-accent/50 active:bg-accent/50",
        // Checked: the same soft primary fill as a Field choice card.
        "data-checked:border-primary/30 data-checked:bg-primary/5 dark:data-checked:bg-primary/10",
        "data-invalid:border-destructive dark:data-invalid:border-destructive/50",
        // Focus: outline-based, like Checkbox and RadioGroupItem. The native
        // input is invisible and covers the row, so the row draws the outline.
        "has-[[data-slot=questionnaire-choice-input]:focus-visible]:outline-2 has-[[data-slot=questionnaire-choice-input]:focus-visible]:outline-ring/50 has-[[data-slot=questionnaire-choice-input]:focus-visible]:outline-offset-2",
        "data-invalid:has-[[data-slot=questionnaire-choice-input]:focus-visible]:outline-destructive/50",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      data-size={size}
      data-slot="questionnaire-choice"
      {...props}
    >
      <QuestionnairePrimitive.ChoiceInput
        className="absolute inset-0 z-10 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
        data-slot="questionnaire-choice-input"
      />
      <span
        aria-hidden="true"
        className={cn(
          // Same box as RadioGroupItem / Checkbox: 16px, input border, primary
          // fill when checked. Nudged down to sit on the label's first line.
          "pointer-events-none relative mt-0.5 flex size-4 shrink-0 items-center justify-center border border-input bg-input-bg",
          "transition-colors duration-(--duration-fast,125ms)",
          "rounded-sm group-data-[type=radio]/questionnaire-choice:rounded-full",
          "group-data-checked/questionnaire-choice:border-primary group-data-checked/questionnaire-choice:bg-primary group-data-checked/questionnaire-choice:text-primary-foreground",
          "group-data-invalid/questionnaire-choice:border-destructive dark:group-data-invalid/questionnaire-choice:border-destructive/50",
          "group-data-invalid/questionnaire-choice:group-data-checked/questionnaire-choice:bg-destructive group-data-invalid/questionnaire-choice:group-data-checked/questionnaire-choice:text-destructive-foreground"
        )}
        data-slot="questionnaire-choice-indicator"
      >
        {/* Radio dot */}
        <span
          className={cn(
            "size-2 rounded-full bg-current transition-[scale,opacity] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
            "scale-90 opacity-0 group-data-[type=checkbox]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:scale-100 group-data-checked/questionnaire-choice:opacity-100"
          )}
          data-slot="questionnaire-choice-indicator-dot"
        />
        {/* Checkbox check, drawn like Checkbox's */}
        <svg
          className={cn(
            "hidden size-3.5 group-data-[type=checkbox]/questionnaire-choice:block",
            "[&_path]:transition-[stroke-dashoffset] [&_path]:duration-(--duration-base,180ms) [&_path]:ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
            "[&_path]:[stroke-dasharray:1] [&_path]:[stroke-dashoffset:1] group-data-checked/questionnaire-choice:[&_path]:[stroke-dashoffset:0]"
          )}
          data-slot="questionnaire-choice-indicator-check"
          fill="none"
          viewBox="0 0 16 16"
        >
          <path
            d="M3.5 8.5l3 3 6-6.5"
            pathLength={1}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
          />
        </svg>
      </span>
      <QuestionnairePrimitive.ChoiceLabel
        className="flex min-w-0 flex-1 flex-col gap-0.5 leading-snug"
        data-slot="questionnaire-choice-label"
      >
        {children}
      </QuestionnairePrimitive.ChoiceLabel>
      <QuestionnairePrimitive.ChoiceShortcut
        // Below 14rem the key would leave the label no room at all; the
        // shortcut still works, only its hint is hidden.
        className="ms-auto @max-[14rem]/questionnaire-choice:hidden shrink-0 font-mono uppercase"
        data-slot="questionnaire-choice-shortcut"
        render={<Kbd />}
      />
    </QuestionnairePrimitive.Choice>
  );
}

// =============================================================================
// QuestionnaireChoiceDescription
// =============================================================================
function QuestionnaireChoiceDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn("text-muted-foreground", className)}
      data-slot="questionnaire-choice-description"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireInput
// =============================================================================
type QuestionnaireInputProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Input
>;

function QuestionnaireInput({ className, ...props }: QuestionnaireInputProps) {
  const size = useContext(QuestionnaireSizeContext);

  return (
    <QuestionnairePrimitive.Input
      className={className}
      data-slot="questionnaire-input"
      render={<Input size={size} />}
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireError
// =============================================================================
type QuestionnaireErrorProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Error
>;

function QuestionnaireError({ className, ...props }: QuestionnaireErrorProps) {
  return (
    <QuestionnairePrimitive.Error
      className={cn("font-normal text-destructive text-sm", className)}
      data-slot="questionnaire-error"
      {...props}
    />
  );
}

// =============================================================================
// QuestionnaireActions
// =============================================================================
// Back sits at the start; Skip and the primary action sit at the end, with the
// primary last, matching the Modal and Drawer footers. Hidden actions carry
// the `hidden` attribute, so the row reflows on its own.
function QuestionnaireActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-end gap-2",
        className
      )}
      data-slot="questionnaire-actions"
      {...props}
    />
  );
}

// =============================================================================
// Navigation
// =============================================================================
function useNavigationClassName(
  { size, variant }: NavigationButtonProps,
  fallbackVariant: NavigationVariant,
  className: string | undefined,
  extra?: string
) {
  const rootSize = useContext(QuestionnaireSizeContext);
  const resolvedSize = size ?? rootSize;
  const resolvedVariant = variant ?? fallbackVariant;

  return {
    className: cn(
      buttonVariants({ size: resolvedSize, variant: resolvedVariant }),
      extra,
      className
    ),
    size: resolvedSize,
    variant: resolvedVariant,
  };
}

type QuestionnairePreviousProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Previous
> &
  NavigationButtonProps;

function QuestionnairePrevious({
  children,
  className,
  size,
  variant,
  ...props
}: QuestionnairePreviousProps) {
  const resolved = useNavigationClassName(
    { size, variant },
    "outline",
    className,
    "me-auto"
  );

  return (
    <QuestionnairePrimitive.Previous
      className={resolved.className}
      data-size={resolved.size}
      data-slot="questionnaire-previous"
      data-variant={resolved.variant}
      {...props}
    >
      {children ?? "Back"}
    </QuestionnairePrimitive.Previous>
  );
}

type QuestionnaireSkipProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Skip
> &
  NavigationButtonProps;

function QuestionnaireSkip({
  children,
  className,
  size,
  variant,
  ...props
}: QuestionnaireSkipProps) {
  const resolved = useNavigationClassName(
    { size, variant },
    "ghost",
    className
  );

  return (
    <QuestionnairePrimitive.Skip
      className={resolved.className}
      data-size={resolved.size}
      data-slot="questionnaire-skip"
      data-variant={resolved.variant}
      {...props}
    >
      {children ?? "Skip"}
    </QuestionnairePrimitive.Skip>
  );
}

type QuestionnaireNextProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Next
> &
  NavigationButtonProps;

function QuestionnaireNext({
  children,
  className,
  size,
  variant,
  ...props
}: QuestionnaireNextProps) {
  const resolved = useNavigationClassName(
    { size, variant },
    "default",
    className
  );

  return (
    <QuestionnairePrimitive.Next
      className={resolved.className}
      data-size={resolved.size}
      data-slot="questionnaire-next"
      data-variant={resolved.variant}
      {...props}
    >
      {children ?? "Continue"}
    </QuestionnairePrimitive.Next>
  );
}

type QuestionnaireSubmitProps = React.ComponentProps<
  typeof QuestionnairePrimitive.Submit
> &
  NavigationButtonProps;

function QuestionnaireSubmit({
  children,
  className,
  size,
  variant,
  ...props
}: QuestionnaireSubmitProps) {
  const resolved = useNavigationClassName(
    { size, variant },
    "default",
    className
  );

  return (
    <QuestionnairePrimitive.Submit
      className={resolved.className}
      data-size={resolved.size}
      data-slot="questionnaire-submit"
      data-variant={resolved.variant}
      {...props}
    >
      {children ?? "Submit"}
    </QuestionnairePrimitive.Submit>
  );
}

export type {
  QuestionnaireChoiceDefinition,
  QuestionnaireInputType,
  QuestionnaireItemDefinition,
  QuestionnaireItemStatus,
  QuestionnaireShortcutMode,
} from "@shadcn/react/questionnaire";
export type {
  QuestionnaireChoiceProps,
  QuestionnaireChoicesProps,
  QuestionnaireDescriptionProps,
  QuestionnaireErrorProps,
  QuestionnaireInputProps,
  QuestionnaireItemProps,
  QuestionnaireNextProps,
  QuestionnairePreviousProps,
  QuestionnaireProgressProps,
  QuestionnaireProps,
  QuestionnaireSize,
  QuestionnaireSkipProps,
  QuestionnaireSubmitProps,
  QuestionnaireTitleProps,
};
export {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
};
