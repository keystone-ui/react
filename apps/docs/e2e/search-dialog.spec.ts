import { expect, test } from "@playwright/test";

/**
 * The search dialog offers a filter per reader need (lib/search-tag.ts).
 * Fumadocs' default dialog rendered its filters outside the dialog, on
 * <body> behind the overlay; components/search-dialog.tsx keeps them inside.
 */

const SEARCH_TRIGGER = /^Search/;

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
});
