import { expect, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const FILTER = /^Filter/;
const VIEW = /^View/;
const OWNER = /^Owner/;
const SAVE_AS_NEW = /Save as new view/;
const NOT_SAVED = /not saved/;
const ADA = /Ada's pipeline/;
const ADA_HOT = /Ada, hot/;
const OPEN_TAB = /^Open/;

const menu = (page: Page) =>
  page.locator('[data-slot="popover-content"][data-open]');
const tab = (page: Page, name: RegExp) =>
  page.getByRole("group", { name: "Saved views" }).getByRole("button", {
    name,
  });

/**
 * Save as new view: a draft becomes a tab of its own, which can be renamed in
 * place and deleted, while the view it came from goes back to how it was.
 */
test.describe("leads-01 saved views", () => {
  test("saves a draft as a new view, renames it and deletes it", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");

    // A draft of Open: owner is Ada.
    await page.getByRole("button", { name: FILTER }).click();
    await menu(page).getByRole("option", { name: OWNER }).click();
    await menu(page).getByRole("option", { name: "Ada Okonkwo" }).click();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: FILTER })
    ).toHaveAccessibleName(NOT_SAVED);

    await page.getByRole("button", { name: VIEW }).click();
    await menu(page).getByRole("option", { name: SAVE_AS_NEW }).click();
    const name = menu(page).getByLabel("View name");
    await expect(name).toBeFocused();
    await page.keyboard.type("Ada's pipeline");
    await page.keyboard.press("Enter");

    // The new tab is open and saved; Open is back to all its leads.
    const saved = tab(page, ADA);
    await expect(saved).toHaveAttribute("aria-pressed", "true");
    await expect(saved).toContainText("6");
    await expect(tab(page, OPEN_TAB)).toContainText("26");
    await expect(
      page.getByRole("button", { name: FILTER })
    ).not.toHaveAccessibleName(NOT_SAVED);

    // Renamed in place from its own menu, which opens on its first page.
    await page.getByRole("button", { name: VIEW }).click();
    await expect(menu(page).getByLabel("View name")).toHaveValue(
      "Ada's pipeline"
    );
    await menu(page).getByLabel("View name").fill("Ada, hot");
    await expect(tab(page, ADA_HOT)).toBeVisible();

    // ArrowDown from the name reaches the settings list.
    await page.keyboard.press("ArrowDown");
    await expect(
      menu(page).getByRole("listbox", { name: "View settings" })
    ).toBeFocused();

    await menu(page).getByRole("option", { name: "Delete view" }).click();
    await expect(tab(page, ADA_HOT)).toHaveCount(0);
    await expect(tab(page, OPEN_TAB)).toHaveAttribute("aria-pressed", "true");
  });
});

/**
 * On a phone the toolbar is icons on the views row, Filter and View open as
 * bottom sheets, and the company stays pinned beside the checkbox.
 */
test.describe("leads-01 on a phone", () => {
  test.use({ hasTouch: true, viewport: { height: 844, width: 390 } });

  test("keeps one toolbar row, opens sheets and pins the company", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");

    const views = page.getByRole("group", { name: "Saved views" });
    const viewsTop = (await views.boundingBox())?.y ?? 0;
    const names = ["Search leads", "Filter", "View", "New lead"];
    const boxes = await Promise.all(
      names.map((name) =>
        page.getByRole("button", { exact: true, name }).boundingBox()
      )
    );
    boxes.forEach((box, index) => {
      expect(box?.width, names[index]).toBe(32);
      expect(Math.abs((box?.y ?? 0) - viewsTop), names[index]).toBeLessThan(8);
    });
    // Each icon sits in the middle of its button.
    const offsets = await Promise.all(
      names.map((name) =>
        page.getByRole("button", { exact: true, name }).evaluate((button) => {
          const outer = button.getBoundingClientRect();
          const icon = button.querySelector("svg")?.getBoundingClientRect();
          return icon
            ? icon.left + icon.width / 2 - (outer.left + outer.width / 2)
            : Number.NaN;
        })
      )
    );
    offsets.forEach((offset, index) => {
      expect(Math.abs(offset), names[index]).toBeLessThan(0.5);
    });

    await page.getByRole("button", { exact: true, name: "Filter" }).click();
    const sheet = page.locator('[data-slot="drawer-content"]');
    await expect(sheet).toBeVisible();
    // Nothing raises the keyboard: the search box is not focused.
    await expect(sheet.getByPlaceholder("Filter by…")).not.toBeFocused();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();

    // The row number is gone and the company sits beside the checkbox,
    // pinned, at no more than 40% of the screen.
    const row = page.locator("tbody tr").first();
    const company = row.locator("td").nth(2);
    await expect(row.locator("td").nth(1)).toBeHidden();
    const before = await company.boundingBox();
    expect(before?.x).toBe(44);
    expect(before?.width ?? 0).toBeLessThanOrEqual(390 * 0.4 + 1);
    await page
      .locator("div.overflow-auto")
      .first()
      .evaluate((scroller) => {
        scroller.scrollLeft = 400;
      });
    expect((await company.boundingBox())?.x).toBe(44);
  });
});

const GROUP_ROW = '[data-slot="leads-group-row"]';
const GROUP_OPTION = /^Group/;

/**
 * Group by: the View menu's Group page splits the rows into a section per
 * value, in the pipeline's order, and a section header folds its rows away.
 */
test.describe("leads-01 group by", () => {
  test("groups by stage, folds a section, and marks the view changed", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    const allRows = await page.locator("tbody tr").count();

    await page.getByRole("button", { name: VIEW }).click();
    await menu(page).getByRole("option", { name: GROUP_OPTION }).click();
    await menu(page).getByRole("option", { name: "Stage" }).click();
    await page.keyboard.press("Escape");

    const headers = page.locator(GROUP_ROW);
    await expect(headers.first()).toContainText("New");
    const sections = await headers.count();
    expect(sections).toBeGreaterThan(1);
    await expect(page.getByRole("button", { name: VIEW })).toHaveAccessibleName(
      NOT_SAVED
    );

    // Folding the first section leaves its header and hides its leads.
    const fold = headers.first().getByRole("button");
    await expect(fold).toHaveAttribute("aria-expanded", "true");
    await fold.click();
    await expect(fold).toHaveAttribute("aria-expanded", "false");
    const folded = await page.locator("tbody tr").count();
    expect(folded).toBeLessThan(allRows + sections);
  });
});
