import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const AT_PREFERENCES = /#preferences$/;
const AT_THEME = /#preferences-theme$/;
const SYSTEM = /System/;
const DARK = /Dark/;

test.describe("settings-02", () => {
  test("the nav switches pages through the URL hash", async ({ page }) => {
    await gotoPreview(page, "block-settings-02");
    const nav = page.getByRole("navigation", { name: "Settings" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Profile" })
    ).toBeVisible();
    await nav.getByRole("link", { name: "Preferences" }).click();
    await expect(page).toHaveURL(AT_PREFERENCES);
    await expect(
      page.getByRole("heading", { level: 1, name: "Preferences" })
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Preferences" })
    ).toHaveAttribute("aria-current", "page");

    await page.goBack();
    await expect(
      page.getByRole("heading", { level: 1, name: "Profile" })
    ).toBeVisible();
  });

  test("/ searches every setting and lands on the row", async ({ page }) => {
    await gotoPreview(page, "block-settings-02");
    await page.keyboard.press("/");
    const dialog = page.getByRole("dialog", { name: "Search settings" });
    await expect(dialog).toBeVisible();

    await page.keyboard.type("dark mode");
    await expect(dialog.getByRole("option")).toHaveText(["Theme"]);
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(AT_THEME);
    const row = page.locator("#setting-preferences-theme");
    await expect(row).toHaveAttribute("data-highlighted", "");
    await expect(row).toBeInViewport();
    await expect(page.getByRole("radio", { name: SYSTEM })).toBeFocused();
  });

  test("/ typed into a field stays in the field", async ({ page }) => {
    await gotoPreview(page, "block-settings-02");
    const title = page.getByLabel("Job title");
    await title.fill("");
    await title.type("R&D / Platform");
    await expect(title).toHaveValue("R&D / Platform");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("a deep link opens the page and points at the setting", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#preferences-time-zone");
    await expect(
      page.getByRole("heading", { level: 1, name: "Preferences" })
    ).toBeVisible();
    await expect(
      page.locator("#setting-preferences-time-zone")
    ).toBeInViewport();
  });

  test("Profile saves only real changes, and validates on submit", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#profile");
    const bar = page.getByRole("region", { name: "Unsaved changes" });
    const name = page.getByLabel("Full name");

    await name.fill("Ada Lovelace ");
    await expect(bar).toBeHidden();

    await name.fill("");
    await bar.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Enter your name.")).toBeVisible();

    await name.fill("Ada King");
    await bar.getByRole("button", { name: "Save changes" }).click();
    await expect(bar).toBeHidden();
    await expect(page.getByRole("status")).toHaveText("Profile saved.");
    await expect(page.getByText("Ada King").first()).toBeVisible();

    await name.fill("Someone else");
    await bar.getByRole("button", { name: "Discard" }).click();
    await expect(name).toHaveValue("Ada King");
  });

  test("saved values survive switching pages", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#preferences");
    const nav = page.getByRole("navigation", { name: "Settings" });
    await page.getByRole("radio", { name: DARK }).click();

    await nav.getByRole("link", { name: "Profile" }).click();
    await page.getByLabel("Full name").fill("Ada King");
    await page
      .getByRole("region", { name: "Unsaved changes" })
      .getByRole("button", { name: "Save changes" })
      .click();

    await nav.getByRole("link", { name: "Preferences" }).click();
    await expect(page.getByRole("radio", { name: DARK })).toBeChecked();
    await nav.getByRole("link", { name: "Profile" }).click();
    await expect(page.getByLabel("Full name")).toHaveValue("Ada King");
  });

  test("names each nav group", async ({ page }) => {
    await gotoPreview(page, "block-settings-02");
    await expect(
      page
        .getByRole("navigation", { name: "Settings" })
        .getByRole("list", { name: "My settings" })
    ).toBeVisible();
  });

  test("asks for the email typed back before deleting", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#profile");
    await page.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("alertdialog");
    const confirm = dialog.getByRole("button", { name: "Delete account" });

    await expect(confirm).toBeDisabled();
    await dialog
      .getByLabel("Type your email to confirm")
      .fill("ADA@keystoneui.io");
    await confirm.click();
    await expect(
      page.getByText("Account scheduled for deletion")
    ).toBeVisible();
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { height: 844, width: 390 } });

    test("the nav lives in a drawer that closes on navigation", async ({
      page,
    }) => {
      await gotoPreview(page, "block-settings-02");
      await page.getByRole("button", { name: "Open settings menu" }).click();
      const drawer = page.getByRole("dialog", { name: "Settings" });
      await drawer.getByRole("link", { name: "Preferences" }).click();
      await expect(drawer).toBeHidden();
      await expect(
        page.getByRole("heading", { level: 1, name: "Preferences" })
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      ).toBe(true);
    });
  });
});
