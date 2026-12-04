/**
 * Checks `expectNoOverflow` leaves out on purpose, for worst-case plays:
 *
 * - **A cut value must stay readable.** An element that truncates with
 *   `text-overflow: ellipsis` passes `expectNoOverflow`. When it really is
 *   cut, `expectReadableEllipsis` wants the full value in a `title` on it or
 *   on an ancestor inside the root, as FileUploadItemName does.
 * - **Clipping hides a spill.** A box under an `overflow: hidden` ancestor
 *   (a Collapsible panel, a Card) is never "outside the root", so
 *   `expectNotClipped` checks that each one fits inside every clipping
 *   ancestor up to the root.
 * - **Rows the play cannot see.** A deliberate scroller passes
 *   `expectNoOverflow`; `scrollsSideways` says whether one actually holds
 *   more than it shows.
 *
 * Read layout only and never touch the DOM. Call them once the content has
 * settled (`layoutSettled()` in `assertions.ts`).
 */

const flat = (value: string | null) =>
  (value ?? "").replace(/\s+/g, " ").trim();

/** Whether `element` truncates with an ellipsis and is really cut. */
export function isCut(element: Element, tolerance = 1): boolean {
  const style = getComputedStyle(element);
  return (
    style.textOverflow === "ellipsis" &&
    style.overflowX !== "visible" &&
    element.scrollWidth - element.clientWidth > tolerance
  );
}

/** Visible text: what a sighted reader would see, without sr-only spans. */
export function visibleText(element: Element): string {
  let text = "";
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent ?? "";
    } else if (node instanceof HTMLElement) {
      const style = getComputedStyle(node);
      const hidden =
        style.display === "none" ||
        style.clipPath === "inset(50%)" ||
        style.clip === "rect(0px, 0px, 0px, 0px)";
      if (!hidden) {
        text += visibleText(node);
      }
    }
  }
  return text;
}

/**
 * Every element under `root` that is cut by an ellipsis and has no `title`
 * (on itself or an ancestor inside `root`) holding its full visible text.
 */
export function findUnreadableEllipsis(root: HTMLElement): string[] {
  const failures: string[] = [];
  for (const element of root.querySelectorAll("*")) {
    if (!isCut(element)) {
      continue;
    }
    const text = flat(visibleText(element));
    if (!text) {
      continue;
    }
    let holder: Element | null = element;
    let title: string | null = null;
    while (holder && root.contains(holder)) {
      title = holder.getAttribute("title");
      if (title !== null) {
        break;
      }
      holder = holder.parentElement;
    }
    if (title === null || !flat(title).includes(text)) {
      const slot = element.closest("[data-slot]")?.getAttribute("data-slot");
      failures.push(
        `${slot ?? element.tagName.toLowerCase()} "${text}" is cut with ${
          title === null ? "no title" : `title "${title}"`
        }`
      );
    }
  }
  return failures;
}

/** Throws, naming each cut value nobody can read in full. */
export function expectReadableEllipsis(root: HTMLElement): void {
  const failures = findUnreadableEllipsis(root);
  if (failures.length > 0) {
    throw new Error(
      `expectReadableEllipsis: ${failures.length} unreadable value(s)\n${failures
        .map((line) => `  - ${line}`)
        .join("\n")}`
    );
  }
}

const CLIPS = new Set(["hidden", "clip"]);
const SCROLLS = new Set(["auto", "scroll"]);

/**
 * Elements under `root` (matching `selector`, default every element) whose
 * box reaches past an ancestor inside `root` that clips it
 * (`overflow-x: hidden | clip`). Scrollers are not clippers: what they hide
 * can be scrolled to.
 */
export function findClipped(
  root: HTMLElement,
  selector = "*",
  tolerance = 1
): string[] {
  const failures: string[] = [];
  for (const element of root.querySelectorAll(selector)) {
    const box = element.getBoundingClientRect();
    if (box.width === 0 && box.height === 0) {
      continue;
    }
    let ancestor = element.parentElement;
    while (ancestor && ancestor !== root.parentElement) {
      const style = getComputedStyle(ancestor);
      // Inside a scroller, what reaches past it can be scrolled to; the
      // scroller's own box is checked when the loop reaches it.
      if (SCROLLS.has(style.overflowX)) {
        break;
      }
      if (CLIPS.has(style.overflowX) && style.textOverflow !== "ellipsis") {
        const clip = ancestor.getBoundingClientRect();
        const past = Math.max(box.right - clip.right, clip.left - box.left);
        if (past > tolerance) {
          const name = (node: Element) =>
            node.getAttribute("data-slot") ?? node.tagName.toLowerCase();
          failures.push(
            `${name(element)} "${flat(element.textContent).slice(0, 40)}" is clipped ${
              Math.round(past * 10) / 10
            }px by ${name(ancestor)}`
          );
          break;
        }
      }
      ancestor = ancestor.parentElement;
    }
  }
  return failures;
}

/** Throws, naming each element a clipping ancestor cuts off. */
export function expectNotClipped(root: HTMLElement, selector = "*"): void {
  const failures = findClipped(root, selector);
  if (failures.length > 0) {
    throw new Error(
      `expectNotClipped: ${failures.length} clipped element(s)\n${failures
        .map((line) => `  - ${line}`)
        .join("\n")}`
    );
  }
}

/** Whether a scroller holds more than it shows, sideways. */
export function scrollsSideways(element: Element, tolerance = 1): boolean {
  return element.scrollWidth - element.clientWidth > tolerance;
}
