import type { Locator, Page } from "@playwright/test";

/**
 * Keeps a docs page's streamed content waiting for React's reveal until well
 * after the layout has hydrated.
 *
 * A docs page is too large for React to send inline: the HTML carries the
 * page skeleton, then the page in a hidden container that React's streaming
 * runtime swaps in. When the page arrives after the first paint, the runtime
 * holds the swap until 300ms after that paint (`$RT`, set on the first
 * animation frame), to reveal boundaries in batches. Until the swap React
 * can't hydrate the page, and a context change above it in that window makes
 * React render the page again on the client, dropping its HTML. Whether a
 * load lands in the window depends on how fast the HTML parses and how fast
 * the scripts run; pinning `$RT` 2s ahead puts every load in it.
 */
export async function delayStreamedReveal(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const revealAfter = performance.now() + 2000;
    Object.defineProperty(window, "$RT", {
      configurable: true,
      get: () => revealAfter,
      set: () => undefined,
    });
  });
}

/**
 * Whether `target` still sits in the hidden container React streams a page
 * into. A test that delays the reveal checks this when the layout hydrates:
 * if the page was already on screen, the test proves nothing.
 */
export function awaitingReveal(target: Locator): Promise<boolean> {
  return target.evaluate((node) => node.closest("[hidden]") !== null);
}
