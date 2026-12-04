"use client";

import { cva, type VariantProps } from "class-variance-authority";
import {
  Children,
  type ComponentProps,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
  useContext,
  useMemo,
} from "react";
import { Button } from "./button";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { cn, mergeClassName } from "./utils";

// =============================================================================
// InputGroupContext
// =============================================================================
type InputGroupSize = "sm" | "default";

const InputGroupContext = createContext<{ size: InputGroupSize }>({
  size: "default",
});

// =============================================================================
// InputGroup
// =============================================================================
export interface InputGroupProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The children of the input group
   */
  children: ReactNode;
  /**
   * Optional additional className for the input group
   */
  className?: string;
  /**
   * Size variant of the input group
   * @default "default"
   */
  size?: "sm" | "default";
}

export const InputGroup = ({
  className,
  children,
  size = "default",
  ref,
  ...props
}: InputGroupProps & RefAttributes<HTMLDivElement>) => {
  const contextValue = useMemo(() => ({ size }), [size]);
  return (
    <InputGroupContext.Provider value={contextValue}>
      {/* biome-ignore lint/a11y/useSemanticElements: input wrapper, not a form fieldset */}
      <div
        className={cn(
          "group/input-group relative flex w-full items-center rounded-md border border-input bg-input-bg shadow-xs outline-none transition-[color]",
          // Never wider than its container, even when a fixed rem width
          // (`w-64`) doubles under a 200% text setting.
          "min-w-0 max-w-full",
          size === "default" &&
            "h-(--ks-control-md,2.5rem) [--ks-input-group-h:var(--ks-control-md,2.5rem)]",
          size === "sm" &&
            "h-(--ks-control-sm,2rem) [--ks-input-group-h:var(--ks-control-sm,2rem)]",

          // Textarea: auto-height, bottom-align addon so it stays anchored as textarea grows
          "has-[>textarea]:h-auto has-[>textarea]:items-end",
          "has-[>textarea]:[&_[data-slot=input-group-addon]]:pb-2",

          // Alignment variants - adjust input padding based on addon position
          "has-[>[data-align=inline-start]]:[&_[data-slot=input-group-control]]:pl-1.5",
          "has-[>[data-align=inline-end]]:[&_[data-slot=input-group-control]]:pr-1.5",
          "has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-start]]:[&_[data-slot=input-group-control]]:pb-3",
          "has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-end]]:[&_[data-slot=input-group-control]]:pt-3",

          // Focus state
          "has-[[data-slot=input-group-control]:focus]:border-ring has-[[data-slot=input-group-control]:focus]:ring-1 has-[[data-slot=input-group-control]:focus]:ring-ring has-[[data-slot=input-group-control]:focus]:ring-inset",

          // Error state
          "has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-1 has-[[data-slot][aria-invalid=true]]:ring-destructive has-[[data-slot][aria-invalid=true]]:ring-inset",

          className
        )}
        data-input=""
        data-size={size}
        data-slot="input-group"
        ref={ref}
        role="group"
        {...props}
      >
        {children}
      </div>
    </InputGroupContext.Provider>
  );
};
InputGroup.displayName = "InputGroup";

// =============================================================================
// InputGroupAddon
// =============================================================================
const inputGroupAddonVariants = cva(
  "group/input-group-addon flex h-auto cursor-text select-none items-center justify-center gap-1 py-1.5 text-muted-foreground text-sm group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)*0.5)] [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      align: {
        // A Kbd alone (a shortcut hint) sits as far from the side as from
        // the top and bottom: half of the group's inner height less the
        // Kbd's 20px. A button sits 4px in, set as padding: a negative
        // margin put the addon's box 7px outside the group, which gave a
        // scrolling ancestor (a Modal or Drawer body) a sideways scroll.
        // A text addon takes at most half the group, so the input always
        // keeps room to type; its text ellipsizes past that.
        "inline-start":
          "order-first pl-3 has-[>[data-slot=input-group-text]]:min-w-0 has-[>[data-slot=input-group-text]]:max-w-1/2 has-[>button]:pl-1 has-[>kbd:only-child]:pl-[calc((var(--ks-input-group-h,2.5rem)-1.25rem-2px)/2)]",
        "inline-end":
          "order-last pr-3 has-[>[data-slot=input-group-text]]:min-w-0 has-[>[data-slot=input-group-text]]:max-w-1/2 has-[>button]:pr-1 has-[>kbd:only-child]:pr-[calc((var(--ks-input-group-h,2.5rem)-1.25rem-2px)/2)]",
        // A row above or below the control (a composer's tools and send
        // button) wraps when it runs out of room, as a phone at large text
        // does, instead of pushing its last buttons out of the field.
        "block-start":
          "order-first w-full flex-wrap justify-start px-3 pt-3 group-has-[[data-slot=input-group-control]]/input-group:pt-2.5",
        "block-end":
          "order-last w-full flex-wrap justify-start px-3 pb-3 group-has-[[data-slot=input-group-control]]/input-group:pb-2.5",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
);

