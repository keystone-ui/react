"use client";

import { Toast } from "@base-ui/react/toast";
import {
  CircleCheck as CircleCheckIcon,
  Info as InfoIcon,
  LoaderCircle as Loader2Icon,
  OctagonX as OctagonXIcon,
  TriangleAlert as TriangleAlertIcon,
  X as XIcon,
} from "lucide-react";
import { type CSSProperties, isValidElement, type ReactNode } from "react";

import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

interface ToastAction {
  label: ReactNode;
  onClick: () => void;
}

interface ToastData {
  /** Secondary cancel/dismiss button */
  cancel?: ToastAction;
  /** Whether to show a close button on this specific toast */
  closeButton?: boolean;
  /** Whether the toast can be dismissed by swiping or clicking close */
  dismissible?: boolean;
  /** Custom render function for fully custom toasts */
  render?: (id: string) => ReactNode;
}

/** Behavior options — content lives on {@link ToastInput}. */
interface ToastOptions {
  /** Primary action button */
  action?: ToastAction;
  /** Secondary cancel/dismiss button */
  cancel?: ToastAction;
  /** Show a close button on this specific toast */
  closeButton?: boolean;
  /** Whether the toast can be swiped away or closed. @default true */
  dismissible?: boolean;
  /** Duration in ms before auto-dismiss. `Infinity` keeps the toast open. */
  duration?: number;
  /** Pass an existing toast ID to update it in-place */
  id?: string;
  /**
   * Called when the toast closes on its own: its `duration` ran out, or it
   * was swiped away or closed with Escape (Base UI reports no reason for
   * those, so they count as unattributed). Falls back to `onDismiss` when
   * unset.
   */
  onAutoClose?: () => void;
  /**
   * Called when the toast is closed by the close button, the `cancel` or
   * `action` button, or `toast.dismiss()`. Swipe and Escape are unattributed:
   * they call `onAutoClose` when it is set, `onDismiss` otherwise.
   */
  onDismiss?: () => void;
}

/** A toast's full payload: content plus behavior. */
interface ToastInput extends ToastOptions {
  /**
   * The toast message. This is the default content field — a bare
   * `toast("message")` fills it, matching Base UI.
   */
  description?: ReactNode;
  /** Emphasized line rendered above the description. Optional. */
  title?: ReactNode;
}

/** A `toast.promise` state: a bare message, or the same input `toast()` takes. */
type ToastPromiseState<T> =
  | ReactNode
  | ToastInput
  | ((arg: T) => ReactNode | ToastInput);

interface ToastPromiseOptions<T> {
  error: ToastPromiseState<Error>;
  loading: ReactNode | ToastInput;
  success: ToastPromiseState<T>;
}

/**
 * Two call forms:
 * - `toast("message")` — the message becomes the **description**, the muted
 *   single line. Base UI's own default-content rule.
 * - `toast({ title, description, ... })` — full control; `title` adds the
 *   emphasized line above.
 */
interface ToastFn {
  (input: ToastInput): string;
  (message: ReactNode, options?: ToastOptions): string;
}

// ---------------------------------------------------------------------------
// Global toast manager
// ---------------------------------------------------------------------------

const toastManager = Toast.createToastManager();

// ---------------------------------------------------------------------------
// Hold timers while the page is hidden
// ---------------------------------------------------------------------------

/**
 * Timeouts held back from toasts raised while the page is hidden, by id. The
 * value is the toast's own timeout; `undefined` means the Toaster's default.
 *
 * Base UI pauses timers when the window blurs, but it only listens once a
 * toast exists. So a toast raised in a background tab (a job that finishes
 * while the person is elsewhere) would run its timer and be gone before they
 * come back. Such a toast is added with no timer and gets its timeout back
 * when the page shows again.
 */
const heldTimeouts = new Map<string, number | undefined>();
let heldIdCount = 0;

function isPageHidden(): boolean {
  return (
    typeof document !== "undefined" && document.visibilityState === "hidden"
  );
}

function releaseHeldTimeouts(): void {
  if (isPageHidden()) {
    return;
  }
  document.removeEventListener("visibilitychange", releaseHeldTimeouts);
  const held = [...heldTimeouts];
  heldTimeouts.clear();
  for (const [id, timeout] of held) {
    // An own `timeout` key makes Base UI schedule the timer afresh, and
    // `undefined` falls back to the Toaster's default. A toast closed in the
    // meantime ignores the update.
    toastManager.update(id, { timeout });
  }
}

