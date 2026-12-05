"use client";

import { Command as CommandPrimitive } from "cmdk";
import { Check as CheckIcon, Search as SearchIcon } from "lucide-react";
import type * as React from "react";
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { InputGroup, InputGroupAddon } from "./input-group";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalHeader,
  ModalTitle,
} from "./modal";
import { cn, POPUP_ITEM_HEIGHT } from "./utils";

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
// Command (Root)
// =============================================================================
function Command({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      className={cn(
        "flex size-full flex-col overflow-hidden rounded-xl bg-popover p-1 text-popover-foreground",
        className
      )}
      data-slot="command"
      {...props}
    />
  );
}

// =============================================================================
// CommandDialog
// =============================================================================
export interface CommandDialogProps
  extends Omit<React.ComponentProps<typeof Modal>, "children"> {
  children: React.ReactNode;
  className?: string;
  description?: string;
  showCloseButton?: boolean;
  title?: string;
}

function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = false,
  ...props
}: CommandDialogProps) {
  return (
    <Modal {...props}>
      <ModalContent
        className={cn(
          "top-1/3 translate-y-0 overflow-hidden rounded-xl! p-0",
          className
        )}
        // Keyboard surface: base.css drops the content's open/close motion
        // for this attribute. The overlay keeps its fade.
        data-command=""
        scrollBehavior="inside"
        showCloseButton={showCloseButton}
      >
        <ModalHeader className="sr-only">
          <ModalTitle>{title}</ModalTitle>
          <ModalDescription>{description}</ModalDescription>
        </ModalHeader>
        {children}
      </ModalContent>
    </Modal>
  );
}

// =============================================================================
// CommandInput
// =============================================================================
export interface CommandInputProps
  extends Omit<React.ComponentProps<typeof CommandPrimitive.Input>, "size"> {
  /**
   * The input's rung on the control ladder: `sm` (32px) for a compact popup,
   * such as a filter menu on a dense screen, `default` (40px) elsewhere.
   * @default "default"
   */
  size?: "sm" | "default";
}

function CommandInput({
  className,
  enterKeyHint = "search",
  size = "default",
  ...props
}: CommandInputProps) {
  return (
    <div className="p-1 pb-0" data-slot="command-input-wrapper">
      <InputGroup size={size}>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <CommandPrimitive.Input
          className={cn(
            // Fills the group, so the group's size alone sets the height.
            // min-w-0: an input's own minimum width (its size attribute)
            // doubles under 200% text and pushed the group wider than a phone.
            "flex h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-1 pointer-fine:text-sm text-base shadow-none outline-hidden dark:bg-transparent",
            "placeholder:text-muted-foreground/70",
            "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          data-slot="input-group-control"
          enterKeyHint={enterKeyHint}
          {...props}
        />
      </InputGroup>
    </div>
  );
}

// =============================================================================
// CommandList
// =============================================================================
function CommandList({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.List>) {
  const local = useRef<HTMLDivElement | null>(null);
  // With a CommandInput, focus stays in the input and the list follows it.
  // Without one (a short list of options in a menu), nothing in the Command
  // could take focus, so the arrow keys had nowhere to work. cmdk already
  // gives the list role="listbox" and aria-activedescendant, but writes
  // tabIndex -1 after our props, so it is set on the element instead, and
  // again whenever a CommandInput comes or goes after the list has mounted.
  useEffect(() => {
    const list = local.current;
    const root = list?.closest("[cmdk-root]");
    if (!(list && root)) {
      return;
    }
    const sync = () => {
      list.tabIndex = root.querySelector("[cmdk-input]") ? -1 : 0;
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      local.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );
  // In a CommandDialog or a Popover, a flick past the last item stops in the
  // list instead of scrolling the page behind the popup. Not inline: on a
  // list that does not overflow, `contain` would stop a swipe over it from
  // scrolling the page at all.
  return (
    <CommandPrimitive.List
      className={cn(
        "no-scrollbar max-h-72 scroll-py-1 overflow-y-auto overflow-x-hidden in-data-[slot=popover-content]:overscroll-y-contain in-data-command:overscroll-y-contain outline-none",
        className
      )}
      data-slot="command-list"
      ref={setRef}
      {...props}
    />
  );
}

// =============================================================================
// CommandEmpty
// =============================================================================
function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      className={cn("py-6 text-center text-sm", className)}
      data-slot="command-empty"
      {...props}
    />
  );
}

// =============================================================================
// CommandGroup
// =============================================================================
function CommandGroup({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      className={cn(
        "overflow-hidden p-1 text-foreground **:[[cmdk-group-heading]]:px-1.5 **:[[cmdk-group-heading]]:py-1 **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-muted-foreground **:[[cmdk-group-heading]]:text-xs",
        className
      )}
      data-slot="command-group"
      {...props}
    />
  );
}

// =============================================================================
// CommandSeparator
// =============================================================================
function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      className={cn("-mx-1 my-1 h-px bg-border-muted", className)}
      data-slot="command-separator"
      {...props}
    />
  );
}

// =============================================================================
// CommandItem
// =============================================================================
function CommandItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground",
        // The row's own icons and text take the highlight colour, as Select
        // and DropdownMenu items do: direct children only, so a component
        // nested deeper keeps its colours. A Checkbox is a direct child that
        // paints its own tick, so it is left out too; repainting it turned a
        // checked box's tick white on a light fill, then faded it back.
        "not-data-[variant=destructive]:data-[selected=true]:*:not-data-[slot=checkbox]:text-accent-foreground",
        `group/command-item relative flex ${POPUP_ITEM_HEIGHT} min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-md px-1.5 text-sm outline-hidden`,
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      data-slot="command-item"
      {...props}
    >
      {wrapText(children, "min-w-0 flex-1 truncate")}
      <CheckIcon className="ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100" />
    </CommandPrimitive.Item>
  );
}

// =============================================================================
// CommandShortcut
// =============================================================================
function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "ml-auto text-muted-foreground text-xs tracking-widest group-data-[selected=true]/command-item:text-accent-foreground",
        className
      )}
      data-slot="command-shortcut"
      {...props}
    />
  );
}

// =============================================================================
// Exports
// =============================================================================
export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
};
