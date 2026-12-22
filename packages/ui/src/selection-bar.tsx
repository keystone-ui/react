"use client";

import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { cva, type VariantProps } from "class-variance-authority";
import {
  Check as CheckIcon,
  CircleAlert as CircleAlertIcon,
  X as XIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  type FocusEvent,
  type HTMLAttributes,
  isValidElement,
  type ReactNode,
  type RefAttributes,
  type TransitionEvent,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Button, type ButtonProps } from "./button";
import { Kbd } from "./kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { cn, mergeClassName } from "./utils";

function clearTimer(ref: { current: number | null }) {
  if (ref.current !== null) {
    window.clearTimeout(ref.current);
    ref.current = null;
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { then?: unknown }).then === "function"
  );
}

/** Longest computed transition on the bar, plus a frame of slack. */
function getExitFallbackMs(element: HTMLElement | null): number {
  if (!element) {
    return 0;
  }
  const durations = getComputedStyle(element)
    .transitionDuration.split(",")
    .map(
      (value) =>
        Number.parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000)
    )
    .filter((value) => Number.isFinite(value));
  return Math.max(0, ...durations) + 50;
}

/**
 * Where Escape belongs to something else: a text field (clears or reverts
 * its own value), a popup (closes itself first) or a dialog.
 */
const ESCAPE_OWNERS =
  "input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable=''], [contenteditable=true], [role=menu], [role=listbox], [role=dialog], [role=alertdialog]";

/** Popups opened from the bar; focus inside one counts as inside the bar. */
const BAR_POPUPS = "[role=menu], [role=listbox]";

/** How long a done or failed label shows. */
const DONE_TIMEOUT_MS = 1500;

/**
 * What the bar's live region says. A screen reader reads a live region when
 * its text changes, so the same message said again carries a trailing
 * no-break space, which is not spoken, and the repeat after that drops it.
 */
interface Announcement {
  repeat: boolean;
  text: string;
}

const SILENT: Announcement = { repeat: false, text: "" };

interface SelectionBarContextValue {
  /**
   * Says `message`, even when the region already holds it: a second
   * "Copy failed" inside the moment the first one shows is read too.
   */
  announce: (message: string) => void;
  /**
   * Empties the live region if it still holds `message`, so the region does
   * not keep saying a label that has gone back.
   */
  clearAnnouncement: (message: string) => void;
  labelId: string;
  /**
   * Puts the bar's label in the region. Unlike `announce`, unchanged text
   * changes nothing: the label mirrors itself on every render of the page,
   * and only a new count is news.
   */
  mirrorLabel: (message: string) => void;
  onClear?: () => void;
  open: boolean;
}

const SelectionBarContext = createContext<SelectionBarContextValue | null>(
  null
);

interface SelectionBarProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Clears the selection. When set, Escape calls it (unless a text field,
   * popup or dialog owns the key) and `SelectionBarClose` calls it without an
   * `onClick` of its own.
   */
  onClear?: () => void;
  /** Whether the bar is visible. Drives the enter/exit animation. */
  open: boolean;
  /**
   * Where the bar is positioned.
   * - `fixed` (default) anchors to the viewport bottom.
   * - `sticky` sticks to the bottom of the nearest scroll container while its
   *   parent is on screen, so it centres on the content beside a sidebar.
   *   Render it as the last child of the content column.
   * - `inline` leaves placement to the consumer.
   */
  position?: "fixed" | "sticky" | "inline";
}

