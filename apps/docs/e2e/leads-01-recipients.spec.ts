import { expect, type Locator, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const PRIYA = /Priya Raman/;

/**
 * leads-01's To row (the recipient-field kit) as someone types into it: a
 * pasted list, a mistyped address and a suggestion found by its address.
 */

/** leads-01: the first lead's composer, its To row and its field. */
async function openTo(page: Page) {
  await gotoPreview(page, "block-leads-01");
  await page.locator("[data-open-lead]").first().click();
  await page.getByRole("button", { exact: true, name: "Email" }).click();
  const dialog = page.getByRole("dialog", { name: "New email" });
  await expect(dialog).toBeVisible();
  const input = dialog.getByLabel("To", { exact: true });
  // `has` looks inside each row, so its locator starts from the page.
  const chips = dialog
    .locator("[data-slot=combobox-chips]")
    .filter({ has: page.getByLabel("To", { exact: true }) })
    .locator("[data-slot=combobox-chip]");
  return { chips, dialog, input };
}

/** What each chip shows, in order. */
function chipTexts(chips: Locator) {
  return chips.evaluateAll((nodes) =>
    nodes.map((node) => node.textContent?.trim() ?? "")
  );
}

test.describe("leads-01 recipients", () => {
  test.use({ viewport: { height: 900, width: 1280 } });

  test("a pasted list is a chip each, an address once", async ({ page }) => {
    const { chips, input } = await openTo(page);
    await expect(chips).toHaveCount(1);
    const contact = (await chipTexts(chips))[0];

    await input.fill(
      'Ana Ruiz <ana@example.com>, bo@example.com; "Lee, Kim" <kim@example.com>; ANA@Example.com, '
    );

    await expect(chips).toHaveCount(4);
    expect(await chipTexts(chips)).toEqual([
      contact,
      "Ana Ruiz",
      "bo@example.com",
      "Lee, Kim",
    ]);
    await expect(input).toHaveValue("");
  });

  test("a chip that isn't an address holds Send until it's fixed", async ({
    page,
  }) => {
    const { chips, dialog, input } = await openTo(page);
    const sendButton = dialog.getByRole("button", {
      exact: true,
      name: "Send",
    });
    await expect(sendButton).toBeEnabled();

    await input.fill("bo at example");
    await input.press("Tab");

    const wrong = chips.filter({
      has: page.getByRole("button", { name: "not an email address" }),
    });
    await expect(wrong).toHaveCount(1);
    await expect(sendButton).toBeDisabled();

    await wrong
      .getByRole("button", {
        exact: true,
        name: "bo at example, not an email address",
      })
      .click();
    await expect(wrong).toHaveCount(0);
    await expect(input).toHaveValue("bo at example");

    await input.fill("bo@example.com,");
    await expect(chips.filter({ hasText: "bo@example.com" })).toHaveCount(1);
    // The list of everyone else is open now; close it to reach Send.
    await input.press("Escape");
    await expect(sendButton).toBeEnabled();
  });

  test("a teammate is found by their address", async ({ page }) => {
    const { chips, input } = await openTo(page);

    // An empty field lists everyone not yet added.
    await input.focus();
    await input.press("ArrowDown");
    await expect(page.getByRole("option", { name: PRIYA })).toBeVisible();

    await input.pressSequentially("priya.ra");
    const option = page.getByRole("option", { name: PRIYA });
    await expect(option).toBeVisible();
    await expect(option).toContainText("priya.raman@example.com");

    await input.press("Enter");
    await expect(chips.filter({ hasText: "Priya Raman" })).toHaveCount(1);
    await expect(input).toHaveValue("");
  });
});