export interface InputGroupAddonProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof inputGroupAddonVariants> {
  /**
   * The children of the addon
   */
  children: ReactNode;
}

export const InputGroupAddon = ({
  className,
  align = "inline-start",
  children,
  ref,
  ...props
}: InputGroupAddonProps & RefAttributes<HTMLDivElement>) => (
  // biome-ignore lint/a11y/useSemanticElements: addon container groups icons/buttons next to an input
  <div
    className={cn(inputGroupAddonVariants({ align }), className)}
    data-align={align}
    data-slot="input-group-addon"
    onClick={(e) => {
      if ((e.target as HTMLElement).closest("button, select")) {
        return;
      }
      e.currentTarget.parentElement
        ?.querySelector<HTMLInputElement>("[data-slot=input-group-control]")
        ?.focus();
    }}
    ref={ref}
    role="group"
    {...props}
  >
    {children}
  </div>
);
InputGroupAddon.displayName = "InputGroupAddon";

// =============================================================================
// InputGroupButton
// =============================================================================
const inputGroupButtonVariants = cva(
  "flex items-center gap-2 text-sm shadow-none",
  {
    variants: {
      size: {
        // Auto-fit the parent InputGroup with a 4px inset all around (one
        // tier smaller than the group, anchored to the input frame via the
        // addon's negative margin). Block addons: 32px toolbar height.
        // Icon-only when the only direct child is an svg.
        auto: [
          "rounded-[calc(var(--radius)*0.5)]",
          "[&>svg:not([class*='size-'])]:size-4",
          // Default group (40px) — 32px button (4px inset)
          "group-data-[size=default]/input-group:h-[max(calc(var(--ks-control-md,2.5rem)-0.5rem),var(--ks-control-xs,1.5rem))]",
          "group-data-[size=default]/input-group:gap-1.5",
          "group-data-[size=default]/input-group:px-2.5",
          // Sm group (32px) — 24px button (4px inset), 14px icon (matches xs)
          "group-data-[size=sm]/input-group:h-[max(calc(var(--ks-control-sm,2rem)-0.5rem),var(--ks-control-xs,1.5rem))]",
          "group-data-[size=sm]/input-group:gap-1",
          "group-data-[size=sm]/input-group:px-2",
          "group-data-[size=sm]/input-group:[&>svg:not([class*='size-'])]:size-3.5",
          // Icon-only (only direct child is svg): square + p-0
          "has-[>svg:only-child]:p-0",
          "group-data-[size=default]/input-group:has-[>svg:only-child]:size-[max(calc(var(--ks-control-md,2.5rem)-0.5rem),var(--ks-control-xs,1.5rem))]",
          "group-data-[size=sm]/input-group:has-[>svg:only-child]:size-[max(calc(var(--ks-control-sm,2rem)-0.5rem),var(--ks-control-xs,1.5rem))]",
          // Block addons: 32px toolbar height regardless of group size
          "group-data-[align=block-start]/input-group-addon:h-(--ks-control-sm,2rem)",
          "group-data-[align=block-end]/input-group-addon:h-(--ks-control-sm,2rem)",
          "group-data-[align=block-start]/input-group-addon:px-2.5",
          "group-data-[align=block-end]/input-group-addon:px-2.5",
          "group-data-[align=block-start]/input-group-addon:has-[>svg:only-child]:size-(--ks-control-sm,2rem)",
          "group-data-[align=block-end]/input-group-addon:has-[>svg:only-child]:size-(--ks-control-sm,2rem)",
          // Multi-button addon (sibling buttons present): compact 24px chips
          // so two/three buttons fit cleanly without extending past the input
          // frame. Stays out of block-addon scope (toolbars handle their own sizing).
          "group-has-[>button~button]/input-group-addon:h-(--ks-control-xs,1.5rem)",
          "group-has-[>button~button]/input-group-addon:gap-1",
          "group-has-[>button~button]/input-group-addon:px-2",
          "group-has-[>button~button]/input-group-addon:[&>svg:not([class*='size-'])]:size-3.5",
          "group-has-[>button~button]/input-group-addon:has-[>svg:only-child]:size-(--ks-control-xs,1.5rem)",
        ].join(" "),
        xs: "h-(--ks-control-xs,1.5rem) gap-1 rounded-sm px-2 has-[>svg]:px-2 [&>svg:not([class*='size-'])]:size-3.5",
        sm: "h-(--ks-control-sm,2rem) gap-1.5 rounded-md px-2.5 has-[>svg]:px-2.5",
        "icon-xs":
          "size-(--ks-control-xs,1.5rem) rounded-sm p-0 has-[>svg]:p-0",
        "icon-sm": "size-(--ks-control-sm,2rem) rounded-md p-0 has-[>svg]:p-0",
      },
    },
    defaultVariants: {
      size: "auto",
    },
  }
);