function SelectionBar({
  open,
  onClear,
  position = "fixed",
  className,
  children,
  style,
  "aria-label": ariaLabel,
  ...props
}: SelectionBarProps) {
  const [shouldRender, setShouldRender] = useState(open);
  const [isVisible, setIsVisible] = useState(open);
  // While the bar slides out, keep showing what it showed when it was last
  // open: the consumer's children re-render with an empty selection, and a
  // "0 selected" label would flash for the length of the exit.
  const [shownChildren, setShownChildren] = useState<ReactNode>(children);
  if (open && shownChildren !== children) {
    setShownChildren(children);
  }
  const [message, setMessage] = useState<Announcement>(SILENT);
  const labelId = useId();
  const innerRef = useRef<HTMLDivElement>(null);
  const exitTimeoutRef = useRef<number | null>(null);
  const focusInsideRef = useRef(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const onClearRef = useRef(onClear);
  onClearRef.current = onClear;

  useEffect(() => {
    clearTimer(exitTimeoutRef);

    if (open) {
      // Mount straight into the visible state; `starting:` (@starting-style)
      // supplies the from-values, so no rAF dance is needed.
      setShouldRender(true);
      setIsVisible(true);
      return;
    }

    setIsVisible(false);
    setMessage(SILENT);
    // Unmount on `transitionend`; this timer is the fallback for when no
    // transition runs (reduced motion, display:none ancestors).
    exitTimeoutRef.current = window.setTimeout(() => {
      setShouldRender(false);
      exitTimeoutRef.current = null;
    }, getExitFallbackMs(innerRef.current));

    return () => clearTimer(exitTimeoutRef);
  }, [open]);

  // When an action empties the selection, the button that had focus goes
  // inert and then unmounts, which drops focus on <body>. Send it back to
  // where it came from (usually a row checkbox) before that happens.
  useLayoutEffect(() => {
    if (open) {
      return;
    }
    const active = document.activeElement;
    const focusLost =
      focusInsideRef.current ||
      (active instanceof HTMLElement && active.closest(BAR_POPUPS) !== null);
    const target = returnFocusRef.current;
    focusInsideRef.current = false;
    returnFocusRef.current = null;
    if (focusLost && target?.isConnected) {
      target.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    if (!(open && onClear)) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      const target = event.target;
      if (target instanceof Element && target.closest(ESCAPE_OWNERS)) {
        return;
      }
      onClearRef.current?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClear]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (
      !open &&
      event.target === event.currentTarget &&
      event.propertyName === "opacity"
    ) {
      clearTimer(exitTimeoutRef);
      setShouldRender(false);
    }
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const from = event.relatedTarget;
    if (
      !focusInsideRef.current &&
      from instanceof HTMLElement &&
      !event.currentTarget.contains(from) &&
      from.closest(BAR_POPUPS) === null
    ) {
      returnFocusRef.current = from;
    }
    focusInsideRef.current = true;
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const to = event.relatedTarget;
    if (!(to instanceof Node && event.currentTarget.contains(to))) {
      focusInsideRef.current = false;
    }
  };

  // Stable, so the label's effect does not run again for a new function.
  const announce = useCallback((next: string) => {
    setMessage((current) => {
      if (current.text !== next) {
        return { repeat: false, text: next };
      }
      return next === "" ? current : { repeat: !current.repeat, text: next };
    });
  }, []);
  const clearAnnouncement = useCallback((announced: string) => {
    setMessage((current) => (current.text === announced ? SILENT : current));
  }, []);
  const mirrorLabel = useCallback((next: string) => {
    setMessage((current) =>
      current.text === next ? current : { repeat: false, text: next }
    );
  }, []);

  const context: SelectionBarContextValue = {
    announce,
    clearAnnouncement,
    labelId,
    mirrorLabel,
    onClear,
    open,
  };

  // Mounted for the page's whole life, so the first count is announced too:
  // a live region that mounts together with its text is often not read.
  // A repeat changes the text in the same update that says it, so there is
  // nothing to time: emptying the region and refilling it later depends on a
  // delay long enough for each screen reader to see it empty, and the refill
  // would race the bar closing and the label going back. `aria-atomic` reads
  // the whole text, not the one character that changed.
  const liveRegion = (
    <span
      aria-atomic="true"
      aria-live="polite"
      className="sr-only"
      data-slot="selection-bar-status"
      role="status"
    >
      {message.repeat ? `${message.text} ` : message.text}
    </span>
  );

  if (!shouldRender) {
    return (
      <SelectionBarContext value={context}>
        {liveRegion}
        {null}
      </SelectionBarContext>
    );
  }

  const inner = (
    <ToolbarPrimitive.Root
      aria-label={ariaLabel ?? "Bulk actions"}
      aria-labelledby={labelId}
      className={cn(
        barInnerClass,
        isVisible ? barVisible : barHidden,
        // Absolute, so it measures from the sticky row's padding box: the
        // row's gutters (below) are repeated as insets, or the bar would
        // ignore them and reach the column's edges.
        position === "sticky" &&
          "absolute inset-x-[max(0.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] bottom-0 mx-auto sm:inset-x-[max(0.5rem,env(safe-area-inset-left),env(safe-area-inset-right))]"
      )}
      data-slot="selection-bar-toolbar"
      onBlur={handleBlur}
      onFocus={handleFocus}
      onTransitionEnd={handleTransitionEnd}
      ref={innerRef}
    >
      <div className={barViewportClass} data-slot="selection-bar-viewport">
        {open ? children : shownChildren}
      </div>
    </ToolbarPrimitive.Root>
  );

  const shared = {
    "data-slot": "selection-bar",
    "data-state": isVisible ? "open" : "closed",
    inert: !isVisible,
  };
  const bottom = "calc(env(safe-area-inset-bottom, 0px) + 1rem)";
  // The side gutters grow to the safe area too, so a phone held sideways
  // keeps the bar's ends clear of the notch. Both sides take the larger
  // inset, so the bar stays centred. The insets are 0 unless the page sets
  // `viewport-fit=cover`.
  const gutters =
    "px-[max(0.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] sm:px-[max(0.5rem,env(safe-area-inset-left),env(safe-area-inset-right))]";

  let bar: ReactNode;
  if (position === "inline") {
    bar = (
      <div
        className={cn(
          "@container/selection-bar flex w-full justify-center",
          className
        )}
        style={style}
        {...shared}
        {...props}
      >
        {inner}
      </div>
    );
  } else if (position === "sticky") {
    // A zero-height sticky row: it takes no space in the column, and the bar
    // hangs up from its bottom edge, centred on the column's width.
    bar = (
      <div
        className={cn(
          "@container/selection-bar pointer-events-none sticky z-(--z-sticky,30) h-0 w-full print:static",
          gutters,
          className
        )}
        style={{ bottom, ...style }}
        {...shared}
        {...props}
      >
        {inner}
      </div>
    );
  } else {
    bar = (
      <div
        className={cn(
          "@container/selection-bar pointer-events-none fixed z-(--z-sticky,30) flex justify-center",
          gutters,
          className
        )}
        style={{ bottom, left: 0, width: "100%", ...style }}
        {...shared}
        {...props}
      >
        {inner}
      </div>
    );
  }

  return (
    <SelectionBarContext value={context}>
      {liveRegion}
      {bar}
    </SelectionBarContext>
  );
}

// Invert the light page and use the raised popover surface on a dark page.
// Keep the ink local to the bar so custom children still see the page tokens.
const barInnerClass =
  "pointer-events-auto flex w-fit max-w-full rounded-2xl border border-(color:--ks-selection-bar-ink)/15 bg-foreground font-medium text-sm text-(color:--ks-selection-bar-ink) shadow-xl ring-1 ring-foreground/20 [--ks-selection-bar-ink:var(--background)] dark:bg-popover dark:ring-popover/20 dark:[--ks-selection-bar-ink:var(--popover-foreground)] transition-[opacity,translate] duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))";
// The actions scroll inside the painted bar, not the bar itself, so the fade
// at an edge with more to scroll masks the actions and not the bar's own
// border and fill. Without it, actions past the end of a narrow bar were
// hidden with nothing to say the bar scrolls. The padding is inside the
// scroller so an edge action's focus ring is not cut off.
const barViewportClass =
  "ks-scroll-fade-x flex min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden px-1.5 py-1.5";
// Enter at --duration-base from the @starting-style values; exit faster. The
// exiting bar takes no clicks: its selection is already empty. The rise is
// movement, so it applies only without a reduced-motion preference; with
// one, base.css fades the bar in place over `--duration-fade`.
const barVisible =
  "translate-y-0 opacity-100 duration-(--duration-base,180ms) motion-safe:starting:translate-y-3 starting:opacity-0";
const barHidden =
  "pointer-events-none motion-safe:translate-y-3 opacity-0 duration-(--duration-fast,125ms)";

function SelectionBarGroup({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-(color:--ks-selection-bar-ink)/15 flex h-(--ks-control-sm,2rem) shrink-0 items-center gap-1.5 border-r pr-2 first:pl-2",
        className
      )}
      data-slot="selection-bar-group"
      {...props}
    />
  );
}

