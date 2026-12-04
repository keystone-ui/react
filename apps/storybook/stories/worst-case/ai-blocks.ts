import { expect, userEvent } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  expectNotClipped,
  expectReadableEllipsis,
  visibleText,
} from "./readable";

/**
 * Shared checks for the AI blocks' worst-case stories (Trace rows, chat and
 * agent screens). Read layout only, except `openAllRows`, which clicks.
 */

/** A value nobody should ever read on screen. */
const RAW_VALUE = /undefined|NaN|\bnull\b|\[object Object\]/;

const flat = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, " ").trim();

/** No raw `undefined`, `NaN` or `null` in the text or accessible names. */
export async function expectNoRawValues(root: HTMLElement): Promise<void> {
  await expect(root.textContent ?? "").not.toMatch(RAW_VALUE);
  const labels = [...root.querySelectorAll("[aria-label], [title]")].flatMap(
    (element) => [
      element.getAttribute("aria-label") ?? "",
      element.getAttribute("title") ?? "",
    ]
  );
  await expect(labels.filter((label) => RAW_VALUE.test(label))).toEqual([]);
}

/**
 * Every Trace title's `title` is the whole line as it shows, not just the
 * words before an element child ("Thought for" of "Thought for 12s").
 */
export async function expectFullTitles(root: HTMLElement): Promise<void> {
  await expect(
    [...root.querySelectorAll<HTMLElement>('[data-slot="trace-title"]')]
      .filter(
        (title) =>
          flat(visibleText(title)) &&
          flat(title.title) !== flat(visibleText(title))
      )
      .map(
        (title) => `"${flat(visibleText(title))}" has title "${title.title}"`
      )
  ).toEqual([]);
}

/**
 * Resolves once every finite, time-based animation and transition under
 * `root` has finished. A running row shimmers forever, so infinite ones are
 * left out (`animationsFinished` would wait for them), and so are
 * scroll-driven ones, such as a scroller's edge fade, which finish only when
 * the scroller reaches its end.
 */
export async function motionSettled(root: Element): Promise<void> {
  await Promise.all(
    root
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation.timeline === document.timeline &&
          animation.effect?.getComputedTiming().iterations !==
            Number.POSITIVE_INFINITY
      )
      .map((animation) => animation.finished.catch(() => undefined))
  );
}

/** Opens every closed Trace row, outer rows first, until none is left. */
export async function openAllRows(root: HTMLElement): Promise<void> {
  for (let pass = 0; pass < 20; pass++) {
    const closed = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="trace-collapsible-trigger"][aria-expanded="false"]'
      ),
    ].filter((trigger) => trigger.checkVisibility());
    if (closed.length === 0) {
      break;
    }
    for (const trigger of closed) {
      // biome-ignore lint/performance/noAwaitInLoops: one row at a time
      await userEvent.click(trigger);
    }
    await motionSettled(root);
  }
  await layoutSettled();
  await motionSettled(root);
}

/**
 * What `expectNotClipped` measures here, leaving out:
 * - visually hidden text (`sr-only`, and Base UI's own hidden spans, such as
 *   Progress's), which sits where its text would run and is clipped on
 *   purpose;
 * - parts inside a Trace title or description, which cut with an ellipsis
 *   and a `title` (`expectReadableEllipsis` checks those).
 */
const CLIP_CHECKED = [
  ":not(.sr-only)",
  ':not([style*="clip-path: inset(50%)"])',
  ":not([data-slot=trace-title] *)",
  ":not([data-slot=trace-description] *)",
].join("");

/**
 * Everything a worst-case AI block must hold at its width. `knownClipped`
 * leaves out a part clipped by a component outside the block, written up for
 * that component's owner; drop it once the component is fixed.
 */
export async function expectBlockHolds(
  root: HTMLElement,
  { knownClipped }: { knownClipped?: string } = {}
): Promise<void> {
  await layoutSettled();
  await motionSettled(root);
  await expectNoRawValues(root);
  await expectFullTitles(root);
  expectReadableEllipsis(root);
  expectNotClipped(
    root,
    knownClipped ? `${CLIP_CHECKED}:not(${knownClipped})` : CLIP_CHECKED
  );
  expectNoOverflow(root, knownClipped ? { ignore: knownClipped } : undefined);
}

/**
 * React's duplicate-key warnings, caught while a story renders. Install with
 * `beforeEach: catchKeyWarnings`, then read `keyWarnings` in the play.
 */
export const keyWarnings: string[] = [];

export function catchKeyWarnings(): () => void {
  keyWarnings.length = 0;
  const original = console.error;
  console.error = (...args: unknown[]) => {
    const message = args.map(String).join(" ");
    if (message.includes("same key")) {
      keyWarnings.push(message);
    }
    original(...args);
  };
  return () => {
    console.error = original;
  };
}