/** Strip the timer from a toast that would auto-close while the page is hidden. */
function holdWhileHidden<P extends { timeout?: number; type?: string }>(
  id: string,
  payload: P
): P {
  if (!isPageHidden() || payload.type === "loading" || payload.timeout === 0) {
    heldTimeouts.delete(id);
    return payload;
  }
  heldTimeouts.set(id, payload.timeout);
  // Adding the same listener twice is a no-op.
  document.addEventListener("visibilitychange", releaseHeldTimeouts);
  return { ...payload, timeout: 0 };
}

/** Add a toast, holding its timer if the page is hidden. */
function addToast<P extends { timeout?: number; type?: string }>(
  payload: P
): string {
  if (!isPageHidden()) {
    return toastManager.add(payload);
  }
  heldIdCount += 1;
  const id = `toast-held-${heldIdCount}`;
  return toastManager.add({ ...holdWhileHidden(id, payload), id });
}

/** Update a toast, holding its timer if the page is hidden. */
function updateToast<P extends { timeout?: number; type?: string }>(
  id: string,
  payload: P
): void {
  toastManager.update(id, holdWhileHidden(id, payload));
}

// ---------------------------------------------------------------------------
// Imperative toast API
// ---------------------------------------------------------------------------

const WHITESPACE_RE = /\s+/;

function nodeToText(n: ReactNode): string {
  if (typeof n === "string") {
    return n;
  }
  if (typeof n === "number") {
    return String(n);
  }
  return "";
}

/**
 * Content-length-aware timeout used when **updating** an existing toast (a new
 * toast takes the `Toaster`'s flat `duration`). A three-word toast dismisses
 * faster than a forty-word one: reading speed ≈ 250 WPM (~240 ms/word) plus a
 * grace window, clamped to [3000ms, 10000ms]. Explicit `duration` always wins.
 * Non-text nodes count as zero words, so an element-only toast lands on MIN.
 */
function readingTimeMs(nodes: ReactNode[]): number {
  const text = nodes.map(nodeToText).join(" ");
  const words = text.trim().split(WHITESPACE_RE).filter(Boolean).length;
  const MIN = 3000;
  const MAX = 10_000;
  const GRACE = 2000;
  const MS_PER_WORD = 240;
  return Math.min(MAX, Math.max(MIN, GRACE + words * MS_PER_WORD));
}

/**
 * Build the Base UI toast payload from our vocabulary (`duration` → `timeout`,
 * `action` → `actionProps`, `cancel`/`dismissible`/`closeButton` → `data`).
 */
/**
 * Depth of in-flight manual closes. Base UI's `onClose` carries no reason, but
 * `toastManager.close()` is synchronous end to end (emit -> provider ->
 * `store.closeToast` -> `toast.onClose`), so a counter raised around the call
 * attributes the close without tracking ids -- nothing to clean up afterwards,
 * and it covers `toast.dismiss()` closing every toast at once.
 */
let manualCloseDepth = 0;

/** Close a toast (or all of them) and attribute it to the user. */
function closeManually(id?: string): void {
  manualCloseDepth += 1;
  try {
    toastManager.close(id);
  } finally {
    manualCloseDepth -= 1;
  }
}

/**
 * Route Base UI's reason-less `onClose` to the right public callback: a manual
 * close calls `onDismiss`; anything else (timer, swipe, Escape) calls
 * `onAutoClose`, falling back to `onDismiss`.
 */
function closeHandler(
  onAutoClose: (() => void) | undefined,
  onDismiss: (() => void) | undefined
): (() => void) | undefined {
  if (!(onAutoClose || onDismiss)) {
    return undefined;
  }
  return () => {
    if (manualCloseDepth > 0) {
      onDismiss?.();
    } else {
      (onAutoClose ?? onDismiss)?.();
    }
  };
}

