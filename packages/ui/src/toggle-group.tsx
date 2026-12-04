"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import type { VariantProps } from "class-variance-authority";
import {
  Children,
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { ToggleIndicator, toggleVariants } from "./toggle";
import { cn, mergeClassName } from "./utils";

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

type ToggleGroupContextValue = VariantProps<typeof toggleVariants> & {
  indicator?: "check" | "checkbox";
  spacing?: number;
  orientation?: "horizontal" | "vertical";
};

const ToggleGroupContext = createContext<ToggleGroupContextValue>({
  variant: "default",
  size: "default",
  spacing: 0,
  orientation: "horizontal",
});

// ---------------------------------------------------------------------------
// ToggleGroup
// ---------------------------------------------------------------------------

export interface ToggleGroupProps
  extends ToggleGroupPrimitive.Props,
    VariantProps<typeof toggleVariants> {
  /**
   * A check before each item's label while it is pressed, for a `multiple`
   * group whose items each turn something on. `"check"` slides it in and
   * widens the item; `"checkbox"` keeps a box in place. Set it once here;
   * an item's own `indicator` overrides it. A single-choice group needs none:
   * its one pressed item already reads as chosen.
   */
  indicator?: "check" | "checkbox";
  /**
   * The layout direction of the toggle group.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";
  /**
   * The size applied to all items in the group.
   * @default "default"
   */
  size?: "sm" | "default" | "lg";
  /**
   * Gap between items using the spacing scale. When `0`, items join
   * together with connected borders (like ButtonGroup).
   * @default 0
   */
  spacing?: number;
  /**
   * The visual style applied to all items in the group.
   * @default "default"
   */
  variant?: "default" | "outline" | "secondary";
}

function ToggleGroup({
  className,
  variant,
  size,
  spacing = 0,
  orientation = "horizontal",
  indicator,
  children,
  style,
  ...props
}: ToggleGroupProps) {
  const contextValue = useMemo(
    () => ({ variant, size, spacing, orientation, indicator }),
    [variant, size, spacing, orientation, indicator]
  );

  return (
    <ToggleGroupPrimitive
      className={mergeClassName(
        cn(
          "group/toggle-group flex w-fit items-center",
          // One radius for every size, because the items now have one too. The
          // `sm` tier used to clamp the container to `min(var(--radius-md),10px)`
          // while the first and last items stayed at `rounded-l-lg`/`rounded-r-lg`
          // — 8px around 10px, so the item corners overhung the group by 2px.
          // Container and items are separate declarations, so nothing but this
          // comment and `control-ladder.spec.ts` keeps them agreeing.
          spacing === 0 && "rounded-md",
          // Items apart from each other wrap onto more rows rather than run
          // off a narrow screen. Joined items share edges, so they cannot
          // wrap: put a long joined group in a Reel.
          spacing > 0 && orientation !== "vertical" && "max-w-full flex-wrap",
          orientation === "vertical" && "flex-col items-stretch"
        ),
        className
      )}
      data-orientation={orientation}
      data-slot="toggle-group"
      // Base UI picks the roving-focus arrow keys from this prop: without it
      // a vertical group still moved on ArrowLeft/ArrowRight.
      orientation={orientation}
      style={
        spacing > 0
          ? ({ ...style, gap: `${spacing * 0.25}rem` } as CSSProperties)
          : style
      }
      {...props}
    >
      <ToggleGroupContext.Provider value={contextValue}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  );
}

// ---------------------------------------------------------------------------
// ToggleGroupItem
// ---------------------------------------------------------------------------

// A joined item cannot shrink on press like a lone Toggle: its neighbour
// shares its edge, so the scale opens a gap between them. It shows the press
// with its variant's hover fill instead (the same tokens as `toggleVariants`'
// `hover:`), which also gives a touch press, where hover never applies,
// something to see. An item that is already on keeps its on fill.
//
// Every press class uses a chain a consumer would write themselves
// (`active:`, `dark:active:`), so their own `active:bg-*` or
// `dark:active:bg-*` in `className` replaces it through the class merge. An
// item that is on keeps its on fill while held, because Tailwind emits
// `aria-pressed:` after `active:` at equal specificity.
//
// Dark outline needs a `dark:active:` fill to outrank Toggle's own
// `dark:bg-input-bg`, and that fill would also cover an item that is on.
// So its colour comes from `--ks-toggle-press` (internal to this component:
// not a theme token, not documented API): the hover fill
// (`input/50`) for an off item, and for an on item exactly what Toggle shows
// it while held without this rule: its pressed fill, the foreground at
// 10%. The setters only set the property, so a consumer's
// `dark:active:bg-*` still replaces the fill itself.
/**
 * Bare text in a span that can ellipsize, with its text as a `title`: an
 * item is one nowrap line capped at the group's width (Toggle's
 * `max-w-full`), so a label wider than the row ends in an ellipsis inside
 * the item instead of running past it. The same helper as Toggle's, kept
 * local so neither file exports it.
 */
function wrapText(children: ReactNode): ReactNode {
  const out: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text) {
      out.push(
        <span
          className="min-w-0 truncate"
          key={`text-${out.length}`}
          title={text.trim() || undefined}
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
    } else {
      flush();
      out.push(child);
    }
  }
  flush();
  return out;
}

