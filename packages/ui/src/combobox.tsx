"use client";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import {
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  X as XIcon,
} from "lucide-react";
import {
  Children,
  type ComponentPropsWithRef,
  cloneElement,
  createContext,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  use,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "./button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./input-group";
import { cn, mergeClassName, POPUP_ITEM_HEIGHT } from "./utils";

/** The text a node shows, for a `title`: icons and other elements add none. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return "";
}

const titleOf = (node: ReactNode) =>
  textOf(node).replace(/\s+/g, " ").trim() || undefined;

interface LabelSpanProps {
  "aria-hidden"?: boolean | "true" | "false";
  children?: ReactNode;
  className?: string;
  "data-slot"?: string;
  title?: string;
}

/**
 * Wraps bare text children in a span that can ellipsize. A flex row cannot
 * ellipsize its own text — it sits in an anonymous flex item — and a
 * fixed-height row has nowhere to wrap it to. Adjacent strings and numbers
 * (`{count} items`) share one span. A plain `<span>` label beside an icon
 * (no `data-slot`, not `aria-hidden`) can ellipsize too, without growing,
 * and a fragment's children are treated as the row's own. Each label carries
 * its text as a `title`, so a cut one stays readable.
 */
function wrapText(children: ReactNode, className: string): ReactNode {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text) {
      out.push(
        <span
          className={className}
          key={`text-${out.length}`}
          title={titleOf(text)}
        >
          {text}
        </span>
      );
      text = "";
    }
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
      continue;
    }
    flush();
    out.push(wrapElement(child, className));
  }
  flush();
  return out;
}

/** A fragment's children and a plain `<span>` label; anything else as is. */
function wrapElement(child: ReactNode, className: string): ReactNode {
  if (!isValidElement<LabelSpanProps>(child)) {
    return child;
  }
  if (child.type === Fragment) {
    return (
      <Fragment key={child.key}>
        {wrapText(child.props.children, className)}
      </Fragment>
    );
  }
  if (child.type !== "span") {
    return child;
  }
  const { "aria-hidden": hidden, "data-slot": slot, title } = child.props;
  const label = titleOf(child.props.children);
  if (slot || hidden === true || hidden === "true" || !label) {
    return child;
  }
  return cloneElement(child, {
    className: cn("min-w-0 truncate", child.props.className),
    title: title ?? label,
  });
}

// =============================================================================
// Combobox (Root)
// =============================================================================

/**
 * Whether an open change came from the keyboard: typing in the input, the
 * arrow keys (`list-navigation`), Escape, Enter on the input, or the click
 * with no pointer detail that Enter and Space dispatch on the trigger or an
 * option. Base UI applies the same click test to Menu and Popover.
 */
function isKeyboardChange(reason: string, event: Event | undefined): boolean {
  if (
    reason === "input-change" ||
    reason === "list-navigation" ||
    reason === "escape-key" ||
    event?.type === "keydown"
  ) {
    return true;
  }
  return (
    (reason === "trigger-press" || reason === "item-press") &&
    (event as UIEvent | undefined)?.detail === 0
  );
}

/** Whether the popup opened or is closing from the keyboard. */
const ComboboxInstantContext = createContext(false);

/**
 * Base UI marks a Menu or Popover opened or dismissed from the keyboard
 * `data-instant`, and base.css drops its transition. It does not mark a
 * Combobox, so the root tracks it here and ComboboxContent sets the
 * attribute: the list someone is typing into appears and leaves at once.
 */
function Combobox<
  Value,
  Multiple extends boolean | undefined = false,
  Item = Value,
>({
  onOpenChange,
  ...props
}: ComboboxPrimitive.Root.Props<Value, Multiple, Item>) {
  const [instant, setInstant] = useState(false);
  return (
    <ComboboxInstantContext value={instant}>
      <ComboboxPrimitive.Root
        {...props}
        onOpenChange={(open, eventDetails) => {
          setInstant(isKeyboardChange(eventDetails.reason, eventDetails.event));
          onOpenChange?.(open, eventDetails);
        }}
      />
    </ComboboxInstantContext>
  );
}

// =============================================================================
// ComboboxValue
// =============================================================================
export interface ComboboxValueProps extends ComboboxPrimitive.Value.Props {}

function ComboboxValue({ ...props }: ComboboxValueProps) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />;
}

// =============================================================================
// ComboboxTrigger
// =============================================================================
export interface ComboboxTriggerProps extends ComboboxPrimitive.Trigger.Props {}

function ComboboxTrigger({
  className,
  children,
  ...props
}: ComboboxTriggerProps) {
  return (
    <ComboboxPrimitive.Trigger
      className={mergeClassName(
        "[&_svg:not([class*='size-'])]:size-4",
        className
      )}
      data-slot="combobox-trigger"
      {...props}
    >
      {children}
      <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
    </ComboboxPrimitive.Trigger>
  );
}