function toPayload(input: ToastInput, type?: string) {
  const {
    id,
    title,
    description,
    duration,
    action,
    cancel,
    dismissible = true,
    closeButton,
    onAutoClose,
    onDismiss,
  } = input;

  // Resolve timeout: loading toasts don't auto-dismiss by default.
  // When updating an existing toast (id provided), reset to a content-aware
  // timeout unless the caller set an explicit duration.
  let resolvedTimeout: number | undefined;
  if (duration === Number.POSITIVE_INFINITY) {
    resolvedTimeout = 0;
  } else if (duration != null) {
    resolvedTimeout = duration;
  } else if (type === "loading") {
    resolvedTimeout = 0;
  } else if (id != null) {
    resolvedTimeout = readingTimeMs([title, description]);
  }

  const payload = {
    title,
    description,
    type: type ?? "default",
    timeout: resolvedTimeout,
    onClose: closeHandler(onAutoClose, onDismiss),
    actionProps: action
      ? { children: action.label, onClick: action.onClick }
      : undefined,
    data: { cancel, dismissible, closeButton } satisfies ToastData,
  };

  return payload;
}

function createToast(input: ToastInput, type?: string): string {
  const payload = toPayload(input, type);

  if (input.id) {
    updateToast(input.id, payload);
    return input.id;
  }

  return addToast(payload);
}

// --- Main callable + attached methods ---

/**
 * Distinguishes `toast({ ... })` from `toast(message)`. Most `ReactNode`s are
 * objects too, so each kind has to be excluded explicitly: elements, portals
 * and other `$$typeof`-tagged nodes, iterables (arrays included), and
 * thenables (`Promise<ReactNode>`). Anything left is treated as our options
 * bag — which also means a typo'd key surfaces as a type error rather than
 * React's "Objects are not valid as a React child".
 *
 * Note: this relies on `ToastInput` sharing no keys with `ReactElement`
 * (`type`/`props`/`key`) — adding such a field would break overload
 * resolution for `toast(<El />)`.
 */
function isToastInput(value: unknown): value is ToastInput {
  return (
    typeof value === "object" &&
    value !== null &&
    !isValidElement(value) &&
    !("$$typeof" in value) &&
    !(Symbol.iterator in value) &&
    typeof (value as { then?: unknown }).then !== "function"
  );
}

function createToastFn(type?: string): ToastFn {
  return ((
    messageOrInput: ReactNode | ToastInput,
    options?: ToastOptions
  ): string =>
    createToast(
      isToastInput(messageOrInput)
        ? messageOrInput
        : { ...options, description: messageOrInput },
      type
    )) as ToastFn;
}

/**
 * Create a toast that tracks a promise through loading → success / error.
 *
 * Each state accepts whatever `toast()` accepts: a bare message becomes the
 * **description**, or pass `{ title, description, action, ... }` for the full
 * shape. States are normalized here rather than handed to Base UI raw, so our
 * vocabulary (`duration`, `action`, `cancel`) works the same as everywhere
 * else — and non-string nodes (`<Spinner />`) resolve correctly.
 *
 * The flow is Base UI's `promise` (a loading toast, updated to success or
 * error when the promise settles), run here so a toast that settles while the
 * page is hidden holds its timer like any other.
 */
function resolvePromiseState<A>(state: ToastPromiseState<A>, arg?: A) {
  const input =
    typeof state === "function"
      ? (state as (a: A) => ReactNode | ToastInput)(arg as A)
      : state;
  return toPayload(isToastInput(input) ? input : { description: input });
}

function promise<T>(
  value: Promise<T>,
  options: ToastPromiseOptions<T>
): Promise<T> {
  const id = addToast({
    ...resolvePromiseState(options.loading),
    type: "loading",
  });
  return value
    .then((result) => {
      updateToast(id, {
        ...resolvePromiseState(options.success, result),
        type: "success",
      });
      return result;
    })
    .catch((error: unknown) => {
      updateToast(id, {
        ...resolvePromiseState(options.error, error as Error),
        type: "error",
      });
      return Promise.reject(error);
    });
}

/**
 * Close and remove a toast by its ID. Called bare, closes every toast and
 * clears their timers (Base UI's `close(id?)`).
 */
function dismiss(id?: string): void {
  closeManually(id);
}

/** Create a fully custom toast with arbitrary JSX. */
function custom(
  render: (id: string) => ReactNode,
  options?: Pick<ToastOptions, "id" | "duration" | "dismissible">
): string {
  const { id, duration, dismissible = true } = options ?? {};

  const payload = {
    timeout: duration === Number.POSITIVE_INFINITY ? 0 : duration,
    data: { render, dismissible } satisfies ToastData,
  };

  if (id) {
    updateToast(id, payload);
    return id;
  }

  return addToast(payload);
}

