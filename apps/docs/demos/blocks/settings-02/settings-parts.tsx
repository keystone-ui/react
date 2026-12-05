"use client";

import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@keystoneui/react/field";
import { cn } from "@keystoneui/react/utils";
import type * as React from "react";

/**
 * A titled group of settings rows on a card. `tone="destructive"` tints the
 * edge for a danger zone; `footer` holds the section's own actions, primary
 * last.
 */
export function SettingsSection({
  children,
  className,
  description,
  footer,
  settingId,
  title,
  tone,
  ...props
}: Omit<React.ComponentProps<typeof Card>, "title" | "id"> & {
  description?: React.ReactNode;
  footer?: React.ReactNode;
  /** Set when the whole section is one entry in the settings index. */
  settingId?: string;
  title: React.ReactNode;
  tone?: "destructive";
}) {
  return (
    <Card
      className={cn(
        "scroll-mt-6 outline-2 outline-transparent outline-offset-4",
        "transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out)",
        "data-highlighted:outline-ring/60",
        tone === "destructive" && "ring-destructive/30",
        className
      )}
      id={settingId ? settingsRowId(settingId) : undefined}
      {...props}
    >
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      {children ? (
        <CardContent>
          <FieldGroup className="gap-0 divide-y divide-border-muted">
            {children}
          </FieldGroup>
        </CardContent>
      ) : null}
      {footer ? (
        <CardFooter
          className={cn(
            "justify-end gap-2 border-t",
            // A danger zone reads as one: the footer that holds the
            // destructive action takes the card's red edge and a red wash.
            tone === "destructive" &&
              "border-destructive/30 bg-destructive/5 dark:bg-destructive/10"
          )}
        >
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  );
}

/**
 * One setting: what it is on the left, its control on the right (stacked
 * below on narrow cards, or always when `stacked`). The `id` is the setting's
 * entry in `settings-index.ts`, which is what search results and deep links
 * point at; the shell outlines the row for a moment when you arrive.
 *
 * Pass `htmlFor` when the control is one labelable element. For a group (a
 * radio group, a set of toggles), leave it out and label the group with
 * `aria-labelledby={settingsLabelId(id)}`.
 */
export function SettingsRow({
  children,
  description,
  error,
  htmlFor,
  id,
  label,
  stacked = false,
}: {
  children: React.ReactNode;
  description?: React.ReactNode;
  error?: string;
  htmlFor?: string;
  id: string;
  label: React.ReactNode;
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        "scroll-mt-6 py-4 first:pt-0 last:pb-0",
        // Rounded only while highlighted: a radius at rest bends the divider
        // under the row at both ends.
        "outline-2 outline-transparent outline-offset-4 data-highlighted:rounded-sm",
        "transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out)",
        "data-highlighted:outline-ring/60"
      )}
      data-slot="settings-row"
      id={settingsRowId(id)}
    >
      <Field
        data-invalid={error ? true : undefined}
        orientation={stacked ? "vertical" : "responsive"}
      >
        <FieldContent>
          {htmlFor ? (
            <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
          ) : (
            <FieldTitle id={settingsLabelId(id)}>{label}</FieldTitle>
          )}
          {description ? (
            <FieldDescription>{description}</FieldDescription>
          ) : null}
        </FieldContent>
        <div
          className={cn(
            "flex min-w-0 flex-col gap-2",
            // The responsive Field sets its children to w-auto from @md up, so
            // the control column claims its width with the important flag.
            !stacked && "@md/field-group:w-72! @md/field-group:shrink-0"
          )}
        >
          {children}
          {error ? <FieldError>{error}</FieldError> : null}
        </div>
      </Field>
    </div>
  );
}

/**
 * A setting's element id. Deliberately not the hash itself: a hash that
 * matched an element id would make the browser run its own fragment scroll,
 * which moves every scrolling ancestor (the page around an iframe, an app
 * shell). The shell scrolls its pane instead.
 */
export function settingsRowId(settingId: string): string {
  return `setting-${settingId}`;
}

const COUNT = new Intl.NumberFormat("en-GB");

/** A count grouped the way the rest of the settings print numbers: 12,345. */
export function formatCount(value: number): string {
  return COUNT.format(value);
}

export function settingsLabelId(settingId: string): string {
  return `${settingId}-label`;
}

/**
 * The bar that appears while a form has changes nobody saved. It sticks to
 * the bottom of the scrolling pane; on paper it sits where the form ends.
 * Quiet by design: the page's own surface, a soft edge and a muted line, so
 * the primary Save is the one thing in it that asks for attention. It rises
 * into place as it mounts (`starting:`), on the duration tokens, so reduced
 * motion stops the movement with everything else. On a phone it rides
 * above the home indicator when the page sets `viewport-fit=cover`.
 */
export function UnsavedChangesBar({
  form,
  onDiscard,
}: {
  form: string;
  onDiscard: () => void;
}) {
  return (
    <section
      aria-label="Unsaved changes"
      className="sticky bottom-0 z-(--z-sticky) pb-[max(--spacing(4),env(safe-area-inset-bottom))] print:static"
      data-slot="unsaved-changes-bar"
    >
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background py-2 ps-4 pe-2 shadow-black/5 shadow-lg",
          "transition-[translate,opacity] duration-(--duration-base) ease-(--ease-ks-out)",
          "starting:translate-y-2 starting:opacity-0"
        )}
      >
        <p className="text-muted-foreground text-sm">
          You have unsaved changes
        </p>
        <div className="flex gap-1.5">
          <Button
            className="text-muted-foreground"
            onClick={onDiscard}
            size="sm"
            variant="ghost"
          >
            Discard
          </Button>
          <Button form={form} size="sm" type="submit">
            Save changes
          </Button>
        </div>
      </div>
    </section>
  );
}

/**
 * Everything that cannot be undone, in one red-edged card: a row per
 * action, its consequence on the left and the control on the right. The
 * last row, the one that deletes, carries a faint red wash.
 */
export function DangerZone({
  children,
  title = "Danger zone",
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="font-medium">{title}</h2>
      <div className="flex flex-col divide-y divide-destructive/20 overflow-hidden rounded-xl bg-card ring-1 ring-destructive/30">
        {children}
      </div>
    </section>
  );
}

export function DangerRow({
  children,
  description,
  id,
  title,
  wash = false,
}: {
  children: React.ReactNode;
  description: React.ReactNode;
  id: string;
  title: React.ReactNode;
  /** A faint red fill, for the row that deletes. */
  wash?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex scroll-mt-6 flex-col gap-3 p-(--card-spacing,1.5rem) sm:flex-row sm:items-center sm:justify-between",
        "outline-2 outline-transparent -outline-offset-2 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60",
        wash && "bg-destructive/5 dark:bg-destructive/10"
      )}
      data-slot="danger-row"
      id={settingsRowId(id)}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

/** A page's heading, with the line that says what lives on it. */
export function SettingsPageHeader({
  actions,
  description,
  title,
}: {
  /** Sits beside the title from `sm` up, such as a page's own search. */
  actions?: React.ReactNode;
  description: string;
  title: string;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-semibold text-2xl tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </header>
  );
}
