"use client";

import { Button } from "@keystoneui/react/button";
import { ChevronLeft as BackIcon } from "lucide-react";
import {
  type KeyboardEvent,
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

/** A Command that sits flush inside the popover, at the compact size. */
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
    <span className="relative">
      {children}
      {changed ? (
        <>
          <span
            aria-hidden
            className="absolute -end-1.5 -top-0.5 size-1.5 rounded-full bg-warning"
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

/**
 * Slides its content in from the side it came from whenever `pageKey`
 * changes. The motion tokens drive it, so reduced motion (which shortens
 * every token) stops it too.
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
    // The row that opened this page is gone, and focus with it. Put it where
    // the keyboard works: the page's search, its first field, or its list,
    // where the arrow keys move and Enter picks.
    if (!node.contains(document.activeElement)) {
      node
        .querySelector<HTMLElement>(
          "[cmdk-input], input:not([type=hidden]), [cmdk-list]"
        )
        ?.focus({ preventScroll: true });
    }
    if (first.current) {
      first.current = false;
      return;
    }
    // A slide still running means pages are changing faster than it plays:
    // stop it and show this page as it is, rather than flash back to
    // transparent and start again.
    const running = node.getAnimations();
    if (running.length > 0) {
      for (const animation of running) {
        animation.cancel();
      }
      return;
    }
    // biome-ignore lint/suspicious/noUnnecessaryConditions: the key and pointer listeners above set it
    if (byKeyboard.current) {
      return;
    }
    const tokens = getComputedStyle(node);
    node.animate(
      [
        { opacity: 0, translate: `${direction * 12}px 0` },
        { opacity: 1, translate: "0 0" },
      ],
      {
        duration: toMs(tokens.getPropertyValue("--duration-fast"), 150),
        easing:
          tokens.getPropertyValue("--ease-ks-out").trim() ||
          "cubic-bezier(0.23, 1, 0.32, 1)",
      }
    );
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
    // operator beside it in bold, the actions at the end.
    <div className="flex h-9 shrink-0 items-center gap-1 pe-0.5">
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