/**
 * Imperative toast API — `toast("message")` for a single muted line, or
 * `toast({ title, description })` to add the emphasized line above it.
 */
const toast = Object.assign(createToastFn(), {
  custom,
  dismiss,
  error: createToastFn("error"),
  info: createToastFn("info"),
  loading: createToastFn("loading"),
  promise,
  success: createToastFn("success"),
  warning: createToastFn("warning"),
});

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const TOAST_ICONS: Record<string, ReactNode> = {
  success: <CircleCheckIcon className="size-4" />,
  info: <InfoIcon className="size-4" />,
  warning: <TriangleAlertIcon className="size-4" />,
  error: <OctagonXIcon className="size-4" />,
  loading: <Loader2Icon className="size-4 animate-spin" />,
};

// ---------------------------------------------------------------------------
// Semantic color classes (icon only — the title stays neutral)
// ---------------------------------------------------------------------------

const TYPE_CLASSES: Record<string, string> = {
  success: "[&_[data-slot=toast-icon]]:text-(--success-text,var(--success))",
  error: "[&_[data-slot=toast-icon]]:text-destructive",
  warning: "[&_[data-slot=toast-icon]]:text-(--warning-text,var(--warning))",
  info: "[&_[data-slot=toast-icon]]:text-info",
};

// ---------------------------------------------------------------------------
// Viewport position mapping
// ---------------------------------------------------------------------------

// Offsets, not margin + padding: the toasts are `absolute` inside the
// viewport, so padding never moved them, and a margin shifted the centred
// positions 16px off-centre. Each edge sits 1rem in, or clear of the device's
// safe area (notch, home indicator) when that is larger. Below `sm` the
// viewport spans the screen (see `Toaster`), so centring is `sm:`-only --
// an unprefixed half-width translate pushed phone toasts half off-screen.
const TOP = "top-[max(1rem,env(safe-area-inset-top))]";
const BOTTOM = "bottom-[max(1rem,env(safe-area-inset-bottom))]";
const LEFT = "left-[max(1rem,env(safe-area-inset-left))]";
const RIGHT = "right-[max(1rem,env(safe-area-inset-right))]";
const CENTER = "sm:left-1/2 sm:-translate-x-1/2";

const VIEWPORT_POSITION_CLASSES: Record<ToastPosition, string> = {
  "top-left": `${TOP} ${LEFT}`,
  "top-center": `${TOP} ${CENTER}`,
  "top-right": `${TOP} ${RIGHT}`,
  "bottom-left": `${BOTTOM} ${LEFT}`,
  "bottom-center": `${BOTTOM} ${CENTER}`,
  "bottom-right": `${BOTTOM} ${RIGHT}`,
};

type SwipeDirection = "up" | "down" | "left" | "right";

/**
 * The directions a toast can be swiped away in: toward the edge it is
 * anchored to vertically, plus the nearer side for a corner position.
 * Centred toasts have no nearer side, so they only swipe vertically.
 */
function getSwipeDirections(position: ToastPosition): SwipeDirection[] {
  const vertical: SwipeDirection = position.startsWith("top") ? "up" : "down";
  if (position.endsWith("-left")) {
    return [vertical, "left"];
  }
  if (position.endsWith("-right")) {
    return [vertical, "right"];
  }
  return [vertical];
}

// ---------------------------------------------------------------------------
// Toast stacking classes (matching Base UI Toast example verbatim)
// All stacking logic lives here as Tailwind utilities — no separate CSS file.
// ---------------------------------------------------------------------------

