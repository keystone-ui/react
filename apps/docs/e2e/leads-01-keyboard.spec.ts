import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const FILTER = /^Filter/;
const VIEW = /^View/;
const BRUNO = /Bruno Silva/;
const OPERATOR = /Change how it matches/;
const NOT_SAVED = /not saved/;

/**
 * leads-01's Filter and View menus with the keyboard alone.
 *
 * A page with a short list of options has no search field, so nothing on it
 * could take focus: opening Owner left focus on the popup, the arrow keys did
 * nothing, and Tab walked out of the menu onto the View button behind it.
 */
test.describe("leads-01 menus by keyboard", () => {
  test("Filter: arrows pick an owner, Tab stays in the menu, Escape returns", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    const trigger = page.getByRole("button", { name: FILTER });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByPlaceholder("Filter by…")).toBeFocused();

    await page.keyboard.type("Owner");
    await page.keyboard.press("Enter");
    const owners = page.getByRole("listbox", { name: "Owner" });
    await expect(owners).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(owners.getByRole("option", { name: BRUNO })).toContainText(
      "selected"
    );
    await expect(trigger).toContainText("1");

    // Back, the operator, ⋯, the list, and round again.
    const back = page.getByRole("button", { name: "Back" });
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: OPERATOR })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "More actions for the Owner filter" })
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(owners).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(owners).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("View: arrows reach Row height and pick Compact", async ({ page }) => {
    await gotoPreview(page, "block-leads-01");
    const trigger = page.getByRole("button", { name: VIEW });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("listbox", { name: "View settings" })
    ).toBeFocused();

    // Filter, Sort, Columns, Row height.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("listbox", { name: "Row height" })
    ).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAccessibleName(NOT_SAVED);
  });
});