const joinedPressVariants = {
  default: "active:bg-muted active:text-foreground",
  outline: [
    "active:bg-accent active:text-accent-foreground",
    "dark:active:bg-(color:--ks-toggle-press)",
    "dark:[--ks-toggle-press:color-mix(in_oklab,var(--input)_50%,transparent)]",
    "dark:aria-pressed:[--ks-toggle-press:color-mix(in_oklab,var(--foreground)_10%,transparent)]",
    "dark:aria-pressed:hover:[--ks-toggle-press:color-mix(in_oklab,var(--foreground)_10%,transparent)]",
  ].join(" "),
  secondary: "active:bg-secondary-hover active:text-secondary-foreground",
} as const;

export interface ToggleGroupItemProps
  extends TogglePrimitive.Props,
    VariantProps<typeof toggleVariants> {
  /** Overrides the group's `indicator` for this item. */
  indicator?: "check" | "checkbox";
  /** Unique value identifying this toggle within the group */
  value: string;
}

function ToggleGroupItem({
  className,
  variant,
  size,
  indicator,
  value,
  children,
  ...props
}: ToggleGroupItemProps) {
  const context = useContext(ToggleGroupContext);
  const resolvedIndicator = indicator ?? context.indicator;
  const resolvedVariant = variant ?? context.variant;
  const resolvedSize = size ?? context.size;
  const isJoined = context.spacing === 0;
  const isHorizontal = context.orientation !== "vertical";
  const isOutline = resolvedVariant === "outline";

  return (
    <TogglePrimitive
      className={mergeClassName(
        cn(
          toggleVariants({ variant: resolvedVariant, size: resolvedSize }),
          "shrink-0 focus:z-10 focus-visible:z-10",
          isJoined && "rounded-none active:scale-100",
          isJoined && joinedPressVariants[resolvedVariant ?? "default"],
          isJoined && isHorizontal && "first:rounded-l-md last:rounded-r-md",
          isJoined && !isHorizontal && "first:rounded-t-md last:rounded-b-md",
          isJoined && isOutline && isHorizontal && "border-l-0 first:border-l",
          isJoined && isOutline && !isHorizontal && "border-t-0 first:border-t"
        ),
        className
      )}
      data-slot="toggle-group-item"
      value={value}
      {...props}
    >
      {resolvedIndicator ? <ToggleIndicator kind={resolvedIndicator} /> : null}
      {wrapText(children)}
    </TogglePrimitive>
  );
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export { ToggleGroup, ToggleGroupItem };