/** Position-independent stacking, animation, and transition classes. */
const TOAST_STACK_BASE = [
  // CSS custom properties for stacking math
  "[--gap:0.75rem]",
  "[--peek:0.75rem]",
  "[--scale:calc(max(0,1-(var(--toast-index)*0.1)))]",
  "[--shrink:calc(1-var(--scale))]",
  "[--height:var(--toast-frontmost-height,var(--toast-height))]",
  // Absolute stacking. The z-index here orders toasts *within* the viewport,
  // which is itself `z-(--z-toast,80)` and so a stacking context of its own --
  // these values never compete with the page's `--z-*` scale.
  "absolute w-full",
  "z-[calc(1000-var(--toast-index))]",
  // Height: match frontmost when collapsed, own height when expanded
  "h-[var(--height)]",
  "data-[expanded]:h-[var(--toast-height)]",
  // Transition. `height` stays a layout transition on purpose: the stack
  // clips each toast to the frontmost one's height, and a scale would
  // distort the content instead of revealing it.
  // The root moves through `transform:` itself (arbitrary values below), not
  // Tailwind's standalone `translate`/`scale`, so `transform` is the right
  // property to name here.
  "[transition:transform_var(--duration-drawer,400ms)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),opacity_var(--duration-drawer,400ms)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),height_var(--duration-fast,125ms)]",
  // Exit faster than the enter (0.6x): a leaving toast should get out of the way.
  "data-[ending-style]:[transition:transform_calc(var(--duration-drawer,400ms)*0.6)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),opacity_calc(var(--duration-drawer,400ms)*0.6)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),height_var(--duration-fast,125ms)]",
  // A swiped toast is already moving under the finger; finish it quickly.
  "data-[ending-style]:data-[swipe-direction]:[transition:transform_var(--duration-slow,250ms)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),opacity_var(--duration-slow,250ms)_var(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)),height_var(--duration-fast,125ms)]",
  "data-[swiping]:[transition:none]",
  // Invisible gap below for hover continuity between stacked toasts
  "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
  // Expanded: fan out using --offset-y (computed per-position below)
  "data-[expanded]:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]",
  // Fade on exit / exceed limit
  "data-[ending-style]:opacity-0",
  "data-[limited]:opacity-0",
  // The off-screen from-values below are movement, so they apply only
  // without a reduced-motion preference. With one, base.css fades the toast
  // in place over `--duration-fade` instead.
  // Swipe exit: down
  "motion-safe:data-[ending-style]:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
  "motion-safe:data-[expanded]:data-[ending-style]:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]",
  // Swipe exit: up
  "motion-safe:data-[ending-style]:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
  "motion-safe:data-[expanded]:data-[ending-style]:data-[swipe-direction=up]:[transform:translateY(calc(var(--toast-swipe-movement-y)-150%))]",
  // Swipe exit: left
  "motion-safe:data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
  "motion-safe:data-[expanded]:data-[ending-style]:data-[swipe-direction=left]:[transform:translateX(calc(var(--toast-swipe-movement-x)-150%))_translateY(var(--offset-y))]",
  // Swipe exit: right
  "motion-safe:data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
  "motion-safe:data-[expanded]:data-[ending-style]:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]",
];

/** Bottom position: anchor to bottom edge, peek upward. */
const TOAST_BOTTOM_CLASSES = [
  "[--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))]",
  "bottom-0 origin-bottom",
  "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))]",
  "motion-safe:data-[starting-style]:[transform:translateY(150%)]",
  "motion-safe:[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]",
];

/** Top position: anchor to top edge, peek downward. */
const TOAST_TOP_CLASSES = [
  "[--offset-y:calc(var(--toast-offset-y)+calc(var(--toast-index)*var(--gap))+var(--toast-swipe-movement-y))]",
  "top-0 origin-top",
  "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+(var(--toast-index)*var(--peek))+(var(--shrink)*var(--height))))_scale(var(--scale))]",
  "motion-safe:data-[starting-style]:[transform:translateY(-150%)]",
  "motion-safe:[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(-150%)]",
];

/**
 * 44px-tall tap target for the 28px action/cancel buttons (28 + 2x8). The
 * horizontal extension stays under half the 6px gap so neighbours' targets
 * never overlap.
 */
const TOAST_BUTTON_TAP_AREA =
  "after:absolute after:-inset-x-0.5 after:-inset-y-2 after:content-['']";

/**
 * Button's touch contract for the toast's own buttons: no double-tap zoom
 * delay, no text selection on a long press, and the press shows the hover
 * tone (each `hover:` has an `active:` twin) in place of the browser's grey
 * tap flash.
 */
const TOAST_BUTTON_TOUCH =
  "touch-manipulation select-none [-webkit-tap-highlight-color:transparent]";

/** Content classes: height clipping for varying heights + behind/expanded opacity. */
const TOAST_CONTENT_CLASSES = [
  "h-full overflow-hidden",
  "transition-opacity duration-(--duration-slow,250ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
  "data-[behind]:pointer-events-none data-[behind]:opacity-0",
  "data-[expanded]:pointer-events-auto data-[expanded]:opacity-100",
];

// ---------------------------------------------------------------------------
// ToastList (internal — rendered inside Toast.Provider)
// ---------------------------------------------------------------------------

