"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import {
  Check as CheckIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Circle as CircleIcon,
} from "lucide-react";
import type * as React from "react";
import { Children, cloneElement, Fragment, isValidElement } from "react";
import { Checkbox } from "./checkbox";
import { cn, mergeClassName, POPUP_ITEM_HEIGHT } from "./utils";

/** The text a node shows, for a `title`: icons and other elements add none. */
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join("");
  }
  if (isValidElement<{ children?: React.ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return "";
}

const titleOf = (node: React.ReactNode) =>
  textOf(node).replace(/\s+/g, " ").trim() || undefined;

interface LabelSpanProps {
  "aria-hidden"?: boolean | "true" | "false";
  children?: React.ReactNode;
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
function wrapText(
  children: React.ReactNode,
  className: string
): React.ReactNode {
  const out: React.ReactNode[] = [];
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
function wrapElement(
  child: React.ReactNode,
  className: string
): React.ReactNode {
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
// DropdownMenu (Root)
// =============================================================================
function DropdownMenu({ ...props }: MenuPrimitive.Root.Props) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

// =============================================================================
// DropdownMenuPortal
// =============================================================================
export interface DropdownMenuPortalProps extends MenuPrimitive.Portal.Props {}

function DropdownMenuPortal({ ...props }: DropdownMenuPortalProps) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}

// =============================================================================
// DropdownMenuTrigger
// =============================================================================
export interface DropdownMenuTriggerProps extends MenuPrimitive.Trigger.Props {}

function DropdownMenuTrigger({
  className,
  ...props
}: DropdownMenuTriggerProps) {
  return (
    <MenuPrimitive.Trigger
      className={mergeClassName("", className)}
      data-slot="dropdown-menu-trigger"
      {...props}
    />
  );
}

// =============================================================================
// DropdownMenuContent
// =============================================================================
export interface DropdownMenuContentProps extends MenuPrimitive.Popup.Props {
  /**
   * Alignment of the content relative to the trigger
   * @default "start"
   */
  align?: "start" | "center" | "end";
  /**
   * Offset along the alignment axis
   * @default 0
   */
  alignOffset?: number;
  /**
   * Side of the trigger to position the popup
   * @default "bottom"
   */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  /**
   * Offset from the trigger
   * @default 4
   */
  sideOffset?: number;
  /**
   * Size of the menu items
   * @default "default"
   */
  size?: "default" | "compact";
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  size = "default",
  className,
  ...props
}: DropdownMenuContentProps) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        className="z-(--z-dropdown,60) outline-none"
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          className={mergeClassName(
            cn(
              "bg-popover text-popover-foreground ring-popup-ring",
              // `overscroll-y-contain`: a flick past the last item stops in
              // the menu instead of scrolling the page behind it.
              "max-h-(--available-height) min-w-32 max-w-(--available-width) origin-(--transform-origin) overflow-y-auto overflow-x-hidden overscroll-y-contain rounded-lg p-1 shadow-lg outline-none ring-1 data-closed:overflow-hidden"
            ),
            className
          )}
          data-size={size}
          data-slot="dropdown-menu-content"
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

// =============================================================================
// DropdownMenuGroup
// =============================================================================
export interface DropdownMenuGroupProps extends MenuPrimitive.Group.Props {}

function DropdownMenuGroup({ ...props }: DropdownMenuGroupProps) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

// =============================================================================
// DropdownMenuLabel
// =============================================================================
export interface DropdownMenuLabelProps extends MenuPrimitive.GroupLabel.Props {
  /**
   * Whether to add left padding for inset alignment
   * @default false
   */
  inset?: boolean;
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: DropdownMenuLabelProps) {
  return (
    <MenuPrimitive.GroupLabel
      className={mergeClassName(
        // wrap-anywhere: "Signed in as" an email has no place to wrap.
        "wrap-anywhere px-1.5 py-1 text-muted-foreground text-xs data-[inset]:pl-8",
        className
      )}
      data-inset={inset}
      data-slot="dropdown-menu-label"
      {...props}
    />
  );
}

// =============================================================================
// DropdownMenuItem
// =============================================================================
export interface DropdownMenuItemProps extends MenuPrimitive.Item.Props {
  /**
   * Whether to add left padding for inset alignment
   * @default false
   */
  inset?: boolean;
  /**
   * Visual variant of the item
   * @default "default"
   */
  variant?: "default" | "destructive";
}

function DropdownMenuItem({
  className,
  children,
  inset,
  variant = "default",
  ...props
}: DropdownMenuItemProps) {
  return (
    <MenuPrimitive.Item
      className={mergeClassName(
        cn(
          "focus:bg-accent focus:text-accent-foreground",
          "data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive",
          "not-data-[variant=destructive]:focus:*:text-accent-foreground",
          `group/dropdown-menu-item relative flex ${POPUP_ITEM_HEIGHT} min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md px-1.5 text-sm outline-hidden`,
          "data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-[inset]:pl-8 data-disabled:opacity-50",
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      data-inset={inset}
      data-slot="dropdown-menu-item"
      data-variant={variant}
      {...props}
    >
      {wrapText(children, "min-w-0 flex-1 truncate")}
    </MenuPrimitive.Item>
  );
}

// =============================================================================
// DropdownMenuSub
// =============================================================================
export interface DropdownMenuSubProps extends MenuPrimitive.SubmenuRoot.Props {}

function DropdownMenuSub({ ...props }: DropdownMenuSubProps) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />;
}

// =============================================================================
// DropdownMenuSubTrigger
// =============================================================================
export interface DropdownMenuSubTriggerProps
  extends MenuPrimitive.SubmenuTrigger.Props {
  /**
   * Whether to add left padding for inset alignment
   * @default false
   */
  inset?: boolean;
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: DropdownMenuSubTriggerProps) {
  // The chevron points where DropdownMenuSubContent opens by default, so it
  // reads the same signal: the provider's direction. A `rtl:` variant would
  // follow the nearest `dir` attribute instead, which a portaled menu does not
  // inherit from a wrapper. Its place (`ms-auto`) stays with the row's own
  // layout direction, like the label beside it.
  const ChevronIcon =
    useDirection() === "rtl" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <MenuPrimitive.SubmenuTrigger
      className={mergeClassName(
        cn(
          "focus:bg-accent focus:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground",
          "not-data-[variant=destructive]:focus:*:text-accent-foreground",
          "data-popup-open:bg-accent data-popup-open:text-accent-foreground",
          `flex ${POPUP_ITEM_HEIGHT} min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md px-1.5 text-sm outline-hidden data-[inset]:pl-8`,
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      data-inset={inset}
      data-slot="dropdown-menu-sub-trigger"
      {...props}
    >
      {wrapText(children, "min-w-0 flex-1 truncate")}
      <ChevronIcon className="ms-auto size-4" />
    </MenuPrimitive.SubmenuTrigger>
  );
}

// =============================================================================
// DropdownMenuSubContent
// =============================================================================
export interface DropdownMenuSubContentProps
  extends Omit<
    DropdownMenuContentProps,
    "align" | "alignOffset" | "side" | "sideOffset"
  > {
  /**
   * Alignment of the subcontent
   * @default "start"
   */
  align?: "start" | "center" | "end";
  /**
   * Offset along the alignment axis
   * @default -3
   */
  alignOffset?: number;
  /**
   * Preferred side of the trigger to position the popup. When `side` is
   * omitted, the submenu prefers `"left"` inside a right-to-left Base UI
   * `DirectionProvider` and `"right"` otherwise. An explicit side sets the
   * preference. Base UI can flip either to the other side when there is no
   * room. Set `side="right"` to keep the former placement.
   * @default "right" ("left" inside a right-to-left `DirectionProvider`)
   */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  /**
   * Offset from the trigger
   * @default 0
   */
  sideOffset?: number;
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side,
  sideOffset = 0,
  size = "default",
  className,
  ...props
}: DropdownMenuSubContentProps) {
  // The physical side, not "inline-end": Base UI would then report
  // `data-side="inline-end"`, which no slide rule in base.css (or a
  // consumer's `data-[side=right]` style) matches.
  const direction = useDirection();
  const resolvedSide = side ?? (direction === "rtl" ? "left" : "right");
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        className="z-(--z-dropdown,60) outline-none"
        side={resolvedSide}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          className={mergeClassName(
            cn(
              "bg-popover text-popover-foreground ring-popup-ring",
              "w-auto min-w-24 max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-md p-1 shadow-lg ring-1"
            ),
            className
          )}
          data-size={size}
          data-slot="dropdown-menu-sub-content"
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

// =============================================================================
// DropdownMenuCheckboxItem
// =============================================================================
export interface DropdownMenuCheckboxItemProps
  extends MenuPrimitive.CheckboxItem.Props {
  /**
   * Visual style of the checkbox indicator
   * - "indicator": check icon on the right (default)
   * - "control": renders a real Checkbox component on the left
   * @default "indicator"
   */
  variant?: "indicator" | "control";
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  variant = "indicator",
  ...props
}: DropdownMenuCheckboxItemProps) {
  return (
    <MenuPrimitive.CheckboxItem
      checked={checked}
      className={mergeClassName(
        cn(
          "focus:bg-accent focus:text-accent-foreground",
          variant === "indicator" && "focus:*:text-accent-foreground",
          `relative flex ${POPUP_ITEM_HEIGHT} min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md text-sm outline-hidden`,
          variant === "indicator" ? "pr-8 pl-1.5" : "px-1.5",
          "data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      data-slot="dropdown-menu-checkbox-item"
      {...props}
    >
      {variant === "control" ? (
        <Checkbox
          checked={checked ?? false}
          className="pointer-events-none after:hidden focus-visible:outline-none"
          tabIndex={-1}
        />
      ) : (
        <span
          className="pointer-events-none absolute right-2 flex items-center justify-center"
          data-slot="dropdown-menu-checkbox-item-indicator"
        >
          <MenuPrimitive.CheckboxItemIndicator>
            <CheckIcon className="size-4" />
          </MenuPrimitive.CheckboxItemIndicator>
        </span>
      )}
      {wrapText(children, "min-w-0 flex-1 truncate")}
    </MenuPrimitive.CheckboxItem>
  );
}

// =============================================================================
// DropdownMenuRadioGroup
// =============================================================================
export interface DropdownMenuRadioGroupProps
  extends MenuPrimitive.RadioGroup.Props {}

function DropdownMenuRadioGroup({ ...props }: DropdownMenuRadioGroupProps) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  );
}

// =============================================================================
// DropdownMenuRadioItem
// =============================================================================
export interface DropdownMenuRadioItemProps
  extends MenuPrimitive.RadioItem.Props {
  /**
   * Whether to close the menu when the item is clicked.
   *
   * Defaults to `true`, which is a deliberate deviation from Base UI's `false`.
   * A radio item is single-select: picking one *is* the interaction, so leaving
   * the menu open strands the user on a popup that has nothing left to do —
   * and Base UI's inert backdrop then swallows the next click anywhere on the
   * page. Radix (and so shadcn) closes on select too, so `true` is also what a
   * consumer porting a `DropdownMenuRadioItem` expects.
   *
   * `DropdownMenuCheckboxItem` keeps Base UI's `false`, because a checkbox
   * group is multi-select and reopening the menu per item is the wrong trade.
   * @default true
   */
  closeOnClick?: boolean;
  /**
   * Visual style of the radio indicator
   * - "indicator": check icon on the right (default)
   * - "control": renders a real Radio component on the left
   * @default "indicator"
   */
  variant?: "indicator" | "control";
}

function DropdownMenuRadioItem({
  className,
  children,
  closeOnClick = true,
  variant = "indicator",
  ...props
}: DropdownMenuRadioItemProps) {
  return (
    <MenuPrimitive.RadioItem
      className={mergeClassName(
        cn(
          "focus:bg-accent focus:text-accent-foreground",
          variant === "indicator" && "focus:*:text-accent-foreground",
          `relative flex ${POPUP_ITEM_HEIGHT} min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md text-sm outline-hidden`,
          variant === "indicator" ? "pr-8 pl-1.5" : "px-1.5",
          "data-[disabled]:pointer-events-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
          "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
        ),
        className
      )}
      closeOnClick={closeOnClick}
      data-slot="dropdown-menu-radio-item"
      {...props}
    >
      {variant === "control" ? (
        <span
          className={cn(
            "relative flex aspect-square size-4 shrink-0 items-center justify-center rounded-full border",
            "border-input bg-input-bg text-primary",
            "[[data-checked]_&]:border-primary [[data-checked]_&]:bg-primary [[data-checked]_&]:text-primary-foreground",
            "pointer-events-none"
          )}
          data-slot="dropdown-menu-radio-control"
        >
          <MenuPrimitive.RadioItemIndicator>
            <CircleIcon className="size-2 fill-current" />
          </MenuPrimitive.RadioItemIndicator>
        </span>
      ) : (
        <span
          className="pointer-events-none absolute right-2 flex items-center justify-center"
          data-slot="dropdown-menu-radio-item-indicator"
        >
          <MenuPrimitive.RadioItemIndicator>
            <CheckIcon className="size-4" />
          </MenuPrimitive.RadioItemIndicator>
        </span>
      )}
      {wrapText(children, "min-w-0 flex-1 truncate")}
    </MenuPrimitive.RadioItem>
  );
}

// =============================================================================
// DropdownMenuSeparator
// =============================================================================
export interface DropdownMenuSeparatorProps
  extends MenuPrimitive.Separator.Props {}

function DropdownMenuSeparator({
  className,
  ...props
}: DropdownMenuSeparatorProps) {
  return (
    <MenuPrimitive.Separator
      className={mergeClassName("-mx-1 my-1 h-px bg-border-muted", className)}
      data-slot="dropdown-menu-separator"
      {...props}
    />
  );
}

// =============================================================================
// DropdownMenuShortcut
// =============================================================================
export interface DropdownMenuShortcutProps
  extends React.ComponentProps<"span"> {}

function DropdownMenuShortcut({
  className,
  ...props
}: DropdownMenuShortcutProps) {
  return (
    <span
      className={cn(
        "ml-auto text-muted-foreground text-xs tracking-widest group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      data-slot="dropdown-menu-shortcut"
      {...props}
    />
  );
}

export type { MenuRootProps as DropdownMenuProps } from "@base-ui/react/menu";
// =============================================================================
// Exports
// =============================================================================
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
