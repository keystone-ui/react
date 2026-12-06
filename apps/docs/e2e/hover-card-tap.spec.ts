import { expect, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * A hover card opens on hover and on keyboard focus, and a phone has
 * neither. context-01's ring did nothing when tapped, and inline-citation-01's
 * chip followed its link, so the card it exists to show never appeared. A
 * tap now toggles the card; a tap outside closes it.
 *
 * Every check runs in a fresh context created with `hasTouch` and a phone
 * viewport: touch emulation is never switched on and off inside one context
 * (on headless Linux `(hover: hover)` stays false afterwards).
 */

const PHONE = { height: 844, width: 390 };
const RING = /of context used/;
const FIRST_SOURCE = /^Source 1:/;
const OPEN_SOURCE = /Open source/;

const card = (page: Page) =>
  page.locator('[data-slot="hover-card-content"]').first();

/** Answers every request off the preview's own origin with an empty page. */
function keepOffNetwork(page: Page) {
  return page
    .context()
    .route("**/*", (route) =>
      route.request().url().startsWith(new URL(page.url()).origin)
        ? route.continue()
        : route.fulfill({ body: "", status: 200 })
    );
}

test.describe("hover cards, on a touch screen", () => {
  test.use({ hasTouch: true, viewport: PHONE });

  test("context-01: a tap on the ring opens the card, a second closes it", async ({
    page,
  }) => {
    await gotoPreview(page, "block-context-01");
    const ring = page.getByRole("button", { name: RING }).first();
    await ring.tap();
    await expect(card(page)).toBeVisible();
    await expect(ring).toHaveAttribute("data-popup-open", "");

    await ring.tap();
    await expect(card(page)).toBeHidden();
  });

  test("context-01: a tap outside closes the card", async ({ page }) => {
    await gotoPreview(page, "block-context-01");
    const ring = page.getByRole("button", { name: RING }).first();
    await ring.tap();
    await expect(card(page)).toBeVisible();

    await page.locator("body").tap({ position: { x: 8, y: 8 } });
    await expect(card(page)).toBeHidden();
  });

  test("inline-citation-01: a tap on a chip opens its card and stays on the page", async ({
    page,
  }) => {
    await gotoPreview(page, "block-inline-citation-01");
    await keepOffNetwork(page);
    const url = page.url();
    const chip = page.getByRole("link", { name: FIRST_SOURCE });
    const popup = page
      .waitForEvent("popup", { timeout: 1000 })
      .catch(() => null);
    await chip.tap();
    await expect(card(page)).toBeVisible();
    await expect(
      card(page).getByRole("link", { name: OPEN_SOURCE })
    ).toBeVisible();
    expect(await popup).toBeNull();
    expect(page.url()).toBe(url);

    await chip.tap();
    await expect(card(page)).toBeHidden();
  });
});

test.describe("hover cards, with a mouse", () => {
  test("inline-citation-01: a click on a chip still follows its link", async ({
    page,
  }) => {
    await gotoPreview(page, "block-inline-citation-01");
    const chip = page.getByRole("link", { name: FIRST_SOURCE });
    // The chip opens the source in a new tab; keep the test off the network.
    await keepOffNetwork(page);
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      chip.click(),
    ]);
    expect(popup.url()).toBe(await chip.getAttribute("href"));
  });
});