function ToastList({
  closeButton,
  position,
}: {
  closeButton?: boolean;
  position: ToastPosition;
}) {
  const { toasts } = Toast.useToastManager();

  return toasts.map((t) => (
    <ToastItem
      closeButton={closeButton}
      key={t.id}
      position={position}
      toast={t}
    />
  ));
}

// ---------------------------------------------------------------------------
// ToastItem (internal)
// ---------------------------------------------------------------------------

function ToastItem({
  toast: t,
  closeButton: globalCloseButton,
  position,
}: {
  toast: ReturnType<typeof Toast.useToastManager>["toasts"][number];
  closeButton?: boolean;
  position: ToastPosition;
}) {
  const data = (t.data ?? {}) as ToastData;
  const positionClasses = position.startsWith("top")
    ? TOAST_TOP_CLASSES
    : TOAST_BOTTOM_CLASSES;
  const swipeDirections =
    data.dismissible === false ? [] : getSwipeDirections(position);

  // ---- Custom render ----
  if (data.render) {
    return (
      <Toast.Root
        className={cn(
          TOAST_STACK_BASE,
          positionClasses,
          "pointer-events-auto select-none"
        )}
        swipeDirection={swipeDirections}
        toast={t}
      >
        <Toast.Content className={cn(TOAST_CONTENT_CLASSES)}>
          {data.render(t.id)}
        </Toast.Content>
      </Toast.Root>
    );
  }

  // ---- Standard render ----
  const icon = t.type && t.type !== "default" ? TOAST_ICONS[t.type] : undefined;
  const typeClass = t.type ? TYPE_CLASSES[t.type] : undefined;
  const showCloseButton = data.closeButton ?? globalCloseButton ?? true;
  // Base UI renders the root as role="dialog"/"alertdialog" and names it via
  // `aria-labelledby` -> the title. A description-only toast registers no
  // title, so name it from the description text instead.
  const ariaLabel =
    t.title == null ? nodeToText(t.description) || undefined : undefined;
  const isDismissible = data.dismissible !== false;

  return (
    <Toast.Root
      className={cn(
        // Stacking & animation (from Base UI example)
        TOAST_STACK_BASE,
        positionClasses,
        // Layout
        "pointer-events-auto",
        // Appearance
        // No `bg-clip-padding`: the border tokens are semi-transparent, so
        // clipping the background to the padding box makes the border
        // composite over whatever is *behind* the toast. Stacked toasts
        // underlap each other, so the top edge would render against the
        // neighbouring card instead of the toast's own surface and wash out.
        // Painting the background under the border keeps all four edges
        // identical regardless of backdrop.
        "select-none rounded-lg border border-border bg-popover text-popover-foreground shadow-lg",
        // A size container: a narrow toast moves its actions to a row of
        // their own (see toast-actions). The root's width is set by the
        // viewport, never by its content, so containment costs nothing.
        "@container/toast",
        // Semantic type colors
        typeClass
      )}
      aria-label={ariaLabel}
      data-slot="toast"
      swipeDirection={swipeDirections}
      toast={t}
    >
      <Toast.Content
        className={cn(
          // Stacking: height clipping + behind/expanded opacity
          TOAST_CONTENT_CLASSES,
          // Top-aligned, so the icon and close button stay on the first line of
          // a long description. The icon and text are nudged down to centre
          // that first line on the 28px buttons, so a one-line toast still
          // reads as centred.
          "flex w-full flex-wrap items-start gap-2 p-3"
        )}
        data-slot="toast-content"
      >
        {icon && (
          <div className="mt-1.5 shrink-0" data-slot="toast-icon">
            {icon}
          </div>
        )}

        <div
          className="mt-1 flex min-w-0 flex-1 flex-col gap-0.5"
          data-slot="toast-text"
        >
          {t.title != null && (
            <Toast.Title
              className="wrap-anywhere font-medium text-sm leading-snug"
              data-slot="toast-title"
            />
          )}
          {t.description != null && (
            <Toast.Description
              className="wrap-anywhere text-muted-foreground text-sm leading-snug"
              data-slot="toast-description"
            />
          )}
        </div>

        {/* Action buttons */}
        {(t.actionProps || data.cancel) && (
          <div
            className={cn(
              "flex shrink-0 items-center gap-1.5",
              // Under 22rem (a phone, 200% text) the actions take a row of
              // their own at the end, after the close button, so the text
              // keeps the width instead of a few letters per line.
              "@max-[22rem]/toast:order-last @max-[22rem]/toast:basis-full @max-[22rem]/toast:justify-end"
            )}
            data-slot="toast-actions"
          >
            {data.cancel && (
              <button
                className={cn(
                  "relative inline-flex h-7 cursor-pointer items-center justify-center rounded-md px-2.5 font-medium text-muted-foreground text-xs transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:bg-accent active:text-accent-foreground",
                  TOAST_BUTTON_TAP_AREA,
                  TOAST_BUTTON_TOUCH
                )}
                data-slot="toast-cancel"
                onClick={() => {
                  data.cancel?.onClick?.();
                  closeManually(t.id);
                }}
                type="button"
              >
                {data.cancel.label}
              </button>
            )}
            {t.actionProps && (
              <Toast.Action
                className={cn(
                  "relative inline-flex h-7 cursor-pointer items-center justify-center rounded-md border border-border bg-background px-2.5 font-medium text-xs transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:bg-accent active:text-accent-foreground",
                  TOAST_BUTTON_TAP_AREA,
                  TOAST_BUTTON_TOUCH
                )}
                data-slot="toast-action"
                // Runs after the caller's `action.onClick` (Base UI calls the
                // rightmost handler first), then closes like `cancel` does.
                onClick={() => closeManually(t.id)}
              />
            )}
          </div>
        )}

        {/* Close button — inline at the end of the content row */}
        {showCloseButton && isDismissible && (
          <Toast.Close
            aria-label="Close"
            className={cn(
              // Inline at the end of the first line
              "relative shrink-0",
              // 28×28 ghost icon button
              "inline-flex size-7 cursor-pointer items-center justify-center rounded-md p-0",
              "text-muted-foreground transition-colors duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) hover:bg-accent hover:text-foreground active:bg-accent active:text-foreground",
              TOAST_BUTTON_TOUCH,
              // 44px tap target via invisible pseudo (28 + 2×8). `after:` is free
              // here — the root's `after:` hover strip is a different element.
              "after:absolute after:-inset-2 after:content-['']",
              // Focus ring matching Button
              "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
            )}
            data-slot="toast-close"
            // Ours runs before Base UI's own close (rightmost handler first),
            // so the close is attributed to the user; Base UI's then no-ops.
            onClick={() => closeManually(t.id)}
          >
            <XIcon className="size-4" />
          </Toast.Close>
        )}
      </Toast.Content>
    </Toast.Root>
  );
}