// =============================================================================
// ComboboxClear
// =============================================================================
export interface ComboboxClearProps extends ComboboxPrimitive.Clear.Props {}

function ComboboxClear({ className, ...props }: ComboboxClearProps) {
  // The fallback name is visually hidden text inside the button, so every
  // name the browser ranks above content (aria-labelledby, aria-label,
  // <label for>, visible text through render) replaces it. Only a title
  // ranks below content, so the text is left out when the final button
  // carries a non-blank one. Base UI merges a render element's props last,
  // and a key present as undefined still wins.
  const renderProps = isValidElement<{ title?: string }>(props.render)
    ? props.render.props
    : undefined;
  const title =
    renderProps && "title" in renderProps ? renderProps.title : props.title;
  return (
    <ComboboxPrimitive.Clear
      className={mergeClassName("", className)}
      data-slot="combobox-clear"
      render={<InputGroupButton size="icon-xs" variant="ghost" />}
      {...props}
    >
      <XIcon className="pointer-events-none" />
      {title?.trim() ? null : <span className="sr-only">Clear selection</span>}
    </ComboboxPrimitive.Clear>
  );
}

// =============================================================================
// ComboboxInput
// =============================================================================
export interface ComboboxInputProps
  extends Omit<ComboboxPrimitive.Input.Props, "className"> {
  /**
   * Children to render inside the input group (e.g., InputGroupAddon)
   */
  children?: ReactNode;
  /**
   * Classes for the `InputGroup` wrapper. A string only: the wrapper is a
   * plain element, so Base UI's function form has no state to call it with.
   */
  className?: string;
  /**
   * Show the clear button when a value is selected
   * @default false
   */
  showClear?: boolean;
  /**
   * Show the dropdown trigger button
   * @default true
   */
  showTrigger?: boolean;
}

function ComboboxInput({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  ...props
}: ComboboxInputProps) {
  return (
    <InputGroup className={cn("w-auto", className)}>
      <ComboboxPrimitive.Input
        render={<InputGroupInput disabled={disabled} />}
        {...props}
      />
      <InputGroupAddon align="inline-end">
        {showTrigger && (
          <InputGroupButton
            // A noun, true whether the list is open or closed (the button
            // carries `aria-expanded`). A Base UI field or combobox label
            // reaches it as `aria-labelledby`, which takes precedence.
            aria-label="Options"
            className="group-has-data-[slot=combobox-clear]/input-group:hidden data-pressed:bg-transparent"
            data-slot="combobox-trigger-button"
            disabled={disabled}
            render={<ComboboxTrigger />}
            size="icon-xs"
            variant="ghost"
          />
        )}
        {showClear && <ComboboxClear disabled={disabled} />}
      </InputGroupAddon>
      {children}
    </InputGroup>
  );
}

// =============================================================================
// ComboboxContent
// =============================================================================
export interface ComboboxContentProps extends ComboboxPrimitive.Popup.Props {
  /**
   * Alignment of the content
   * @default "start"
   */
  align?: "start" | "center" | "end";
  /**
   * Offset along the alignment axis
   * @default 0
   */
  alignOffset?: number;
  /**
   * Custom anchor element (used for chips mode)
   */
  anchor?: RefObject<HTMLElement | null>;
  /**
   * Side of the trigger to position the popup
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  /**
   * Offset from the trigger
   * @default 6
   */
  sideOffset?: number;
  /**
   * Size of the menu items
   * @default "default"
   */
  size?: "default" | "compact";
}

