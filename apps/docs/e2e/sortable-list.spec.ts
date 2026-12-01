import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const LEAD_HANDLE = "Reorder Lead";

test.describe("SortableList", () => {
  test("a pointer drag on the handle moves the item", async ({ page }) => {
    await gotoPreview(page, "sortable-list-default");
    const items = page.locator('[data-slot="sortable-item"]');
    await expect(items.first()).toHaveText("Lead");

    const handle = page.getByRole("button", { name: LEAD_HANDLE });
    const from = await handle.boundingBox();
    const third = await items.nth(2).boundingBox();
    if (!(from && third)) {
      throw new Error("no layout");
    }
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    // Past the 4px activation distance first, then down to the third item.
    await page.mouse.move(from.x + from.width / 2, from.y + 12, { steps: 4 });
    await page.mouse.move(
      from.x + from.width / 2,
      third.y + third.height / 2 + 4,
      { steps: 12 }
    );
    await page.mouse.up();

    await expect(items).toHaveText([
      "Qualified",
      "Proposal",
      "Lead",
      "Negotiation",
      "Won",
    ]);
  });

  test("a click on the handle does not move anything", async ({ page }) => {
    await gotoPreview(page, "sortable-list-default");
    const items = page.locator('[data-slot="sortable-item"]');
    await page.getByRole("button", { name: LEAD_HANDLE }).click();
    await expect(items.first()).toHaveText("Lead");
  });
});
