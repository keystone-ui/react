import { expect, test } from "@playwright/test";
import { gotoPreview } from "./preview";

test("overflow arrows scroll without switching views and keyboard selection reveals the active button", async ({
  page,
}) => {
  await gotoPreview(page, "view-switcher-overflow");
  const group = page.getByRole("group", { name: "Saved views" });
  const open = group.getByRole("button", { name: "Open 26" });
  const all = group.getByRole("button", { name: "All 32" });
  const forward = page.locator(
    'span[data-side="end"]:has(> [data-slot="reel-arrow"])'
  );
  await expect(forward).toBeVisible();
  await forward.click();
  await expect(all).toBeInViewport({ ratio: 0.99 });
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await all.click();
  await expect(all).toHaveAttribute("aria-pressed", "true");
  await open.focus();
  await page.keyboard.press("Space");
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await expect(open).toBeInViewport({ ratio: 0.99 });
});

test("view counts follow search and field filters even when the active view has no matches", async ({
  page,
}) => {
  await gotoPreview(page, "view-switcher-with-filters");
  const group = page.getByRole("group", { name: "Episode views" });
  await group.getByRole("button", { name: "Draft 1" }).click();
  await expect(page.getByText("City briefing")).toBeVisible();
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("option", { name: "Channel" }).click();
  await page.getByRole("option", { name: "News" }).click();
  await page.keyboard.press("Escape");
  await expect(group.getByRole("button", { name: "All 2" })).toBeVisible();
  await page.getByRole("textbox", { name: "Search episodes" }).fill("evening");
  await expect(
    group.getByRole("button", { name: "Draft 0", pressed: true })
  ).toBeVisible();
  await expect(page.getByText("No matching episodes")).toBeVisible();
  await group.getByRole("button", { name: "Published 1" }).click();
  await expect(page.getByText("Evening headlines")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Search episodes" })
  ).toHaveValue("evening");
});
