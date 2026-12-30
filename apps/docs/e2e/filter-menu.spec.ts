import { expect, test } from "@playwright/test";
import { gotoPreview } from "./preview";

for (const width of [390, 1280]) {
  test.describe(`Standalone FilterMenu at ${width}px`, () => {
    test.use({ viewport: { width, height: 820 }, hasTouch: width === 390 });
    test("filters episodes and restores the list when cleared", async ({
      page,
    }) => {
      await gotoPreview(page, "filter-menu-default");
      const heading = page.getByRole("heading", { name: "Episodes" });
      const sports = page.getByText("The final whistle", { exact: false });
      await expect(heading).toContainText("3");
      await expect(sports).toBeVisible();
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      await page.getByRole("option", { name: "Channel" }).click();
      await page.getByRole("option", { name: "News" }).click();
      await page.getByRole("button", { name: "Back" }).click();
      await page.keyboard.press("Escape");
      await expect(heading).toContainText("2");
      await expect(sports).toHaveCount(0);
      await page.getByRole("button", { name: "Filter" }).click();
      await page.getByRole("option", { name: "Clear all filters" }).click();
      await page.keyboard.press("Escape");
      await expect(heading).toContainText("3");
      await expect(sports).toBeVisible();
    });
  });
}
