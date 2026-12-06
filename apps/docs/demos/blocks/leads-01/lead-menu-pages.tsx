"use client";

import { Button } from "@keystoneui/react/button";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@keystoneui/react/drawer";
import { useMediaQuery } from "@keystoneui/react/hooks";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { ChevronLeft as BackIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/**
 * Pages inside one popover, as Notion and Linear do their view menus: a root
 * list, and a page per item that slides in with a Back button. Kept in the
 * block for now; a Keystone part could take this shape once a second screen
 * needs it.
 */

/** A Command that sits flush inside the popover. */
export const FLUSH_COMMAND = "rounded-none bg-transparent p-0";
/** For rows that end in a summary or a chevron: hides Command's check. */
export const NO_CHECK = "[&>svg:last-child]:hidden";

/**
 * The dot Notion puts on a toolbar button while the view differs from how it
 * was saved. It sits at the top corner of the button's last word or count,
 * not the button's, so it reads as part of the label.
 */
export function ChangedDot({
  changed,
  children,
}: {
  changed: boolean;
  children: ReactNode;
}) {
  return (
    // In a narrow view the label is read but not shown, so the dot moves to the
    // button's corner: the button sets `relative` for it.
    <span className="@max-2xl/leads:static relative">
      {children}
      {changed ? (
        <>
          <span
            aria-hidden
            className="absolute -end-1.5 @max-2xl/leads:end-1 -top-0.5 @max-2xl/leads:top-1 size-1.5 rounded-full bg-warning"
          />
          <span className="sr-only">, not saved</span>
        </>
      ) : null}
    </span>
  );
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab inside a menu, as Notion's do: from the last control it wraps to
 * the first, and Shift+Tab the other way. Put it on the popup's onKeyDown.
 */
export function cycleTab(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab" || event.defaultPrevented) {
    return;
  }
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(TABBABLE),
  ].filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
  const first = items[0];
  const last = items.at(-1);
  if (!(first && last)) {
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey ? active === first : active === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** Below Tailwind's `sm` breakpoint, where the toolbar turns to icons. */
const PHONE = "(max-width: 39.999rem)";

/**
 * Where a toolbar menu opens: a popover under its button on a desktop, a
 * bottom sheet on a phone, where a 320px popover under a 32px button leaves
 * the thumb reaching across the screen. The pages inside are the same.
 */
export function MenuSurface({
  children,
  className,
  label,
  onOpenChange,
  onOpenChangeComplete,
  open,
  trigger,
  triggerContent,
}: {
  children: ReactNode;
  /** The popover's classes: its width. The sheet is always full width. */
  className: string;
  /** The sheet's name for screen readers; the popover is named by its button. */
  label: string;
  onOpenChange?: (open: boolean) => void;
  /**
   * After the open or close animation ends. Reset a menu's pages here, not
   * in onOpenChange, or it changes page while it is still fading out.
   */
  onOpenChangeComplete?: (open: boolean) => void;
  open?: boolean;
  trigger: ReactElement;
  triggerContent: ReactNode;
}) {
  // The server has no screen, so it renders the popover and a phone swaps in
  // the sheet as it hydrates. The trigger is the same either way, so nothing
  // visible moves.
  const phone = useMediaQuery(PHONE);
  if (phone) {
    return (
      <Drawer
        onOpenChange={onOpenChange}
        onOpenChangeComplete={onOpenChangeComplete}
        open={open}
      >
        <DrawerTrigger render={trigger}>{triggerContent}</DrawerTrigger>
        {/* Nothing takes focus as the sheet opens: a focused search would
            raise the keyboard over it before anyone asked to type. */}
        <DrawerContent initialFocus={false} onKeyDown={cycleTab}>
          <DrawerTitle className="sr-only">{label}</DrawerTitle>
          <div className="flex min-h-0 flex-col px-2 pt-2 pb-4">{children}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
      open={open}
    >
      <PopoverTrigger render={trigger}>{triggerContent}</PopoverTrigger>
      <PopoverContent align="end" className={className} onKeyDown={cycleTab}>
        {children}
      </PopoverContent>
    </Popover>
  );
}

/** A page stack: the root is `null`. */
export function useMenuPages<Page>() {
  const [stack, setStack] = useState<Page[]>([]);
  // +1 when a page opens, -1 when Back returns, so the slide has a side.
  const direction = useRef<1 | -1>(1);
  const push = useCallback((page: Page) => {
    direction.current = 1;
    setStack((current) => [...current, page]);
  }, []);
  const back = useCallback(() => {
    direction.current = -1;
    setStack((current) => current.slice(0, -1));
  }, []);
  const reset = useCallback(() => setStack([]), []);
  return {
    back,
    direction: direction.current,
    page: stack.at(-1) ?? null,
    push,
    reset,
  };
}

/** A CSS time token in ms. Browsers report "125ms" as ".125s". */
function toMs(value: string, fallback: number) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return value.trim().endsWith("ms") ? number : number * 1000;
}

/** The popover or sheet a menu page sits in, whose height follows the page. */
const SURFACE = '[data-slot="popover-content"], [data-slot="drawer-content"]';
const GROWING = "menu-page-height";

/**
 * Eases the surface from the old page's height to the new one's, on the
 * same tokens as the slide, instead of snapping. The surface clips while it
 * grows, and remembers the new height when it is done.
 */
function growSurface(
  surface: HTMLElement | null,
  timing: KeyframeAnimationOptions,
  settled: { current: number | null }
) {
  if (!surface) {
    return;
  }
  // Already growing: carry on from where it is now, not from where it began.
  const growing = surface.getAnimations().find((a) => a.id === GROWING);
  const from = growing
    ? surface.getBoundingClientRect().height
    : settled.current;
  growing?.cancel();
  const to = surface.offsetHeight;
  if (from === null || Math.abs(to - from) <= 1) {
    return;
  }
  const overflow = surface.style.overflow;
  surface.style.overflow = "hidden";
  const animation = surface.animate(
    [{ height: `${from}px` }, { height: `${to}px` }],
    timing
  );
  animation.id = GROWING;
  const done = () => {
    surface.style.overflow = overflow;
    settled.current = surface.offsetHeight;
  };
  animation.addEventListener("finish", done);
  animation.addEventListener("cancel", done);
}

/**
 * The row that opened a page is gone, and focus with it. Put it where the
 * keyboard works, in this order: the page's search, its list (where the
 * arrow keys move and Enter picks), or its first field. A page that wants
 * its field first, such as a new view's name, autofocuses it. On a touch
 * screen a focused search would raise the keyboard over the sheet before
 * anyone asked to type, so the list takes focus there.
 */
function focusPage(node: HTMLElement) {
  if (node.contains(document.activeElement)) {
    return;
  }
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const order = touch
    ? ["[cmdk-list]"]
    : ["[cmdk-input]", "[cmdk-list]", "input:not([type=hidden])"];
  const target = order
    .map((selector) => node.querySelector<HTMLElement>(selector))
    .find(Boolean);
  target?.focus({ preventScroll: true });
}

/**
 * Stops a page's slide, and its surface's growth, if one is still running.
 * Returns whether anything was.
 */
function stopMotion(node: HTMLElement) {
  const running = [
    ...node.getAnimations(),
    ...(node
      .closest<HTMLElement>(SURFACE)
      ?.getAnimations()
      .filter((animation) => animation.id === GROWING) ?? []),
  ];
  for (const animation of running) {
    animation.cancel();
  }
  return running.length > 0;
}

/**
 * Slides its content in from the side it came from whenever `pageKey`
 * changes, on the motion tokens. Under reduced motion the page appears in
 * place: script-run motion is out of reach of the stylesheet's
 * reduced-motion rule, so it checks the preference itself.
 */
export function MenuPage({
  children,
  direction,
  pageKey,
}: {
  children: ReactNode;
  direction: 1 | -1;
  pageKey: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  // Whether the last press inside the menu was a key. A page opened from the
  // keyboard appears at once: keyboard navigation is repeated too often to
  // wait on motion.
  const byKeyboard = useRef(false);
  // The surface's height as it last settled, so a page change knows where
  // it is growing from: the new page is already laid out when the effect
  // below runs, and the observer has not reported it yet.
  const settled = useRef<number | null>(null);
  useEffect(() => {
    const surface = ref.current?.closest<HTMLElement>(SURFACE);
    if (!surface) {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (!surface.getAnimations().some((a) => a.id === GROWING)) {
        settled.current = surface.offsetHeight;
      }
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const onKey = () => {
      byKeyboard.current = true;
    };
    const onPointer = () => {
      byKeyboard.current = false;
    };
    node.addEventListener("keydown", onKey, true);
    node.addEventListener("pointerdown", onPointer, true);
    return () => {
      node.removeEventListener("keydown", onKey, true);
      node.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per page
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    focusPage(node);
    if (first.current) {
      first.current = false;
      return;
    }
    // A slide still running means pages are changing faster than it plays:
    // stop it and show this page as it is, rather than flash back to
    // transparent and start again.
    if (stopMotion(node)) {
      return;
    }
    if (
      // biome-ignore lint/suspicious/noUnnecessaryConditions: the key and pointer listeners above set it
      byKeyboard.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const tokens = getComputedStyle(node);
    const timing = {
      duration: toMs(tokens.getPropertyValue("--duration-fast"), 125),
      easing:
        tokens.getPropertyValue("--ease-ks-out").trim() ||
        "cubic-bezier(0.23, 1, 0.32, 1)",
    };
    // Forward is toward the inline end, so the sign flips right to left.
    const side = tokens.direction === "rtl" ? -direction : direction;
    node.animate(
      [
        { opacity: 0, translate: `${side * 12}px 0` },
        { opacity: 1, translate: "0 0" },
      ],
      timing
    );
    growSurface(node.closest<HTMLElement>(SURFACE), timing, settled);
  }, [pageKey]);
  return (
    <div className="flex min-h-0 flex-col" ref={ref}>
      {children}
    </div>
  );
}

/**
 * A page's header: Back, the title, and room for the page's own controls
 * (an operator picker, a remove button) at the end.
 */
export function MenuPageHeader({
  children,
  onBack,
  title,
}: {
  children?: ReactNode;
  onBack: () => void;
  title: ReactNode;
}) {
  return (
    // admin-01's filter header: no divider, the label muted and the
    // operator beside it in bold, the actions at the end. 32px, the height
    // of the rows under it.
    <div className="flex h-8 shrink-0 items-center gap-1 pe-0.5">
      <Button
        aria-label="Back"
        className="text-muted-foreground"
        onClick={onBack}
        size="icon-xs"
        variant="ghost"
      >
        <BackIcon aria-hidden />
      </Button>
      <span className="min-w-0 truncate text-muted-foreground text-sm">
        {title}
      </span>
      {children}
    </div>
  );
}
