"use client";

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { ChevronDown } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ComponentRef,
  createContext,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useState,
} from "react";

import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AccordionRootBaseProps = Omit<
  ComponentPropsWithoutRef<typeof AccordionPrimitive.Root>,
  | "className"
  | "render"
  | "variant"
  | "defaultValue"
  | "value"
  | "onValueChange"
  | "hiddenUntilFound"
  | "multiple"
  | "disabled"
  | "orientation"
  | "keepMounted"
>;
type AccordionItemBaseProps = Omit<
  ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>,
  "className" | "render" | "variant" | "onOpenChange" | "disabled"
>;
type AccordionHeaderBaseProps = Omit<
  ComponentPropsWithoutRef<typeof AccordionPrimitive.Header>,
  "className" | "render"
>;
type AccordionTriggerBaseProps = Omit<
  ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>,
  "className" | "render" | "chevronIcon" | "variant"
>;
type AccordionPanelBaseProps = Omit<
  ComponentPropsWithoutRef<typeof AccordionPrimitive.Panel>,
  "className" | "render" | "variant" | "hiddenUntilFound" | "keepMounted"
>;

export type AccordionVariant = "box" | "underline" | "ghost" | "table";
// biome-ignore-start lint/suspicious/noExplicitAny: render/className accept Base UI's state generic, which varies per part
type RenderProp = ReactElement | ((props: any, state: any) => ReactElement);
type ClassNameProp = string | ((state: any) => string);
// biome-ignore-end lint/suspicious/noExplicitAny: render/className accept Base UI's state generic, which varies per part

export type AccordionProps = AccordionRootBaseProps & {
  /** The visual style variant of the accordion @default "underline" */
  variant?: AccordionVariant;
  /** The default value of the accordion */
  defaultValue?: string[];
  /** The controlled value of the accordion */
  value?: string[];
  /** Callback when value changes */
  onValueChange?: (
    value: string[],
    eventDetails: AccordionPrimitive.Root.ChangeEventDetails
  ) => void;
  /** Whether the accordion items should be hidden until found @default false */
  hiddenUntilFound?: boolean;
  /** Whether multiple items can be opened at once @default true */
  multiple?: boolean;
  /** Whether the accordion is disabled @default false */
  disabled?: boolean;
  /** The orientation of the accordion @default 'vertical' */
  orientation?: "horizontal" | "vertical";
  /** Whether to keep the content mounted when closed @default false */
  keepMounted?: boolean;
  /** Optional class name or function that returns a class name */
  className?: ClassNameProp;
  /** Optional render function */
  render?: RenderProp;
};

export type AccordionItemProps = AccordionItemBaseProps & {
  /** The visual style variant of the accordion item. Inherited from parent Accordion if not specified */
  variant?: AccordionVariant;
  /** Callback when item open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Whether the item is disabled @default false */
  disabled?: boolean;
  className?: ClassNameProp;
  render?: RenderProp;
};

export type AccordionHeaderProps = AccordionHeaderBaseProps & {
  className?: ClassNameProp;
  render?: RenderProp;
};

export type AccordionTriggerProps = AccordionTriggerBaseProps & {
  /** Icon to replace the default chevron icon on the right side. */
  chevronIcon?: ReactNode;
  /** The visual style variant of the trigger. Inherited from parent AccordionItem if not specified */
  variant?: AccordionVariant;
  className?: ClassNameProp;
  render?: RenderProp;
};

