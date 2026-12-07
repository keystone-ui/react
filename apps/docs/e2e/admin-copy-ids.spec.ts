import { expect, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * admin-01's selection bars say "Copied" only once the clipboard has the IDs.
 * A refused write (no permission, or a page without focus) says "Copy failed"
 * in the button instead, and the bar announces it, without changing the
 * bar's width.
 *
 * The clipboard is stubbed: Chromium cannot be made to refuse a write, and
 * each test needs a known outcome.
 */

/** A row's own checkbox, not the header's "Select all … on this page". */
const SELECT_ROW = /^Select (?!all )/;
/** The copy button by any of its names, so one locator covers them all. */
const COPY_BUTTON = /^(Copy IDs|Copied|Copy failed)$/;
/** The page-level message the bar's own failed label replaced. */
const COULD_NOT_COPY = /Couldn't copy the IDs/;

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

async function copyButton(page: Page, view: string) {
  await gotoPreview(page, "block-admin-01", `?view=${view}`);
  await expect(page.locator('[data-slot="table"]').first()).toHaveAttribute(
    "aria-busy",
    "false"
  );
  await page.getByRole("checkbox", { name: SELECT_ROW }).first().click();
  const copy = page
    .locator('[data-slot="selection-bar"]')
    .getByRole("button", { name: COPY_BUTTON });
  await expect(copy).toHaveAccessibleName("Copy IDs");
  return copy;
}

/** Two frames after the write settled: any label would have rendered. */
async function afterTheWrite(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { copyAttempts: number }).copyAttempts
      )
    )
    .toBe(1);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      )
  );
}

for (const view of ["users", "payments"]) {
  test.describe(`block-admin-01?view=${view}: Copy IDs`, () => {
    test("says Copied once the clipboard has the IDs", async ({ page }) => {
      await stubClipboard(page, "allow");
      const copy = await copyButton(page, view);

      await copy.click();
      await afterTheWrite(page);
      await expect(copy).toHaveAccessibleName("Copied");
      await expect(copy).not.toHaveAttribute("data-failed");
    });

    test("says Copy failed when the clipboard refuses, and keeps the bar's box", async ({
      page,
    }) => {
      await stubClipboard(page, "refuse");
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const copy = await copyButton(page, view);
      const bar = page.locator('[data-slot="selection-bar"]');
      const before = await bar.boundingBox();

      await copy.click();
      await afterTheWrite(page);
      // Read at once: the label goes back to "Copy IDs" on a timer.
      expect(await copy.getAttribute("data-done")).toBeNull();
      expect(await copy.getAttribute("data-failed")).not.toBeNull();
      await expect(copy).toHaveAccessibleName("Copy failed", { timeout: 1000 });
      // Said as well as shown, by the bar's own live region.
      await expect(
        page.locator('[data-slot="selection-bar-status"]')
      ).toHaveText("Copy failed");
      // The bar says it; no second message of the page's own.
      await expect(page.getByText(COULD_NOT_COPY)).toHaveCount(0);

      // The label was reserved beside "Copy IDs", so nothing moved for it.
      const after = await bar.boundingBox();
      for (const key of ["x", "y", "width", "height"] as const) {
        expect(
          Math.abs((after?.[key] ?? 0) - (before?.[key] ?? 0)),
          `bar ${key}`
        ).toBeLessThanOrEqual(1);
      }
      // The bar handles the rejection; nothing reaches the page uncaught.
      expect(errors).toEqual([]);
    });
  });
}
