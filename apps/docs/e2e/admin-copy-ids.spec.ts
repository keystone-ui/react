import { expect, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * admin-01's selection bars say "Copied" only once the clipboard has the IDs.
 * A refused write (no permission, or a page without focus) says "Copy failed"
 * in the button instead, and the bar announces it, without changing the
 * bar's width.
 *
 * The clipboard is stubbed: Chromium cannot be made to refuse a write, and
 * each test needs a known outcome. The page's clock is paused, so a label
 * that goes back on a timer stays until the test moves time on, however long
 * the checks take.
 */

/** A row's own checkbox, not the header's "Select all … on this page". */
const SELECT_ROW = /^Select (?!all )/;
/** The copy button by any of its names, so one locator covers them all. */
const COPY_BUTTON = /^(Copy IDs|Copied|Copy failed)$/;
/** The page-level message the bar's own failed label replaced. */
const COULD_NOT_COPY = /Couldn't copy the IDs/;
/** How long a done or failed label shows, in `selection-bar.tsx`. */
const LABEL_MS = 1500;
/** The simulated request's latency, in `use-data-table.ts`. */
const LATENCY = 300;

interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

/**
 * Replace the clipboard before the page runs: every write succeeds, or every
 * write is refused as a browser refuses one. `window.copyAttempts` counts the
 * writes that have settled.
 */
function stubClipboard(page: Page, outcome: "allow" | "refuse") {
  return page.addInitScript((refuse) => {
    const record = window as unknown as { copyAttempts: number };
    record.copyAttempts = 0;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => {
          const write = refuse
            ? Promise.reject(
                new DOMException("Write permission denied.", "NotAllowedError")
              )
            : Promise.resolve();
          return write.finally(() => {
            record.copyAttempts += 1;
          });
        },
      },
    });
  }, outcome === "refuse");
}

function copyAttempts(page: Page) {
  return page.evaluate(
    () => (window as unknown as { copyAttempts: number }).copyAttempts
  );
}

/**
 * Fake the page's timers and stop them, as `layout-shift-blocks.spec.ts`
 * does. From here only `clock.runFor` moves time.
 */
async function pauseClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
}

/**
 * Let the table's simulated request answer under the paused clock. A page
 * opened with `?view=` asks twice, and a single `runFor` can answer the stale
 * request only, so time moves one latency at a time until the table settles.
 */
async function answer(page: Page) {
  const table = page.locator('[data-slot="table"]').first();
  await expect
    .poll(async () => {
      await page.clock.runFor(LATENCY);
      return table.getAttribute("aria-busy");
    })
    .toBe("false");
}

async function copyButton(page: Page, view: string) {
  await pauseClock(page);
  await gotoPreview(page, "block-admin-01", `?view=${view}`);
  await answer(page);
  await page.getByRole("checkbox", { name: SELECT_ROW }).first().click();
  const copy = page
    .locator('[data-slot="selection-bar"]')
    .getByRole("button", { name: COPY_BUTTON });
  await expect(copy).toHaveAccessibleName("Copy IDs");
  return copy;
}

const status = (page: Page) =>
  page.locator('[data-slot="selection-bar-status"]');

function expectSameBox(actual: Box | null, expected: Box | null, what: string) {
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs((actual?.[key] ?? 0) - (expected?.[key] ?? 0)),
      `${what}: ${key}`
    ).toBeLessThanOrEqual(1);
  }
}

for (const view of ["users", "payments"]) {
  test.describe(`block-admin-01?view=${view}: Copy IDs`, () => {
    test("says Copied once the clipboard has the IDs, then goes back", async ({
      page,
    }) => {
      await stubClipboard(page, "allow");
      const copy = await copyButton(page, view);

      await copy.click();
      await expect.poll(() => copyAttempts(page)).toBe(1);
      await expect(copy).toHaveAccessibleName("Copied");
      await expect(copy).toHaveAttribute("data-done");
      await expect(copy).not.toHaveAttribute("data-failed");

      await page.clock.runFor(LABEL_MS);
      await expect(copy).toHaveAccessibleName("Copy IDs");
      await expect(copy).not.toHaveAttribute("data-done");
    });

    test("says Copy failed when the clipboard refuses, keeps the bar's box, and goes back", async ({
      page,
    }) => {
      await stubClipboard(page, "refuse");
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const copy = await copyButton(page, view);
      const bar = page.locator('[data-slot="selection-bar"]');
      const before = await bar.boundingBox();

      await copy.click();
      await expect.poll(() => copyAttempts(page)).toBe(1);
      await expect(copy).toHaveAttribute("data-failed");
      await expect(copy).not.toHaveAttribute("data-done");
      await expect(copy).toHaveAccessibleName("Copy failed");
      // Said as well as shown, by the bar's own live region.
      await expect(status(page)).toHaveText("Copy failed");
      // The bar says it; no second message of the page's own.
      await expect(page.getByText(COULD_NOT_COPY)).toHaveCount(0);
      // The label was reserved beside "Copy IDs", so nothing moved for it.
      expectSameBox(await bar.boundingBox(), before, "bar, copy failed");

      // Refused again while the first label still shows: the region's text
      // changes, so a screen reader reads it again.
      const first = await status(page).textContent();
      await page.clock.runFor(500);
      await copy.click();
      await expect.poll(() => copyAttempts(page)).toBe(2);
      await expect.poll(() => status(page).textContent()).not.toBe(first);
      await expect(status(page)).toHaveText("Copy failed");

      // The label goes back on its timer, and the region empties.
      await page.clock.runFor(LABEL_MS);
      await expect(copy).toHaveAccessibleName("Copy IDs");
      await expect(copy).not.toHaveAttribute("data-failed");
      await expect(status(page)).toHaveText("");
      expectSameBox(await bar.boundingBox(), before, "bar, label back");
      // The bar handles the rejection; nothing reaches the page uncaught.
      expect(errors).toEqual([]);
    });
  });
}
