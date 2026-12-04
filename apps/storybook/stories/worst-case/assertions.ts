/**
 * Horizontal overflow checks for worst-case play tests.
 *
 * Two failures, both measured in the real browser:
 *
 * - **Own box**: an element's content reaches past its own box
 *   (`scrollWidth > clientWidth`, confirmed by a real descendant box or line
 *   of text past the edge, so an invisible hit-area pseudo-element does not
 *   count). A deliberate scroller (`overflow-x: auto | scroll`, and `<input>`,
 *   `<textarea>` and `<select>`, which scroll their own text) and an element
 *   that truncates with `text-overflow: ellipsis` are exempt.
 * - **Outside the root**: a descendant's box sticks out past the root's left
 *   or right edge. Descendants of a scroller or of any clipping box are not
 *   checked against the root, because they cannot paint outside it.
 *
 * Only the deepest own-box failure and the outermost box outside the root are
 * reported, so one cause gives one line, not a line per ancestor. Both checks
 * allow 1px for subpixel rounding.
 *
 * A Spinner (`[data-slot="spinner"]`) is always left out: it turns, and a
 * turned box is measured at its angle, up to √2 times as wide as the
 * spinner, so mid-turn it reads as overflow wherever it sits near an edge.
 *
 * What it does not see: popups portaled outside the root (check their popup
 * element with a second call), overflow on the inline-start side that stays
 * inside the root, and vertical clipping. `overflow-y: auto` alone makes the
 * browser compute `overflow-x: auto` too, so a vertical scroller counts as a
 * horizontal one.
 *
 * Reads layout only and never touches the DOM. Call it once the content has
 * settled (fonts, images, fallbacks): see `layoutSettled()`.
 */

export interface OverflowFailure {
  element: Element;
  kind: "own-box" | "outside-root";
  message: string;
}

export interface OverflowOptions {
  /**
   * A selector for elements to leave out with their subtree, such as a part
   * that clips on purpose. Say why at the call site. A Spinner is always
   * left out (see the module comment).
   */
  ignore?: string;
  /** Slack in CSS pixels for subpixel rounding. @default 1 */
  tolerance?: number;
}

interface Edges {
  left: number;
  right: number;
}

interface FoundBox {
  box: DOMRect;
  node: Node;
}

const SCROLLS = new Set(["auto", "scroll"]);
/** Form controls scroll their own text, with no children to measure. */
const NATIVE_SCROLLERS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
/** Attributes that identify an element in a failure message. */
const NAMING_ATTRIBUTES = ["data-slot", "data-testid", "data-worst-case-root"];

const round = (value: number) => Math.round(value * 10) / 10;

/** Text flattened and cut to 40 characters, for a failure message. */
function snippet(value: string | null): string {
  const flat = (value ?? "").replace(/\s+/g, " ").trim();
  const chars = Array.from(flat);
  return chars.length > 40 ? `${chars.slice(0, 39).join("")}…` : flat;
}

/** A short, readable name for a node in a failure message. */
function nameOf(node: Node, withText = true): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return `text "${snippet(node.textContent)}"`;
  }
  const element = node as Element;
  let name = element.tagName.toLowerCase();
  for (const attribute of NAMING_ATTRIBUTES) {
    const value = element.getAttribute(attribute);
    if (value) {
      name += `[${attribute}="${value}"]`;
    }
  }
  if (element.id) {
    name += `#${element.id}`;
  }
  const content = withText ? snippet(element.textContent) : "";
  return content ? `${name} "${content}"` : name;
}

/** `sr-only` and similar: a clipped 1px box whose content always overflows. */
function visuallyHidden(style: CSSStyleDeclaration, rect: DOMRect) {
  return (
    style.clipPath === "inset(50%)" ||
    style.clip === "rect(0px, 0px, 0px, 0px)" ||
    (rect.width <= 1 && rect.height <= 1 && style.overflowX !== "visible")
  );
}

/** A deliberate scroller, or an element that truncates with an ellipsis. */
function exempt(element: Element, style: CSSStyleDeclaration) {
  return (
    SCROLLS.has(style.overflowX) ||
    NATIVE_SCROLLERS.has(element.tagName) ||
    (style.textOverflow === "ellipsis" && style.overflowX !== "visible")
  );
}

const isPast = (box: DOMRect, edges: Edges, tolerance: number) =>
  box.width > 0 &&
  (box.right > edges.right + tolerance || box.left < edges.left - tolerance);

/** What every measurement shares: the slack and the elements left out. */
interface Scan {
  ignore?: string;
  tolerance: number;
}

/** Left out of every check: a turning box is measured at its angle. */
const TURNS = '[data-slot="spinner"]';

const ignored = (element: Element, scan: Scan) =>
  element.matches(TURNS) ||
  (scan.ignore !== undefined && element.matches(scan.ignore));

function textPast(node: Node, edges: Edges, scan: Scan) {
  if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) {
    return null;
  }
  const range = document.createRange();
  range.selectNodeContents(node);
  const box = range.getBoundingClientRect();
  return isPast(box, edges, scan.tolerance) ? { node, box } : null;
}

function elementPast(
  element: Element,
  edges: Edges,
  scan: Scan
): FoundBox | null {
  const style = getComputedStyle(element);
  if (ignored(element, scan) || style.display === "none") {
    return null;
  }
  if (style.display === "contents") {
    return boxPast(element, edges, scan);
  }
  const box = element.getBoundingClientRect();
  if (visuallyHidden(style, box)) {
    return null;
  }
  if (isPast(box, edges, scan.tolerance)) {
    return { node: element, box };
  }
  // A clipping box hides what overflows it, and an SVG's parts are drawing.
  if (style.overflowX !== "visible" || element instanceof SVGElement) {
    return null;
  }
  return boxPast(element, edges, scan);
}