export type AccordionPanelProps = AccordionPanelBaseProps & {
  /** The visual style variant of the panel. Inherited from parent AccordionItem if not specified */
  variant?: AccordionVariant;
  /** Whether the panel should be hidden until found @default false */
  hiddenUntilFound?: boolean;
  /** Whether to keep the panel mounted when closed @default false */
  keepMounted?: boolean;
  className?: ClassNameProp;
  render?: RenderProp;
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AccordionVariantContext =
  createContext<AccordionProps["variant"]>("underline");
const AccordionLeadingIconContext = createContext<boolean>(false);
/** Whether the panels last opened or closed from the keyboard. */
const AccordionInstantContext = createContext(false);

/**
 * Whether a trigger press came from the keyboard: Enter and Space dispatch a
 * click with no pointer detail, as Base UI tests for Menu and Popover.
 */
function isKeyboardToggle(
  eventDetails: AccordionPrimitive.Root.ChangeEventDetails
): boolean {
  return (
    eventDetails.reason === "trigger-press" &&
    (eventDetails.event as UIEvent | undefined)?.detail === 0
  );
}

// ---------------------------------------------------------------------------
// Accordion (root)
// ---------------------------------------------------------------------------

/**
 * A panel opened or closed from the keyboard shows or hides at once
 * (`data-instant` on the panel, which base.css reads), like a Menu or a
 * Popover: a keyboard user stepping through sections is not kept waiting.
 */
const Accordion = ({
  className: classNameProp,
  variant = "underline",
  defaultValue,
  value,
  onValueChange,
  hiddenUntilFound,
  multiple,
  disabled,
  orientation,
  ref,
  ...props
}: AccordionProps &
  RefAttributes<ComponentRef<typeof AccordionPrimitive.Root>>) => {
  const baseClasses = cn("flex w-full flex-col justify-center");
  const [instant, setInstant] = useState(false);

  return (
    <AccordionVariantContext.Provider value={variant}>
      <AccordionLeadingIconContext.Provider value={false}>
        <AccordionInstantContext.Provider value={instant}>
          <AccordionPrimitive.Root
            className={mergeClassName(baseClasses, classNameProp)}
            data-slot="accordion"
            defaultValue={defaultValue}
            disabled={disabled}
            hiddenUntilFound={hiddenUntilFound}
            multiple={multiple}
            onValueChange={(next, eventDetails) => {
              setInstant(isKeyboardToggle(eventDetails));
              onValueChange?.(next as string[], eventDetails);
            }}
            orientation={orientation}
            ref={ref}
            value={value}
            {...props}
          />
        </AccordionInstantContext.Provider>
      </AccordionLeadingIconContext.Provider>
    </AccordionVariantContext.Provider>
  );
};

Accordion.displayName = "Accordion";

// ---------------------------------------------------------------------------
// AccordionItem
// ---------------------------------------------------------------------------

const AccordionItem = ({
  className: classNameProp,
  variant: variantProp,
  ref,
  ...props
}: AccordionItemProps &
  RefAttributes<ComponentRef<typeof AccordionPrimitive.Item>>) => {
  const contextVariant = useContext(AccordionVariantContext);
  const variant = variantProp ?? contextVariant;

  const baseClasses = cn(
    "group",
    variant === "box" && ["mb-2 rounded-lg border border-border"],
    variant === "table" && [
      "border border-border",
      "[&:not(:first-child)]:-mt-[1px]",
      "first:rounded-t-lg last:rounded-b-lg",
    ],
    variant === "underline" && ["border-border border-b", "last:border-b-0"],
    variant === "ghost" && "border-none"
  );

  return (
    <AccordionPrimitive.Item
      className={mergeClassName(baseClasses, classNameProp)}
      data-slot="accordion-item"
      ref={ref}
      {...props}
    />
  );
};

AccordionItem.displayName = "AccordionItem";

// ---------------------------------------------------------------------------
// AccordionHeader
// ---------------------------------------------------------------------------

const AccordionHeader = ({
  className,
  ref,
  ...props
}: AccordionHeaderProps &
  RefAttributes<ComponentRef<typeof AccordionPrimitive.Header>>) => (
  <AccordionPrimitive.Header
    className={mergeClassName("", className)}
    data-slot="accordion-header"
    ref={ref}
    {...props}
  />
);

AccordionHeader.displayName = "AccordionHeader";

// ---------------------------------------------------------------------------
// AccordionTrigger
// ---------------------------------------------------------------------------

const AccordionTrigger = ({
  className: classNameProp,
  children,
  variant: variantProp,
  chevronIcon,
  ref,
  ...props
}: AccordionTriggerProps &
  RefAttributes<ComponentRef<typeof AccordionPrimitive.Trigger>>) => {
  const contextVariant = useContext(AccordionVariantContext);
  const variant = variantProp ?? contextVariant;

  // `items-start`: the icon sits on the question's first line however many
  // lines it wraps to. `wrap-anywhere` breaks an unbreakable question (a
  // URL) instead of pushing the icon out of the item. Touch: no double-tap
  // zoom wait. The question stays selectable (it is content, often copied)
  // and, with no pressed tone, keeps the browser's tap highlight.
  const baseClasses = cn(
    "group wrap-anywhere flex w-full cursor-pointer touch-manipulation items-start justify-between gap-4 py-2.5 text-start font-semibold text-sm",
    "focus:ring-0 focus:ring-offset-0",
    "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
    variant === "box" && ["px-3", "rounded-lg"],
    variant === "table" && "px-3"
  );

  return (
    <AccordionPrimitive.Trigger
      className={mergeClassName(baseClasses, classNameProp)}
      data-slot="accordion-trigger"
      ref={ref}
      {...props}
    >
      {children}
      {chevronIcon ? (
        <span
          aria-hidden="true"
          className="flex h-[1lh] shrink-0 items-center justify-center transition-transform duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-data-[panel-open]:rotate-180"
        >
          {chevronIcon}
        </span>
      ) : (
        <ChevronDown
          aria-hidden="true"
          // Centred on the first line: half a line less half its own 0.75rem.
          className="mt-[calc(0.5lh-0.375rem)] size-3 shrink-0 opacity-75 transition-transform duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-data-[panel-open]:rotate-180"
        />
      )}
    </AccordionPrimitive.Trigger>
  );
};

AccordionTrigger.displayName = "AccordionTrigger";

// ---------------------------------------------------------------------------
// AccordionPanel
// ---------------------------------------------------------------------------

const AccordionPanel = ({
  className: classNameProp,
  children,
  variant: variantProp,
  ref,
  ...props
}: AccordionPanelProps &
  RefAttributes<ComponentRef<typeof AccordionPrimitive.Panel>>) => {
  const contextVariant = useContext(AccordionVariantContext);
  const variant = variantProp ?? contextVariant;
  const instant = useContext(AccordionInstantContext);

  const baseClasses = cn(
    "overflow-hidden text-muted-foreground text-sm",
    // CSS transition on height — smoothly cancellable mid-animation.
    // base.css drops it under reduced motion and on a keyboard toggle.
    "h-[var(--accordion-panel-height)] transition-[height] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
    // Enter: start from 0 height
    "data-[starting-style]:h-0",
    // Exit: collapse to 0 height
    "data-[ending-style]:h-0"
  );

  const innerClasses = cn(
    "pb-3",
    (variant === "box" || variant === "table") && "px-3"
  );

  return (
    <AccordionPrimitive.Panel
      className={mergeClassName(baseClasses, classNameProp)}
      data-instant={instant ? "" : undefined}
      data-slot="accordion-panel"
      keepMounted
      ref={ref}
      {...props}
    >
      <div className={innerClasses}>{children}</div>
    </AccordionPrimitive.Panel>
  );
};

AccordionPanel.displayName = "AccordionPanel";

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionLeadingIconContext,
  AccordionPanel,
  AccordionTrigger,
  AccordionVariantContext,
};
