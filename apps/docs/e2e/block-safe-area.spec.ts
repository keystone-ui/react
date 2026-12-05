import { expect, type Locator, type Page, test } from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * The blocks' parts pinned to the bottom of the screen stay clear of a
 * phone's home indicator, and the sidebar's phone sheet clears the status bar
 * too. Held sideways, the sidebar rail stays beside the content the page has
 * padded clear of the notch. The insets reach a page only when it sets
 * `viewport-fit=cover`, which the docs site does, padding its body by the
 * side insets as the mobile viewport guide says; Chromium's override sets
 * them without the meta tag.
 */

// An iPhone 15 upright, and held sideways with the notch on the left.
const PHONE = { width: 390, height: 844 };
const INSETS = { top: 47, bottom: 34 };
// Half a pixel for rounding: a part that pads exactly by the inset ends on
// the line.
const SAFE_BOTTOM = PHONE.height - INSETS.bottom + 0.5;
const SIDEWAYS = { width: 844, height: 390 };
const SIDEWAYS_INSETS = { left: 47, right: 47, bottom: 21 };

async function onNotchedPhone(
  page: Page,
  viewport: { width: number; height: number } = PHONE,
  insets: Record<string, number> = INSETS
) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets });
  await page.setViewportSize(viewport);
}

/** The bottom edge of the element, once any animation on it has ended. */
async function bottomOf(locator: Locator) {
  await locator.evaluate((el) =>
    Promise.all(
      el.getAnimations({ subtree: true }).map((animation) => animation.finished)
    )
  );
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error("no box");
  }
  return box.y + box.height;
}

test.describe("blocks on a notched phone", () => {
  test("chat-01's prompt sits above the home indicator", async ({ page }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-chat-01");
    const prompt = page.locator('[data-slot="prompt-input"]').last();
    expect(await bottomOf(prompt)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("agent-01's prompt sits above the home indicator", async ({ page }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-agent-01");
    const prompt = page.locator('[data-slot="prompt-input"]').last();
    expect(await bottomOf(prompt)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("settings-02's unsaved-changes bar sits above the home indicator", async ({
    page,
  }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-settings-02", "#profile");
    await page.getByLabel("Full name").fill("Ada King");
    const bar = page.getByRole("region", { name: "Unsaved changes" });
    await expect(bar).toBeVisible();
    const save = bar.getByRole("button", { name: "Save changes" });
    expect(await bottomOf(save)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("leads-01's totals row sits above the home indicator", async ({
    page,
  }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-leads-01");
    const totals = page.getByRole("table", { name: "Lead totals" });
    await expect(totals).toBeVisible();
    expect(await bottomOf(totals)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("leads-01's email composer and its minimized bar sit above the home indicator", async ({
    page,
  }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-leads-01");
    await page.locator("[data-open-lead]").first().click();
    await page.getByRole("button", { name: "Email", exact: true }).click();

    const composer = page.getByRole("dialog", { name: "New email" });
    await expect(composer).toBeVisible();
    const send = composer.getByRole("button", { name: "Send" });
    expect(await bottomOf(send)).toBeLessThanOrEqual(SAFE_BOTTOM);

    await composer.getByRole("button", { name: "Open as" }).click();
    await page.getByRole("menuitem", { name: "Minimize" }).click();
    const restore = page.getByRole("button", { name: "Restore" });
    await expect(restore).toBeVisible();
    const bar = page.getByRole("dialog", { name: "New email" });
    expect(await bottomOf(bar)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("admin-01's sidebar sheet clears the status bar and home indicator", async ({
    page,
  }) => {
    await onNotchedPhone(page);
    await gotoPreview(page, "block-admin-01");
    await page.getByRole("button", { name: "Toggle Sidebar" }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await sheet.evaluate((el) =>
      Promise.all(
        el
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      )
    );
    const header = await sheet
      .locator('[data-slot="sidebar-header"]')
      .boundingBox();
    expect(header?.y).toBeGreaterThanOrEqual(INSETS.top);
    const footer = sheet.locator('[data-slot="sidebar-footer"]');
    expect(await bottomOf(footer)).toBeLessThanOrEqual(SAFE_BOTTOM);
  });

  test("admin-01's sidebar rail stays beside the content held sideways", async ({
    page,
  }) => {
    await onNotchedPhone(page, SIDEWAYS, SIDEWAYS_INSETS);
    await gotoPreview(page, "block-admin-01");
    const rail = page.locator('[data-slot="sidebar-container"]');
    await expect(rail).toBeVisible();
    const railBox = await rail.boundingBox();
    const gapBox = await page
      .locator('[data-slot="sidebar-gap"]')
      .boundingBox();
    // The page pads its body by the notch's inset; the rail, fixed to the
    // screen, starts at the same edge as the gap that holds its place.
    expect(railBox?.x).toBeGreaterThanOrEqual(SIDEWAYS_INSETS.left);
    expect(Math.abs((railBox?.x ?? 0) - (gapBox?.x ?? 0))).toBeLessThan(1);
    // The footer runs to the screen's edge; what it holds stops short of
    // the home indicator.
    const account = rail.locator('[data-slot="sidebar-footer"] > *').last();
    expect(await bottomOf(account)).toBeLessThanOrEqual(
      SIDEWAYS.height - SIDEWAYS_INSETS.bottom + 0.5
    );
  });
});
