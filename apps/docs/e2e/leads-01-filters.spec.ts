import { expect, test } from "@playwright/test";
import { gotoPreview } from "./preview";

const OWNER = /^Owner/;
const SOURCE = /^Source/;

for (const width of [390, 1280]) {
  test.describe(`Filter menu at ${width}px`, () => {
    test.use({ viewport: { width, height: 820 }, hasTouch: width === 390 });
    test("combines, edits, deletes and clears applied filters", async ({
      page,
    }) => {
      await gotoPreview(page, "block-leads-01");
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      const panel = page.locator(
        width === 390
          ? '[data-slot="drawer-content"]'
          : '[data-slot="popover-content"][data-open]'
      );
      const search = panel.getByPlaceholder("Filter by…");
      const owner = panel.getByRole("option", { name: OWNER });
      const source = panel.getByRole("option", { name: SOURCE });
      const back = panel.getByRole("button", { name: "Back" });
      const clear = panel.getByRole("option", { name: "Clear all filters" });
      await expect(clear).toHaveCount(0);
      await search.fill("owner");
      await owner.click();
      await panel.getByRole("option", { name: "Ada Okonkwo" }).click();
      await back.click();
      await source.click();
      await panel.getByRole("option", { name: "Referral" }).click();
      await back.click();
      await expect(source).toContainText("Referral");
      await expect(owner).toContainText("Ada Okonkwo");
      await owner.click();
      await panel.getByRole("option", { name: "Bruno Silva" }).click();
      await back.click();
      await expect(owner).toContainText("Bruno Silva");
      await source.click();
      await panel
        .getByRole("button", { name: "More actions for the Source filter" })
        .click();
      await page.getByRole("menuitem", { name: "Delete filter" }).click();
      await expect(source).not.toContainText("Referral");
      await expect(owner).toContainText("Bruno Silva");
      await clear.click();
      await expect(clear).toHaveCount(0);
      await expect(owner).not.toContainText("Ada Okonkwo");
    });
  });
}
