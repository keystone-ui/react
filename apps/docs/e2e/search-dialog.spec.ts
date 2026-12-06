import { expect, test } from "@playwright/test";

/**
 * The search dialog offers a filter per reader need (lib/search-tag.ts).
 * Fumadocs' default dialog rendered its filters outside the dialog, on
 * <body> behind the overlay; components/search-dialog.tsx keeps them inside.
 */

const SEARCH_TRIGGER = /^Search/;
const ANY_SEARCH_TRIGGER = /search/i;

test.describe("docs search dialog", () => {
  test("shows its filters inside the dialog, and a filter scopes the results", async ({
    page,
  }) => {
    await page.goto("/docs");
    await page.getByRole("button", { name: SEARCH_TRIGGER }).first().click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Search" }).fill("button");
    await Promise.all(
      ["Guides", "Concepts", "Reference", "Components"].map((name) =>
        expect(dialog.getByRole("button", { name, exact: true })).toBeVisible()
      )
    );

    await dialog
      .getByRole("button", { name: "Components", exact: true })
      .click();
    // Results are options; a page result shows its breadcrumb and title.
    const results = dialog.getByRole("option");
    await expect(results.first()).toContainText("Components");
    await expect(results.first()).toContainText("Button");
    const texts = await results.allTextContents();
    expect(texts.every((text) => !text.includes("Guides"))).toBe(true);
  });

  // The filters sat under the results and slid down by the list's height
  // each time results arrived, away from a pointer already on its way.
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    test(`keeps its filters still while results arrive at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/docs");
      // A phone gets the icon-only trigger ("Open Search").
      await page
        .getByRole("button", { name: ANY_SEARCH_TRIGGER })
        .filter({ visible: true })
        .first()
        .click();

      const dialog = page.getByRole("dialog");
      const filter = dialog.getByRole("button", {
        name: "Components",
        exact: true,
      });
      await expect(filter).toBeVisible();
      // Wait out any open animation. The panel has none now, but Fumadocs'
      // own opened from 106% scale: on its first frame the filter sat 2.5px
      // (390) to 5.5px (1440) off its resting place.
      await dialog.evaluate((element) =>
        Promise.all(element.getAnimations().map((a) => a.finished))
      );
      const before = await filter.boundingBox();

      const input = dialog.getByRole("combobox", { name: "Search" });
      await input.fill("button");
      await expect(dialog.getByRole("option").first()).toBeVisible();
      // The list takes its rows' height from a ResizeObserver, a frame or
      // so after they render.
      await page.waitForTimeout(500);
      const withResults = await filter.boundingBox();

      await input.fill("button group");
      await expect(dialog.getByRole("option").first()).toBeVisible();
      await page.waitForTimeout(500);
      const narrowed = await filter.boundingBox();

      for (const box of [withResults, narrowed]) {
        expect(Math.abs((box?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(
          1
        );
        expect(Math.abs((box?.x ?? 0) - (before?.x ?? 0))).toBeLessThanOrEqual(
          1
        );
      }
    });
  }
});
