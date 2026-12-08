/**
 * Geometry checks that `expectNoOverflow` does not make: text painted under
 * a control that sits beside it (an absolute action, a corner close button,
 * a title that grew over a row's actions), and a portaled popup that no
 * longer fits the viewport.
 *
 * Like `assertions.ts`, these read layout only and never touch the DOM, so
 * call them once the content has settled (`layoutSettled()`), never inside a
 * `waitFor`.
 */

/** `rect` cut to the boxes of the clipping ancestors of `node`, up to `top`. */
function clipped(rect: DOMRect, node: Node, top: Element): DOMRect | null {
  let { left, right, top: y0, bottom: y1 } = rect;
  for (
    let el = node.parentElement;
    el && (el === top || top.contains(el));
    el = el.parentElement
  ) {
    if (getComputedStyle(el).overflowX !== "visible") {
      const box = el.getBoundingClientRect();
      left = Math.max(left, box.left);
      right = Math.min(right, box.right);
      y0 = Math.max(y0, box.top);
      y1 = Math.min(y1, box.bottom);
    }
  }
  return right > left && y1 > y0
    ? new DOMRect(left, y0, right - left, y1 - y0)
    : null;
}

/**
 * Every rendered line box of text under `element`, from Range rects, cut to
 * what a clipping box (`overflow: hidden`, an ellipsis) lets paint.
 */
export function textRects(element: Element): DOMRect[] {
  const rects: DOMRect[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) {
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      const visible = clipped(rect, node, element);
      if (visible) {
        rects.push(visible);
      }
    }
  }
  return rects;
}

/** How many lines the text under `element` paints on. */
export function lineCount(element: Element): number {
  const tops = textRects(element)
    .map((rect) => rect.top)
    .sort((a, b) => a - b);
  // Rects on one line can differ by a fraction of a pixel.
  return tops.filter((top, i) => i === 0 || top - tops[i - 1] > 2).length;
}

/**
 * Every pill title under `root` that wraps while its pill is narrower than
 * its row. A pill in a wrapping row is sized from its own text, so its title
 * fits on one line unless something beside the title takes width the title
 * was sized for, such as a hidden checkbox whose negative margin outweighs
 * its box and the gap. FieldLabel's `overflow-wrap: anywhere` then breaks a
 * word where the width runs out ("Referra|l"). A pill as wide as its row may
 * wrap: its label is longer than the row.
 */
export function findSqueezedPillTitles(root: Element): string[] {
  const out: string[] = [];
  for (const title of root.querySelectorAll(
    '[data-slot="field-label"] [data-slot="field-title"]'
  )) {
    const label = title.closest('[data-slot="field-label"]');
    const row = label?.parentElement;
    if (!(label && row) || getComputedStyle(row).flexWrap !== "wrap") {
      continue;
    }
    const style = getComputedStyle(row);
    const room =
      row.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    const width = label.getBoundingClientRect().width;
    const lines = lineCount(title);
    if (lines > 1 && width < room - 1) {
      out.push(
        `"${title.textContent?.trim()}" wraps onto ${lines} lines in a ${width.toFixed(1)}px pill, in a ${room.toFixed(1)}px row`
      );
    }
  }
  return out;
}

/** Throws, naming each, when a pill title wraps with room left in its row. */
export function expectWholePillTitles(root: Element): void {
  const squeezed = findSqueezedPillTitles(root);
  if (squeezed.length > 0) {
    throw new Error(
      `expectWholePillTitles: ${squeezed.length} squeezed title(s)\n${squeezed.map((line) => `  - ${line}`).join("\n")}`
    );
  }
}

const intersects = (a: DOMRect, b: DOMRect, tolerance: number) =>
  a.left < b.right - tolerance &&
  b.left < a.right - tolerance &&
  a.top < b.bottom - tolerance &&
  b.top < a.bottom - tolerance;

const describe = (element: Element) => {
  const slot = element.getAttribute("data-slot");
  const name = element.tagName.toLowerCase();
  const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  const short = text.length > 40 ? `${text.slice(0, 39)}…` : text;
  return `${name}${slot ? `[data-slot="${slot}"]` : ""}${short ? ` "${short}"` : ""}`;
};

/**
 * Throws when any line of text under `text` is painted under one of
 * `controls`. Allows 1px for subpixel rounding.
 */
export function expectNoOverlap(
  text: Element,
  controls: Element | readonly Element[],
  tolerance = 1
): void {
  const list = Array.isArray(controls) ? controls : [controls as Element];
  const lines = textRects(text);
  if (lines.length === 0) {
    throw new Error(`expectNoOverlap: ${describe(text)} renders no text`);
  }
  const hits: string[] = [];
  for (const control of list) {
    const box = control.getBoundingClientRect();
    const hit = lines.find((line) => intersects(line, box, tolerance));
    if (hit) {
      hits.push(
        `  - text of ${describe(text)} (${Math.round(hit.left)}–${Math.round(hit.right)}px) runs under ${describe(control)} (${Math.round(box.left)}–${Math.round(box.right)}px)`
      );
    }
  }
  if (hits.length > 0) {
    throw new Error(
      `expectNoOverlap: ${hits.length} overlap(s)\n${hits.join("\n")}`
    );
  }
}

/**
 * Throws unless `element` sits wholly inside the viewport, so every part of
 * it (a dialog's title, its footer actions) can be seen or scrolled to.
 */
export function expectInViewport(element: Element, tolerance = 1): void {
  const box = element.getBoundingClientRect();
  const { innerHeight, innerWidth } = window;
  const past = [
    box.top < -tolerance ? `top ${Math.round(box.top)}px` : null,
    box.left < -tolerance ? `left ${Math.round(box.left)}px` : null,
    box.bottom > innerHeight + tolerance
      ? `bottom ${Math.round(box.bottom)}px > ${innerHeight}px`
      : null,
    box.right > innerWidth + tolerance
      ? `right ${Math.round(box.right)}px > ${innerWidth}px`
      : null,
  ].filter(Boolean);
  if (past.length > 0) {
    throw new Error(
      `expectInViewport: ${describe(element)} leaves the ${innerWidth}×${innerHeight} viewport: ${past.join(", ")}`
    );
  }
}

/**
 * Resolves once every animation and transition on `element` and under it
 * has finished, so an opening popup is measured at rest, not mid-scale.
 */
export async function animationsFinished(element: Element): Promise<void> {
  await Promise.all(
    element
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => undefined))
  );
}

/** Vitest's tester page; absent when Storybook itself runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}

/** Vitest browser mode's default tester size, restored after each use. */
export const DEFAULT_VIEWPORT = { width: 414, height: 896 } as const;

/**
 * Runs `check` with the tester page resized to `width` × `height`, then puts
 * the default size back, even when `check` throws. Portaled overlays size
 * against the viewport, not the `WorstCaseFrame`. Under plain Storybook
 * there is no tester page, so `check` runs at the window's own size.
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
    await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
  }
}
