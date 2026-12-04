/**
 * Checks that `expectNoOverflow` cannot make, for worst-case play tests.
 *
 * `expectNoOverflow` measures horizontal overflow only: it passes an
 * ellipsis, a vertical scroller, and text that spills out of a fixed-height
 * row onto the next one. These helpers cover those:
 *
 * - `findSpills(container)`: a part, or a run of text, that reaches past
 *   the container's box on any side (a two-line label in a 32px row, a
 *   chevron cut off by its button). Boxes inside a nested clipping or
 *   ellipsizing element are measured by that element instead.
 * - `findUnreadableEllipses(root)`: an element that is actually cut with an
 *   ellipsis, with no `title` (on it or an ancestor) holding its full text.
 * - `expectInViewport(el)`: a popup that fits the viewport, or scrolls.
 *
 * Like `assertions.ts`, these read layout only and never touch the DOM.
 */

const TOLERANCE = 1;

interface Box {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

const round = (value: number) => Math.round(value * 10) / 10;

function snippet(value: string | null): string {
  const flat = (value ?? "").replace(/\s+/g, " ").trim();
  const chars = Array.from(flat);
  return chars.length > 40 ? `${chars.slice(0, 39).join("")}…` : flat;
}

function nameOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return `text "${snippet(node.textContent)}"`;
  }
  const element = node as Element;
  const slot = element.getAttribute("data-slot");
  const testId = element.getAttribute("data-testid");
  let name = element.tagName.toLowerCase();
  if (slot) {
    name += `[data-slot="${slot}"]`;
  }
  if (testId) {
    name += `[data-testid="${testId}"]`;
  }
  const text = snippet(element.textContent);
  return text ? `${name} "${text}"` : name;
}

function outside(box: Box, edges: Box): string | null {
  const sides = [
    ["top", edges.top - box.top],
    ["bottom", box.bottom - edges.bottom],
    ["left", edges.left - box.left],
    ["right", box.right - edges.right],
  ] as const;
  const past = sides.filter(([, by]) => by > TOLERANCE);
  if (past.length === 0) {
    return null;
  }
  return past.map(([side, by]) => `${round(by)}px past its ${side}`).join(", ");
}

const hidden = (style: CSSStyleDeclaration, rect: DOMRect) =>
  style.display === "none" ||
  style.visibility === "hidden" ||
  style.clipPath === "inset(50%)" ||
  (rect.width <= 1 && rect.height <= 1);

/** A box that clips what it holds, so it is measured instead of its content. */
const clips = (style: CSSStyleDeclaration) =>
  style.overflowX !== "visible" || style.overflowY !== "visible";

function textSpill(node: Node, edges: Box, out: string[]) {
  if (!node.textContent?.trim()) {
    return;
  }
  const range = document.createRange();
  range.selectNodeContents(node);
  const past = outside(range.getBoundingClientRect(), edges);
  if (past) {
    out.push(`${nameOf(node)} reaches ${past} edge`);
  }
}

function elementSpill(element: Element, edges: Box, out: string[]) {
  const style = getComputedStyle(element);
  if (style.display === "contents") {
    collectSpills(element, edges, out);
    return;
  }
  const rect = element.getBoundingClientRect();
  if (hidden(style, rect) || style.position === "fixed") {
    return;
  }
  const past = outside(rect, edges);
  if (past) {
    out.push(`${nameOf(element)} reaches ${past} edge`);
    return;
  }
  if (!(clips(style) || element instanceof SVGElement)) {
    collectSpills(element, edges, out);
  }
}

function collectSpills(parent: Element, edges: Box, out: string[]) {
  for (const node of parent.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      textSpill(node, edges, out);
    } else if (node instanceof Element) {
      elementSpill(node, edges, out);
    }
  }
}

/**
 * Every part or run of text under `container` that reaches past its box, as
 * readable lines. Empty when everything stays inside.
 */
export function findSpills(container: Element): string[] {
  const out: string[] = [];
  // A container that scrolls an axis holds its overflow on purpose.
  const style = getComputedStyle(container);
  const rect = container.getBoundingClientRect();
  const scrollsY = /auto|scroll/.test(style.overflowY);
  const scrollsX = /auto|scroll/.test(style.overflowX);
  const edges = {
    top: scrollsY ? Number.NEGATIVE_INFINITY : rect.top,
    bottom: scrollsY ? Number.POSITIVE_INFINITY : rect.bottom,
    left: scrollsX ? Number.NEGATIVE_INFINITY : rect.left,
    right: scrollsX ? Number.POSITIVE_INFINITY : rect.right,
  };
  collectSpills(container, edges, out);
  return out.map((line) => `${nameOf(container)}: ${line}`);
}