// ---------------------------------------------------------------------------
// Toaster
// ---------------------------------------------------------------------------

export interface ToasterProps {
  /** Additional CSS class for the viewport container */
  className?: string;
  /** Show a close (×) button on every toast. @default true */
  closeButton?: boolean;
  /** Default auto-dismiss timeout in ms. @default 5000 */
  duration?: number;
  /** Maximum number of visible toasts. @default 3 */
  limit?: number;
  /** Where toasts appear on screen. @default "bottom-right" */
  position?: ToastPosition;
}

function Toaster({
  position = "bottom-right",
  duration = 5000,
  limit = 3,
  closeButton = true,
  className,
}: ToasterProps) {
  const isTop = position.startsWith("top");

  return (
    <Toast.Provider
      limit={limit}
      timeout={duration}
      toastManager={toastManager}
    >
      <Toast.Portal>
        <Toast.Viewport
          className={cn(
            "fixed z-(--z-toast,80) outline-none",
            // Width: fixed from `sm` up; below it, span the screen with a
            // 0.5rem gutter (or the safe-area inset, when larger)
            "w-(--width) max-sm:right-[max(0.5rem,env(safe-area-inset-right))] max-sm:left-[max(0.5rem,env(safe-area-inset-left))] max-sm:w-auto",
            // Position-specific edge offsets (safe-area aware)
            VIEWPORT_POSITION_CLASSES[position],
            className
          )}
          data-position={isTop ? "top" : "bottom"}
          data-slot="toaster"
          style={{ "--width": "356px" } as CSSProperties}
        >
          <ToastList closeButton={closeButton} position={position} />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

Toaster.displayName = "Toaster";

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

export type {
  ToastAction,
  ToastData,
  ToastInput,
  ToastOptions,
  ToastPosition,
  ToastPromiseOptions,
};
export { getSwipeDirections, Toaster, toast };