function ComboboxContent({
  className,
  children,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  size = "default",
  ...props
}: ComboboxContentProps) {
  const instant = use(ComboboxInstantContext);
  return (
    <ComboboxPrimitive.Portal>
      <ComboboxPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className="z-(--z-popover,60)"
        side={side}
        sideOffset={sideOffset}
      >
        <ComboboxPrimitive.Popup
          className={mergeClassName(
            cn(
              "bg-popover text-popover-foreground ring-popup-ring",
              // A min-width beats a max-width, so each minimum is capped at
              // the available width itself: a field as wide as a phone
              // screen would otherwise push its list past the screen edge.
              "group/combobox-content relative max-h-(--available-height) w-(--anchor-width) min-w-[min(calc(var(--anchor-width)+--spacing(7)),var(--available-width))] max-w-(--available-width)",
              "origin-(--transform-origin) overflow-hidden rounded-lg shadow-lg ring-1",
              "data-[chips=true]:min-w-[min(var(--anchor-width),var(--available-width))]",
              "*:data-[slot=input-group]:!border-0 *:data-[slot=input-group]:!shadow-none *:data-[slot=input-group]:!ring-0 *:data-[slot=input-group]:rounded-none *:data-[slot=input-group]:bg-transparent"
            ),
            className
          )}
          data-chips={!!anchor}
          data-instant={instant ? "" : undefined}
          data-size={size}
          data-slot="combobox-content"
          {...props}
        >
          {children}
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

// =============================================================================
// ComboboxList
// =============================================================================
export interface ComboboxListProps extends ComboboxPrimitive.List.Props {}

function ComboboxList({ className, ...props }: ComboboxListProps) {
  return (
    <ComboboxPrimitive.List
      className={mergeClassName(
        "no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0",
        className
      )}
      data-slot="combobox-list"
      {...props}
    />
  );
}

// =============================================================================
// ComboboxItem
// =============================================================================
export interface ComboboxItemProps extends ComboboxPrimitive.Item.Props {
  children: ReactNode;
}

function ComboboxItem({ className, children, ...props }: ComboboxItemProps) {
  return (
    <ComboboxPrimitive.Item
      className={mergeClassName(
        cn(
          "data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:*:text-accent-foreground",
          `relative flex ${POPUP_ITEM_HEIGHT} w-full min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md pr-8 pl-1.5 text-sm outline-hidden`,
          "data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      data-slot="combobox-item"
      {...props}
    >
      {wrapText(children, "min-w-0 flex-1 truncate")}
      <ComboboxPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
        }
      >
        <CheckIcon className="pointer-events-none" />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
}

// =============================================================================
// ComboboxGroup
// =============================================================================
export interface ComboboxGroupProps extends ComboboxPrimitive.Group.Props {}

function ComboboxGroup({ className, ...props }: ComboboxGroupProps) {
  return (
    <ComboboxPrimitive.Group
      className={mergeClassName("", className)}
      data-slot="combobox-group"
      {...props}
    />
  );
}

// =============================================================================
// ComboboxLabel
// =============================================================================
export interface ComboboxLabelProps
  extends ComboboxPrimitive.GroupLabel.Props {}

function ComboboxLabel({ className, ...props }: ComboboxLabelProps) {
  return (
    <ComboboxPrimitive.GroupLabel
      className={mergeClassName(
        "px-1.5 py-1 text-muted-foreground text-xs",
        className
      )}
      data-slot="combobox-label"
      {...props}
    />
  );
}

// =============================================================================
// ComboboxCollection
// =============================================================================
export interface ComboboxCollectionProps
  extends ComboboxPrimitive.Collection.Props {}

function ComboboxCollection({ ...props }: ComboboxCollectionProps) {
  return (
    <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
  );
}

// =============================================================================
// ComboboxEmpty
// =============================================================================
export interface ComboboxEmptyProps extends ComboboxPrimitive.Empty.Props {}

function ComboboxEmpty({ className, ...props }: ComboboxEmptyProps) {
  return (
    <ComboboxPrimitive.Empty
      className={mergeClassName(
        "hidden w-full justify-center py-2 text-center text-muted-foreground text-sm group-data-empty/combobox-content:flex",
        className
      )}
      data-slot="combobox-empty"
      {...props}
    />
  );
}

// =============================================================================
// ComboboxSeparator
// =============================================================================
export interface ComboboxSeparatorProps
  extends ComboboxPrimitive.Separator.Props {}

function ComboboxSeparator({ className, ...props }: ComboboxSeparatorProps) {
  return (
    <ComboboxPrimitive.Separator
      className={mergeClassName("-mx-1 my-1 h-px bg-border-muted", className)}
      data-slot="combobox-separator"
      {...props}
    />
  );
}

// =============================================================================
// ComboboxChips
// =============================================================================
export interface ComboboxChipsProps
  extends ComponentPropsWithRef<typeof ComboboxPrimitive.Chips>,
    ComboboxPrimitive.Chips.Props {}

const ComboboxChips = ({
  className,
  ref,
  ...props
}: ComboboxChipsProps & RefAttributes<HTMLDivElement>) => (
  <ComboboxPrimitive.Chips
    className={mergeClassName(
      cn(
        "flex min-h-(--ks-control-md,2.5rem) flex-wrap items-center gap-1 rounded-(--ks-control-radius,calc(var(--radius)*0.8)) border border-input bg-input-bg bg-clip-padding px-2.5 py-1 pointer-fine:text-sm text-base shadow-xs transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "focus-within:border-ring focus-within:ring-1 focus-within:ring-ring/50",
        "has-aria-invalid:border-destructive has-aria-invalid:ring-1 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:border-destructive/50 dark:has-aria-invalid:ring-destructive/40",
        "has-data-[slot=combobox-chip]:px-1"
      ),
      className
    )}
    data-slot="combobox-chips"
    ref={ref}
    {...props}
  />
);
ComboboxChips.displayName = "ComboboxChips";

// =============================================================================
// ComboboxChip
// =============================================================================
export interface ComboboxChipProps extends ComboboxPrimitive.Chip.Props {
  /**
   * Classes for the remove button, merged over its own, such as a fill that
   * shows before hover.
   */
  removeClassName?: string;
  /**
   * The remove button's accessible name, as a plain `aria-label`. A blank
   * value keeps the default.
   * @default "Remove" followed by the chip's accessible text, or "Remove"
   * when the chip contributes none
   */
  removeLabel?: string;
  /**
   * Show the remove button on the chip
   * @default true
   */
  showRemove?: boolean;
}

function ComboboxChip({
  className,
  children,
  removeClassName,
  removeLabel,
  showRemove = true,
  ...props
}: ComboboxChipProps) {
  const ownId = useId();
  // Each prop is resolved the way Base UI merges it: a render element's
  // props win, even a key present as undefined.
  const renderProps = isValidElement<{
    id?: string;
    "aria-labelledby"?: string;
  }>(props.render)
    ? props.render.props
    : undefined;
  const chipId =
    (renderProps && "id" in renderProps ? renderProps.id : props.id) ||
    `${ownId}chip`;
  // A consumer's own label for the chip is referenced directly: through the
  // chip root, engines disagree on whether to follow it.
  const chipLabelledBy =
    renderProps && "aria-labelledby" in renderProps
      ? renderProps["aria-labelledby"]
      : props["aria-labelledby"];
  // The root must carry the id the button references, whatever a render
  // element says.
  const render =
    showRemove && isValidElement(props.render)
      ? cloneElement(props.render as ReactElement<{ id?: string }>, {
          id: chipId,
        })
      : props.render;
  const label = removeLabel?.trim() ? removeLabel : undefined;
  const wordId = `${ownId}remove`;
  return (
    <ComboboxPrimitive.Chip
      className={mergeClassName(
        // Tag's shape: a pill on the xs rung (24px by default), text 10px in,
        // a round 16px remove button 4px from the end and an avatar 4px from
        // the start. Logical padding, so RTL mirrors it.
        cn(
          "flex h-(--ks-control-xs,1.5rem) w-fit min-w-0 max-w-full items-center justify-center gap-1 whitespace-nowrap rounded-full bg-muted px-2.5 font-medium text-foreground text-xs",
          "has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50",
          "has-[[data-slot=avatar]]:ps-1 has-data-[slot=combobox-chip-remove]:pe-1"
        ),
        className
      )}
      data-slot="combobox-chip"
      {...props}
      id={showRemove ? chipId : props.id}
      render={render}
    >
      {wrapText(children, "min-w-0 truncate")}
      {showRemove && (
        <ComboboxPrimitive.ChipRemove
          // By default "Remove" and then the chip, so the browser computes
          // the name from what the chip shows; a removeLabel replaces both.
          aria-label={label}
          aria-labelledby={
            label ? undefined : `${wordId} ${chipLabelledBy?.trim() || chipId}`
          }
          // Round, and filled only on hover, like TagRemove's quiet X. The
          // pseudo-element widens the hit area to 24px, so the button stops
          // clipping its overflow. The `active:` twins are the press on a
          // phone, and replace the ghost Button's accent press fill.
          className={cn(
            "size-4 shrink-0 overflow-visible rounded-full p-0 text-current/60 before:absolute before:-inset-1 before:content-[''] hover:bg-foreground/10 hover:text-current active:bg-foreground/10 active:text-current dark:active:bg-foreground/10 dark:hover:bg-foreground/10",
            removeClassName
          )}
          data-slot="combobox-chip-remove"
          render={<Button size="icon" variant="ghost" />}
        >
          {/* The word has no text node, so the chip's textContent stays
              unchanged; aria-label is not allowed on a plain span. */}
          {label ? null : (
            <span aria-label="Remove" hidden id={wordId} role="img" />
          )}
          <XIcon className="pointer-events-none size-2.5" />
        </ComboboxPrimitive.ChipRemove>
      )}
    </ComboboxPrimitive.Chip>
  );
}

// =============================================================================
// ComboboxChipsInput
// =============================================================================
export interface ComboboxChipsInputProps
  extends ComboboxPrimitive.Input.Props {}

function ComboboxChipsInput({ className, ...props }: ComboboxChipsInputProps) {
  return (
    <ComboboxPrimitive.Input
      className={mergeClassName("min-w-16 flex-1 outline-none", className)}
      data-slot="combobox-chips-input"
      {...props}
    />
  );
}

// =============================================================================
// useComboboxAnchor Hook
// =============================================================================
function useComboboxAnchor() {
  return useRef<HTMLDivElement | null>(null);
}

export type { ComboboxRootProps as ComboboxProps } from "@base-ui/react/combobox";
// =============================================================================
// Exports
// =============================================================================
export {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
};