/** Throws, naming every spill, when anything leaves any of `containers`. */
export function expectContained(containers: Iterable<Element>): void {
  const lines = [...containers].flatMap(findSpills);
  if (lines.length > 0) {
    throw new Error(
      `expectContained: ${lines.length} spill(s)\n${lines.map((l) => `  - ${l}`).join("\n")}`
    );
  }
}

const normalize = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, " ").trim();

/**
 * Every element under `root` (and `root` itself) that is cut with an
 * ellipsis right now, with no `title` on it or an ancestor that holds its
 * full text.
 */
export function findUnreadableEllipses(root: Element): string[] {
  const out: string[] = [];
  for (const element of [root, ...root.querySelectorAll("*")]) {
    if (!(element instanceof HTMLElement)) {
      continue;
    }
    const style = getComputedStyle(element);
    const cut =
      style.textOverflow === "ellipsis" &&
      style.overflowX !== "visible" &&
      element.scrollWidth - element.clientWidth > TOLERANCE;
    // A line clamp cuts the last line with an ellipsis too.
    const clamped =
      style.webkitLineClamp !== "none" &&
      style.webkitLineClamp !== "" &&
      element.scrollHeight - element.clientHeight > TOLERANCE;
    if (!(cut || clamped)) {
      continue;
    }
    const text = normalize(element.textContent);
    const titled = element.closest("[title]")?.getAttribute("title");
    if (!(text && normalize(titled).includes(text))) {
      out.push(
        `${nameOf(element)} is cut with an ellipsis and no title holds its text`
      );
    }
  }
  return out;
}

/** Throws when an ellipsis under `root` leaves its text unreadable. */
export function expectReadableEllipses(root: Element): void {
  const lines = findUnreadableEllipses(root);
  if (lines.length > 0) {
    throw new Error(
      `expectReadableEllipses: ${lines.length} unreadable\n${lines.map((l) => `  - ${l}`).join("\n")}`
    );
  }
}

/**
 * The element fits inside the viewport, or scrolls the part that does not:
 * a popup taller than the screen must not run off it with nothing to scroll.
 */
export function expectInViewport(element: Element): void {
  const rect = element.getBoundingClientRect();
  const viewport = {
    top: 0,
    left: 0,
    right: window.innerWidth,
    bottom: window.innerHeight,
  };
  const past = outside(rect, viewport);
  if (!past) {
    return;
  }
  const style = getComputedStyle(element);
  const scrolls =
    /auto|scroll/.test(style.overflowY) &&
    element.scrollHeight > element.clientHeight;
  if (scrolls && rect.top >= -TOLERANCE && rect.bottom <= viewport.bottom + 1) {
    return;
  }
  throw new Error(`expectInViewport: ${nameOf(element)} reaches ${past} edge`);
}

/** Vitest's tester page; absent when Storybook itself runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}

/** Vitest browser mode's default tester size, restored after each play. */
export const TESTER_VIEWPORT = { width: 414, height: 896 } as const;

/**
 * Runs `check` with the tester page resized to `width` × `height`, then puts
 * the default size back even when `check` throws. Popups and dialogs are
 * portaled to the page, so the frame's width does not reach them; the
 * viewport does. Outside Vitest it runs `check` at the current size.
 */
export async function atViewport(
  width: number,
  height: number,
  check: () => Promise<void>
): Promise<void> {
  const page = (globalThis as { __realPage?: RealPage }).__realPage;
  if (!page) {
    await check();
    return;
  }
  await page.viewport(width, height);
  try {
    await check();
  } finally {
    await page.viewport(TESTER_VIEWPORT.width, TESTER_VIEWPORT.height);
  }
}

/**
 * A native `<select>` draws its chosen option itself and clips it without an
 * ellipsis, so the overflow walk cannot see it. Measures the chosen text in
 * the select's own font against the room between its paddings (the right
 * padding holds the chevron).
 */
export function findClippedSelects(root: Element): string[] {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) {
    return [];
  }
  return [...root.querySelectorAll("select")].flatMap((select) => {
    const style = getComputedStyle(select);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const text = select.selectedOptions[0]?.text ?? "";
    const needed = context.measureText(text).width;
    const room =
      select.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    return needed > room + 1
      ? [`"${text}" needs ${Math.round(needed)}px in ${Math.round(room)}px`]
      : [];
  });
}

/** Throws, listing every native select whose chosen option is clipped. */
export function expectSelectValuesFit(root: Element): void {
  const lines = findClippedSelects(root);
  if (lines.length > 0) {
    throw new Error(
      `expectSelectValuesFit: ${lines.length} clipped\n${lines.map((line) => `  - ${line}`).join("\n")}`
    );
  }
}
