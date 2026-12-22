import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { gotoPreview } from "./preview";

const bar = (page: Page) => page.locator('[data-slot="selection-bar-toolbar"]');
const action = (page: Page, name: string) =>
  bar(page).getByRole("button", { exact: true, name });
const table = (page: Page) =>
  page.getByRole("table", { exact: true, name: "Leads" });
const selected = (page: Page) => table(page).locator("tbody tr[data-selected]");
const ALL = /^All /;
const VIEW = /^View/;
const UPSELL = /^Upsell/;

async function selectPair(page: Page) {
  await gotoPreview(page, "block-leads-01");
  await page.getByRole("button", { name: ALL }).click();
  const boxes = table(page).locator("tbody").getByRole("checkbox");
  await boxes.nth(0).click();
  await boxes.nth(1).click();
  await expect(bar(page)).toHaveAccessibleName("2 leads selected");
}

test("bulk edits apply to the selection, including mixed tags and the record page", async ({
  page,
}) => {
  await selectPair(page);
  await action(page, "Stage").click();
  await expect(page.getByRole("menuitemradio")).toHaveCount(4);
  await page.getByRole("menuitemradio", { name: "Proposal" }).click();
  await action(page, "Owner").click();
  await page.getByRole("menuitemradio", { name: "Bruno Silva" }).click();
  await expect(selected(page)).toContainText(["Proposal", "Proposal"]);
  await expect(selected(page)).toContainText(["50%", "50%"]);
  await expect(selected(page)).toContainText(["Bruno Silva", "Bruno Silva"]);
  await action(page, "Tag").click();
  const upsell = page.getByRole("menuitemcheckbox", { name: UPSELL });
  await expect(upsell).toContainText("1 of 2");
  await upsell.click();
  await page.getByRole("menuitemcheckbox", { name: "Hot" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Partner" }).click();
  await page.keyboard.press("Escape");
  await expect(action(page, "Tag")).toBeFocused();
  await expect(selected(page).first()).toContainText("Hot +1");
  await expect(selected(page).last()).toContainText("Upsell +2");
  await page.keyboard.press("Escape");
  await expect(bar(page)).toHaveCount(0);
  await table(page).getByRole("button", { name: "Bluefin Studio" }).click();
  const details = page
    .locator("aside")
    .filter({ has: page.getByRole("heading", { name: "Bluefin Studio" }) });
  await expect(details.getByText("Hot", { exact: true })).toBeVisible();
  await expect(
    details.getByText("Partner", { exact: true }).first()
  ).toBeVisible();
  await expect(
    details.getByText("Upsell", { exact: true }).first()
  ).toBeVisible();
});

test("Copy and Export use the checked rows, View exports all current results", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (text: string) => {
          document.documentElement.dataset.copied = text;
          return Promise.resolve();
        },
      },
    });
  });
  await selectPair(page);
  await action(page, "Copy").click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-copied",
    "lead_001\tCopperleaf Dental\tQualified\nlead_002\tBluefin Studio\tNew"
  );
  const download = page.waitForEvent("download");
  await action(page, "Export").click();
  const csv = readFileSync(await (await download).path(), "utf8")
    .trim()
    .split("\r\n");
  expect(csv).toHaveLength(3);
  expect(csv[1]).toContain("lead_001,Copperleaf Dental,Qualified");
  expect(csv[1]).toContain('"Nov 1, 2026"');
  expect(csv[1]).toContain("Upsell");
  expect(csv[2]).toContain("lead_002,Bluefin Studio,New");
  await page.getByRole("button", { name: VIEW }).click();
  const full = page.waitForEvent("download");
  await page.getByRole("option", { name: "Export as CSV" }).click();
  expect(
    readFileSync(await (await full).path(), "utf8")
      .trim()
      .split("\r\n")
  ).toHaveLength(33);
});

test("narrowing the list drops hidden rows from delete and Undo restores edits", async ({
  page,
}) => {
  await selectPair(page);
  const search = page.getByRole("searchbox", { name: "Search leads" });
  await search.fill("Bluefin");
  await search.clear();
  await expect(bar(page)).toHaveAccessibleName("1 lead selected");
  await action(page, "Tag").click();
  await page.getByRole("menuitemcheckbox", { name: "Enterprise" }).click();
  await page.keyboard.press("Escape");
  await action(page, "Delete").click();
  await expect(selected(page)).toHaveCount(1);
  await action(page, "Delete 1?").click();
  await expect(bar(page)).toHaveCount(0);
  await expect(table(page).locator("tbody tr")).toHaveCount(31);
  const bluefin = table(page)
    .locator("tbody tr")
    .filter({ hasText: "Bluefin Studio" });
  await expect(bluefin).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(bluefin).toContainText("Enterprise");
  await expect(table(page).locator("tbody tr")).toHaveCount(32);
  await expect(selected(page)).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const width of [1440, 375]) {
    test(`bar stays dark and clears the totals in ${colorScheme} mode at ${width}px`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await selectPair(page);
      await page.setViewportSize({ width, height: 800 });
      const toolbar = bar(page);
      await expect(toolbar).toBeInViewport({ ratio: 1 });
      const fill = await toolbar.evaluate((el) => {
        const ctx = document.createElement("canvas").getContext("2d");
        if (!ctx) {
          throw new Error("No canvas");
        }
        ctx.fillStyle = getComputedStyle(el).backgroundColor;
        ctx.fillRect(0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data);
      });
      expect(fill[3]).toBe(255);
      expect(Math.max(...fill.slice(0, 3))).toBeLessThan(100);
      const bottom = await toolbar.evaluate(
        (el) => el.getBoundingClientRect().bottom
      );
      const totals = page.getByRole("table", { name: "Lead totals" });
      expect(bottom).toBeLessThan(
        await totals.evaluate((el) => el.getBoundingClientRect().top)
      );
      await action(page, "Clear selection").click();
      await expect(selected(page)).toHaveCount(0);
    });
  }
}

test("reassigning all My leads empties the view and updates the sidebar", async ({
  page,
}) => {
  await gotoPreview(page, "block-leads-01");
  await page.getByRole("button", { name: "My leads 6" }).click();
  await page.getByRole("checkbox", { name: "Select all leads" }).click();
  await expect(bar(page)).toHaveAccessibleName("6 leads selected");
  await action(page, "Owner").click();
  await page.getByRole("menuitemradio", { name: "Bruno Silva" }).click();
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByText("No leads yet")).toBeVisible();
  await expect(page.getByRole("button", { name: "My leads 0" })).toBeVisible();
  await expect(
    page.locator('[data-slot="sidebar-menu-badge"]').last()
  ).toHaveText("0");
});

test("a refused clipboard write reports failure without dropping the selection", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await selectPair(page);
  await action(page, "Copy").click();
  await expect(page.locator('[data-slot="selection-bar-status"]')).toHaveText(
    "Copy failed"
  );
  await expect(selected(page)).toHaveCount(2);
});