export interface InputGroupButtonProps
  extends Omit<ComponentProps<typeof Button>, "size">,
    VariantProps<typeof inputGroupButtonVariants> {
  /**
   * The type of button
   * @default "button"
   */
  type?: "button" | "submit" | "reset";
  /**
   * The variant of the button
   * @default "ghost"
   */
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
}

export const InputGroupButton = ({
  className,
  type = "button",
  variant = "ghost",
  size = "auto",
  ref,
  ...props
}: InputGroupButtonProps & RefAttributes<HTMLButtonElement>) => (
  <Button
    className={mergeClassName(
      cn(inputGroupButtonVariants({ size })),
      className
    )}
    data-size={size}
    ref={ref}
    type={type}
    variant={variant}
    {...props}
  />
);
InputGroupButton.displayName = "InputGroupButton";

// =============================================================================
// InputGroupText
// =============================================================================
export interface InputGroupTextProps extends HTMLAttributes<HTMLSpanElement> {}

/**
 * Bare text in a span that can ellipsize, with its text as a `title`: the
 * group is one fixed-height line, so a long prefix or suffix (a company's
 * mail domain, a translated unit) gives way inside its addon instead of
 * wrapping out of the field or squeezing the input to nothing.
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

export const InputGroupText = ({
  className,
  children,
  ref,
  ...props
}: InputGroupTextProps & RefAttributes<HTMLSpanElement>) => (
  <span
    className={cn(
      "flex min-w-0 items-center gap-2 whitespace-nowrap text-muted-foreground text-sm [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
      className
    )}
    data-slot="input-group-text"
    ref={ref}
    {...props}
  >
    {wrapText(children)}
  </span>
);
InputGroupText.displayName = "InputGroupText";

// =============================================================================
// InputGroupInput
// =============================================================================
export interface InputGroupInputProps extends ComponentProps<typeof Input> {}

export const InputGroupInput = ({
  className,
  size,
  ref,
  ...props
}: InputGroupInputProps & RefAttributes<HTMLInputElement>) => {
  const { size: groupSize } = useContext(InputGroupContext);
  return (
    <Input
      className={cn(
        "flex-1 rounded-none border-0 bg-transparent shadow-none dark:bg-transparent",
        "focus:border-transparent focus:shadow-none focus:ring-0",
        className
      )}
      data-slot="input-group-control"
      ref={ref}
      size={size ?? groupSize}
      {...props}
    />
  );
};
InputGroupInput.displayName = "InputGroupInput";

// =============================================================================
// InputGroupTextarea
// =============================================================================
export interface InputGroupTextareaProps
  extends ComponentProps<typeof Textarea> {}

export const InputGroupTextarea = ({
  className,
  ref,
  ...props
}: InputGroupTextareaProps & RefAttributes<HTMLTextAreaElement>) => (
  <Textarea
    className={cn(
      "field-sizing-content min-h-(--ks-control-md,2.5rem) flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none md:py-2.5 dark:bg-transparent",
      "focus:border-transparent focus:shadow-none focus:ring-0",
      className
    )}
    data-slot="input-group-control"
    ref={ref}
    {...props}
  />
);
InputGroupTextarea.displayName = "InputGroupTextarea";

// Export variants for external use
export { inputGroupAddonVariants, inputGroupButtonVariants };