function SelectionBarLabel({
  className,
  id,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  const context = use(SelectionBarContext);
  const ref = useRef<HTMLSpanElement>(null);
  const open = context?.open ?? false;
  const mirrorLabel = context?.mirrorLabel;

  // Mirror the label into the bar's live region, which outlives the bar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-read the text whenever the children change
  useEffect(() => {
    if (open && mirrorLabel) {
      mirrorLabel(ref.current?.textContent ?? "");
    }
  }, [open, mirrorLabel, children]);

  // Tabular digits: the count changes with every row picked, and the bar is
  // centred, so a narrower digit would slide every action under the pointer.
  return (
    <span
      className={cn("tabular-nums", className)}
      data-slot="selection-bar-label"
      id={id ?? context?.labelId}
      ref={ref}
      {...props}
    >
      {children}
    </span>
  );
}

function SelectionBarBullet({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-hidden="true"
      className={cn("text-(color:--ks-selection-bar-ink)/50", className)}
      data-slot="selection-bar-bullet"
      {...props}
    >
      {children ?? "•"}
    </span>
  );
}

/** Parts sit in a Base UI Toolbar, which keeps a disabled item focusable. */
const itemClass =
  "focus-visible:outline-(color:--ks-selection-bar-ink)/60 data-disabled:cursor-not-allowed data-disabled:opacity-50";

// Every hover tint below has an `active:` twin. It is the press feedback on a
// phone, which never hovers, and it replaces Button's own `active:` colours,
// which are drawn for the page and flashed light on the dark bar.
const linkClass =
  "rounded-md px-2 text-inherit hover:bg-(color:--ks-selection-bar-ink)/10 hover:text-inherit active:bg-(color:--ks-selection-bar-ink)/10 active:text-inherit";

function SelectionBarLink({
  className,
  ref,
  ...props
}: ButtonProps & RefAttributes<HTMLButtonElement>) {
  return (
    <ToolbarPrimitive.Button
      ref={ref}
      render={
        <Button
          className={mergeClassName(cn(linkClass, itemClass), className)}
          data-slot="selection-bar-link"
          size="sm"
          variant="ghost"
        />
      }
      {...props}
    />
  );
}

function SelectionBarSeparator({
  className,
  ...props
}: ToolbarPrimitive.Separator.Props) {
  return (
    <ToolbarPrimitive.Separator
      className={mergeClassName(
        "bg-(color:--ks-selection-bar-ink)/15 h-6 w-px shrink-0",
        className
      )}
      data-slot="selection-bar-separator"
      {...props}
    />
  );
}

const selectionBarButtonVariants = cva(
  `shrink-0 text-inherit hover:text-inherit active:text-inherit ${itemClass}`,
  {
    variants: {
      tone: {
        default:
          "hover:bg-(color:--ks-selection-bar-ink)/10 active:bg-(color:--ks-selection-bar-ink)/10 aria-expanded:bg-(color:--ks-selection-bar-ink)/10",
        // Mix toward the bar's light text for contrast. Use oklab to
        // keep the hue stable when the text token is white.
        success:
          "text-[color-mix(in_oklab,var(--success)_70%,var(--ks-selection-bar-ink))] hover:bg-success/15 hover:text-[color-mix(in_oklab,var(--success)_55%,var(--ks-selection-bar-ink))] active:bg-success/15 active:text-[color-mix(in_oklab,var(--success)_55%,var(--ks-selection-bar-ink))]",
        destructive:
          "text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))] hover:bg-destructive/15 hover:text-[color-mix(in_oklab,var(--destructive)_55%,var(--ks-selection-bar-ink))] active:bg-destructive/15 active:text-[color-mix(in_oklab,var(--destructive)_55%,var(--ks-selection-bar-ink))]",
      },
      shape: {
        text: "rounded-lg px-2.5",
        icon: "rounded-lg",
      },
    },
    defaultVariants: {
      tone: "default",
      shape: "text",
    },
  }
);

/** The confirm step paints the destructive tint whatever the tone. */
const confirmingClass =
  "bg-destructive/15 text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))] hover:bg-destructive/25 hover:text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))] active:bg-destructive/25 active:text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))]";

/**
 * A failed label reads as a failure whatever the tone: the destructive ink,
 * mixed toward the bar as the destructive tone is.
 */
const failedClass =
  "text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))]";

// Below 42rem of room (a phone, or a narrow column) an action that has an icon
// shows the icon alone: its text stays as the accessible name, visually
// hidden. Keyboard hints go too; a phone has no keys to press.
const NARROW_LABEL = "@max-2xl/selection-bar:sr-only";
const NARROW_ICON_BUTTON =
  "@max-2xl/selection-bar:w-(--ks-control-sm,2rem) @max-2xl/selection-bar:px-0";

const kbdClass =
  "ml-0.5 border-(color:--ks-selection-bar-ink)/20 bg-transparent text-sm text-(color:--ks-selection-bar-ink)/60 @max-2xl/selection-bar:hidden";

/**
 * Wraps the text beside an icon in a span the bar can hide when narrow.
 * Text-only children (a menu trigger reading "Assign") are left alone: with
 * nothing to fall back to, they keep their words and the bar scrolls.
 */
function collapsibleContent(children: ReactNode): {
  content: ReactNode;
  collapses: boolean;
} {
  const items = Children.toArray(children);
  const isText = (child: ReactNode) =>
    typeof child === "string" || typeof child === "number";
  if (!(items.some(isValidElement) && items.some(isText))) {
    return { content: children, collapses: false };
  }
  return {
    collapses: true,
    content: items.map((child, index) =>
      isText(child) ? (
        <span
          className={NARROW_LABEL}
          data-slot="selection-bar-button-label"
          // biome-ignore lint/suspicious/noArrayIndexKey: children order is stable within one render
          key={`label-${index}`}
        >
          {child}
        </span>
      ) : (
        child
      )
    ),
  };
}

/** One of the labels a text button stacks in a single grid cell. */
const layerClass =
  "col-start-1 row-start-1 inline-flex items-center justify-center gap-2";

/** What a click came to: done, failed, or nothing to show. */
type ButtonOutcome = "done" | "failed" | null;

/** Which label a button shows. */
type ButtonLayer = "rest" | "done" | "failed" | "confirm";

/** The icon beside each outcome's label. */
const OUTCOME_ICON = {
  done: <CheckIcon />,
  failed: <CircleAlertIcon className={failedClass} />,
} as const;

interface ButtonLabels {
  children: ReactNode;
  confirming: boolean;
  confirmLabel?: string;
  doneLabel?: string;
  failedLabel?: string;
  kbd: ReactNode;
  outcome: ButtonOutcome;
}

/** The label showing now: the prompt first, then the outcome, if it has one. */
function activeLayer({
  confirmLabel,
  confirming,
  doneLabel,
  failedLabel,
  outcome,
}: ButtonLabels): ButtonLayer {
  if (confirming && confirmLabel) {
    return "confirm";
  }
  if (outcome === "done" && doneLabel) {
    return "done";
  }
  if (outcome === "failed" && failedLabel) {
    return "failed";
  }
  return "rest";
}

/**
 * An icon button shows the outcome's icon alone, its label for a screen
 * reader, and widens only for the prompt, which has to be read.
 */
function iconButtonContent(labels: ButtonLabels): ReactNode {
  const active = activeLayer(labels);
  if (active === "confirm") {
    return labels.confirmLabel;
  }
  if (active === "rest") {
    return (
      <>
        {labels.children}
        {labels.kbd}
      </>
    );
  }
  return (
    <>
      {OUTCOME_ICON[active]}
      <span className="sr-only">
        {active === "done" ? labels.doneLabel : labels.failedLabel}
      </span>
    </>
  );
}

/** The props that stack a label in the grid cell; inactive ones hide. */
function layerProps(
  name: ButtonLayer,
  active: ButtonLayer,
  className?: string | false
) {
  // The inactive labels keep their width but leave the accessible name.
  return {
    "aria-hidden": name === active ? undefined : true,
    className: cn(layerClass, name !== active && "invisible", className),
  };
}

/** A done or failed label, with its text hidden where the button collapses. */
function outcomeLayer(
  name: "done" | "failed",
  label: string | undefined,
  active: ButtonLayer,
  collapses: boolean
): ReactNode {
  if (!label) {
    return null;
  }
  return (
    <span {...layerProps(name, active, name === "failed" && failedClass)}>
      {OUTCOME_ICON[name]}
      {collapses ? <span className={NARROW_LABEL}>{label}</span> : label}
    </span>
  );
}

/**
 * What the button shows: its children, the done or failed label, or the
 * confirm prompt.
 *
 * "Copied", "Copy failed" and the prompt go back on a timer, with nobody
 * clicking. A button that changed width for them would shrink the centred bar
 * under the pointer, so a text button stacks every label in one grid cell,
 * hides the inactive ones, and is always as wide as the longest. Where the
 * text collapses to its icon, done shows the check alone and failed the alert
 * alone. An icon button shows the icon alone too (`iconButtonContent`).
 */
function buttonContent({
  collapseLabel,
  shape,
  ...labels
}: ButtonLabels & {
  collapseLabel: boolean;
  shape: SelectionBarButtonShape;
}): { content: ReactNode; collapses: boolean } {
  const { children, confirmLabel, doneLabel, failedLabel, kbd } = labels;
  if (shape === "icon") {
    return { collapses: false, content: iconButtonContent(labels) };
  }

  const rest = collapseLabel
    ? collapsibleContent(children)
    : { content: children, collapses: false };
  if (!(doneLabel || failedLabel || confirmLabel)) {
    return {
      collapses: rest.collapses,
      content: (
        <>
          {rest.content}
          {kbd}
        </>
      ),
    };
  }

  const active = activeLayer(labels);
  const layer = (name: ButtonLayer, className?: string | false) =>
    layerProps(name, active, className);

  return {
    collapses: rest.collapses,
    content: (
      <span className="grid">
        <span {...layer("rest")}>
          {rest.content}
          {kbd}
        </span>
        {outcomeLayer("done", doneLabel, active, rest.collapses)}
        {outcomeLayer("failed", failedLabel, active, rest.collapses)}
        {confirmLabel ? (
          // Where the button collapses to its icon, the prompt can't fit in
          // it: the button widens to show it instead, as an icon button does.
          <span
            {...layer(
              "confirm",
              rest.collapses &&
                active !== "confirm" &&
                "@max-2xl/selection-bar:hidden"
            )}
          >
            {confirmLabel}
          </span>
        ) : null}
      </span>
    ),
  };
}

type SelectionBarButtonShape = "text" | "icon";
type SelectionBarButtonTone = "default" | "success" | "destructive";

interface SelectionBarButtonProps
  extends Omit<ButtonProps, "size" | "variant">,
    VariantProps<typeof selectionBarButtonVariants> {
  /**
   * Below 42rem of room, show only the icon and keep the text as the
   * accessible name. Applies when the children are an icon plus text.
   * @default true
   */
  collapseLabel?: boolean;
  /**
   * Ask for a second click first. The button shows this text (and takes it
   * as its accessible name) until it is clicked again, loses focus, gets
   * Escape, or a press lands outside it: `"Delete 3?"`. A new prompt (the
   * count changed) asks again. A text button is always as wide as the longer
   * of its label and this prompt; an icon button widens to show it. For an
   * action that cannot be undone, open an AlertDialog instead.
   */
  confirmLabel?: string;
  /**
   * Why the button is disabled. Shown in a tooltip on hover and focus, and
   * set as the button's description. The button stays focusable.
   */
  disabledReason?: string;
  /**
   * Shown with a check for a moment after the click, and announced:
   * `"Copied"`. A text button is always as wide as the longest of its label
   * and the labels it can show; an icon button, or a text button collapsed to
   * its icon, shows the check alone. Skipped when the click handler calls
   * `preventDefault()`. When the handler returns a promise, shown once it
   * fulfils, and never if it rejects: `failedLabel` shows instead, or nothing
   * without one.
   */
  doneLabel?: string;
  /**
   * Shown with an alert icon for the same moment when the click handler's
   * promise rejects, and announced: `"Copy failed"`. It takes part in the
   * width as `doneLabel` does: a text button is always as wide as the longest
   * of its labels, and an icon button, or a text button collapsed to its
   * icon, shows the icon alone. The bar handles the rejection, so a handler
   * that reports its failure and rethrows is not also logged as unhandled.
   * Without it, a rejection shows nothing.
   */
  failedLabel?: string;
  shape?: SelectionBarButtonShape;
  /**
   * A keyboard shortcut to show beside the label, such as `"E"`. Rendered as
   * a `Kbd` and set as `aria-keyshortcuts`. The bar shows the hint only;
   * binding the key is up to you.
   */
  shortcut?: string;
  tone?: SelectionBarButtonTone;
}

type ClickEvent = Parameters<NonNullable<ButtonProps["onClick"]>>[0];

const SelectionBarButton = ({
  className,
  shape = "text",
  tone = "default",
  shortcut,
  confirmLabel,
  doneLabel,
  failedLabel,
  disabledReason,
  collapseLabel = true,
  disabled,
  children,
  onClick,
  onBlur,
  onKeyDown,
  "aria-label": ariaLabel,
  "aria-keyshortcuts": ariaKeyShortcuts,
  "aria-describedby": ariaDescribedBy,
  "data-slot": dataSlot = "selection-bar-button",
  ref,
  ...props
}: SelectionBarButtonProps & {
  "data-slot"?: string;
} & RefAttributes<HTMLButtonElement>) => {
  const context = use(SelectionBarContext);
  // The prompt the button is waiting on a second click for, or null.
  const [armedFor, setArmedFor] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ButtonOutcome>(null);
  const doneTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const reasonId = useId();

  // A new prompt means the selection changed under it ("Delete 3?" became
  // "Delete 4?"): the next click asks again rather than confirming a count
  // the person never saw. Reset while rendering, so the old prompt never
  // paints with the new count.
  if (armedFor !== null && armedFor !== confirmLabel) {
    setArmedFor(null);
  }
  const confirming = armedFor !== null && armedFor === confirmLabel;

  const setButtonRef = useCallback(
    (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === "function") {
        return ref(node);
      }
      if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer(doneTimerRef);
    };
  }, []);

  // No timer takes the prompt back: reverting by itself would change the
  // button's width with nobody touching it, and the centred bar would slide
  // under a pointer on its way to confirm. A press anywhere else cancels it,
  // which also covers browsers where a click does not focus the button, so
  // blur never fires.
  useEffect(() => {
    if (!confirming) {
      return;
    }
    const doc = buttonRef.current?.ownerDocument ?? document;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && buttonRef.current?.contains(target)) {
        return;
      }
      setArmedFor(null);
    };
    doc.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      doc.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [confirming]);

  const cancelConfirm = () => {
    setArmedFor(null);
  };

  const showOutcome = (next: "done" | "failed") => {
    const label = next === "done" ? doneLabel : failedLabel;
    if (!(label && mountedRef.current)) {
      return;
    }
    setOutcome(next);
    context?.announce(label);
    clearTimer(doneTimerRef);
    doneTimerRef.current = window.setTimeout(() => {
      doneTimerRef.current = null;
      setOutcome(null);
      context?.clearAnnouncement(label);
    }, DONE_TIMEOUT_MS);
  };

  const handleClick = (event: ClickEvent) => {
    if (confirmLabel && !confirming) {
      setArmedFor(confirmLabel);
      context?.announce(confirmLabel);
      return;
    }
    cancelConfirm();
    const result: unknown = onClick?.(event);
    if (!(doneLabel || failedLabel) || event.defaultPrevented) {
      return;
    }
    if (isThenable(result)) {
      // "Copied" only once the copy happened. A rejection is the answer "not
      // done", shown as `failedLabel` if there is one, and stops here: a
      // handler that reports its failure and rethrows would otherwise log it
      // a second time as unhandled.
      result.then(
        () => showOutcome("done"),
        () => showOutcome("failed")
      );
    } else {
      showOutcome("done");
    }
  };

  const showReason = Boolean(disabledReason && disabled);
  const collapsible = buttonContent({
    children,
    collapseLabel,
    confirmLabel,
    confirming,
    doneLabel,
    failedLabel,
    kbd: shortcut ? (
      <Kbd aria-hidden="true" className={kbdClass}>
        {shortcut}
      </Kbd>
    ) : null,
    outcome,
    shape,
  });
  const content = collapsible.content;
  // The confirm prompt has to be read: an icon button widens to fit it.
  const effectiveShape = confirming && confirmLabel ? "text" : shape;

  const button = (
    <ToolbarPrimitive.Button
      aria-describedby={
        cn(ariaDescribedBy, showReason && reasonId) || undefined
      }
      aria-keyshortcuts={ariaKeyShortcuts ?? shortcut}
      aria-label={confirming && ariaLabel ? confirmLabel : ariaLabel}
      data-confirming={confirming || undefined}
      data-done={outcome === "done" || undefined}
      data-failed={outcome === "failed" || undefined}
      disabled={disabled}
      onBlur={(event) => {
        cancelConfirm();
        onBlur?.(event);
      }}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (confirming && event.key === "Escape") {
          event.preventDefault();
          cancelConfirm();
        }
        onKeyDown?.(event);
      }}
      ref={setButtonRef}
      render={
        <Button
          className={mergeClassName(
            cn(
              selectionBarButtonVariants({ shape: effectiveShape, tone }),
              confirming && confirmingClass,
              collapsible.collapses &&
                effectiveShape === "text" &&
                !(confirming && confirmLabel) &&
                NARROW_ICON_BUTTON
            ),
            className
          )}
          // The render element's props win over the outer ones, so a part
          // built on this one (SelectionBarClose) passes its slot through.
          data-slot={dataSlot}
          size={effectiveShape === "icon" ? "icon-sm" : "sm"}
          variant="ghost"
        />
      }
      {...props}
    >
      {content}
    </ToolbarPrimitive.Button>
  );

  if (!showReason) {
    return button;
  }

  return (
    <>
      <Tooltip>
        <TooltipTrigger render={button} />
        <TooltipContent side="top">{disabledReason}</TooltipContent>
      </Tooltip>
      <span hidden id={reasonId}>
        {disabledReason}
      </span>
    </>
  );
};

SelectionBarButton.displayName = "SelectionBarButton";

interface SelectionBarCloseProps
  extends Omit<
    SelectionBarButtonProps,
    "shape" | "tone" | "children" | "confirmLabel" | "doneLabel" | "failedLabel"
  > {
  "aria-label"?: string;
}

function SelectionBarClose({
  "aria-label": ariaLabel = "Clear selection",
  onClick,
  ...props
}: SelectionBarCloseProps & RefAttributes<HTMLButtonElement>) {
  const context = use(SelectionBarContext);
  const onClear = context?.onClear;
  return (
    <SelectionBarButton
      aria-keyshortcuts={onClear ? "Escape" : undefined}
      aria-label={ariaLabel}
      data-slot="selection-bar-close"
      onClick={onClick ?? (onClear ? () => onClear() : undefined)}
      shape="icon"
      {...props}
    >
      <XIcon />
    </SelectionBarButton>
  );
}

export type {
  SelectionBarButtonProps,
  SelectionBarCloseProps,
  SelectionBarProps,
};
export {
  SelectionBar,
  SelectionBarBullet,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarLink,
  SelectionBarSeparator,
  selectionBarButtonVariants,
};