/**
 * The first real box (an element, or a run of text) under `parent` that
 * reaches past `edges`, skipping what a nested clipping box hides and what
 * `scan.ignore` leaves out.
 */
function boxPast(parent: Element, edges: Edges, scan: Scan): FoundBox | null {
  for (const node of parent.childNodes) {
    const found =
      node instanceof Element
        ? elementPast(node, edges, scan)
        : textPast(node, edges, scan);
    if (found) {
      return found;
    }
  }
  return null;
}

function ownBoxFailure(
  element: Element,
  style: CSSStyleDeclaration,
  scan: Scan
): OverflowFailure | null {
  const { tolerance } = scan;
  if (
    !(element instanceof HTMLElement) ||
    style.display === "inline" ||
    exempt(element, style) ||
    element.scrollWidth - element.clientWidth <= tolerance
  ) {
    return null;
  }
  const left = element.getBoundingClientRect().left + element.clientLeft;
  const edges = { left, right: left + element.clientWidth };
  const found = boxPast(element, edges, scan);
  if (!found) {
    return null;
  }
  const pastRight = found.box.right - edges.right;
  const side = pastRight > tolerance ? "right" : "left";
  const by = side === "right" ? pastRight : edges.left - found.box.left;
  return {
    kind: "own-box",
    element,
    message: `${nameOf(element)} overflows its own box: scrollWidth ${element.scrollWidth} > clientWidth ${element.clientWidth}; ${nameOf(found.node)} reaches ${round(by)}px past its ${side} edge`,
  };
}

function outsideFailure(
  element: Element,
  rect: DOMRect,
  rootRect: DOMRect,
  tolerance: number
): OverflowFailure | null {
  const pastRight = rect.right - rootRect.right;
  const pastLeft = rootRect.left - rect.left;
  if (rect.width <= 0 || (pastRight <= tolerance && pastLeft <= tolerance)) {
    return null;
  }
  const side = pastRight > tolerance ? "right" : "left";
  const by = side === "right" ? pastRight : pastLeft;
  return {
    kind: "outside-root",
    element,
    message: `${nameOf(element)} sticks out ${round(by)}px past the root's ${side} edge (root ${round(rootRect.left)}–${round(rootRect.right)}px, element ${round(rect.left)}–${round(rect.right)}px)`,
  };
}

/** Drops each failure whose element contains (or, if `outer`, sits in) another's. */
function oneLinePerCause(failures: OverflowFailure[], outer: boolean) {
  return failures.filter(
    (failure) =>
      !failures.some(
        (other) =>
          other !== failure &&
          (outer
            ? other.element.contains(failure.element)
            : failure.element.contains(other.element))
      )
  );
}

interface Walk extends Scan {
  outside: OverflowFailure[];
  ownBox: OverflowFailure[];
  rootRect: DOMRect;
}

/** Checks every element under `parent`; `clipped` once inside a clipping box. */
function walk(parent: Element, clipped: boolean, state: Walk) {
  for (const child of parent.children) {
    if (ignored(child, state)) {
      continue;
    }
    const style = getComputedStyle(child);
    if (style.display === "contents") {
      walk(child, clipped, state);
      continue;
    }
    const rect = child.getBoundingClientRect();
    if (style.display === "none" || visuallyHidden(style, rect)) {
      continue;
    }
    const outside =
      !clipped && outsideFailure(child, rect, state.rootRect, state.tolerance);
    if (outside) {
      state.outside.push(outside);
    }
    // An SVG's parts are drawing, and a form field has no light children.
    if (child instanceof SVGElement || NATIVE_SCROLLERS.has(child.tagName)) {
      continue;
    }
    const ownBox = ownBoxFailure(child, style, state);
    if (ownBox) {
      state.ownBox.push(ownBox);
    }
    walk(child, clipped || style.overflowX !== "visible", state);
  }
}

/** Every overflow under `root`, deepest causes first. Never throws. */
export function findOverflow(
  root: HTMLElement,
  options: OverflowOptions = {}
): OverflowFailure[] {
  const state: Walk = {
    ignore: options.ignore,
    outside: [],
    ownBox: [],
    rootRect: root.getBoundingClientRect(),
    tolerance: options.tolerance ?? 1,
  };
  const rootFailure = ownBoxFailure(root, getComputedStyle(root), state);
  if (rootFailure) {
    state.ownBox.push(rootFailure);
  }
  walk(root, false, state);

  const deepest = oneLinePerCause(state.ownBox, false);
  const outermost = oneLinePerCause(state.outside, true);
  // A box outside the root also overflows the root itself; the line naming
  // the box says more, so the root's own line is dropped.
  const own =
    outermost.length > 0
      ? deepest.filter((failure) => failure.element !== root)
      : deepest;
  return [...own, ...outermost];
}

/**
 * Throws, listing every element that failed, when anything under `root`
 * overflows horizontally. See the module comment for what counts.
 */
export function expectNoOverflow(
  root: HTMLElement,
  options: OverflowOptions = {}
): void {
  const failures = findOverflow(root, options);
  if (failures.length === 0) {
    return;
  }
  const lines = failures.map((failure) => `  - ${failure.message}`);
  throw new Error(
    `expectNoOverflow: ${failures.length} overflow(s) in ${nameOf(root, false)}\n${lines.join("\n")}`
  );
}

/** Resolves once web fonts have loaded and two frames have painted. */
export async function layoutSettled(): Promise<void> {
  await document.fonts.ready;
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}
