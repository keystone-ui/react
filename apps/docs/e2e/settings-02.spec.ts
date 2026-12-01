import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const AT_PREFERENCES = /#preferences$/;
const AT_THEME = /#preferences-theme$/;
const SYSTEM = /System/;
const DARK = /Dark/;
const GRACE = /Grace Hopper/;
const FREE = /^Free/;
const BUSINESS = /^Business/;
const FULL_KEY = /^ks_live_[A-Za-z0-9]{32}$/;
const NIGHTLY = /Nightly export/;
const CHANGED_PLAN = /changed the plan to/;
const JUST_MINE = /^Just mine/;
const BILLING_CHIP = /^Billing/;
const CONNECTED_CHIP = /^Connected/;
const AVAILABLE_HEADING = /^Available/;
const AUDIT_ROW = /Billing · IP/;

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
    await page.locator('label[for="preferences-theme-dark"]').click();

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
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("Account scheduled for deletion")
    ).toBeVisible();
  });

  test("People invites only addresses that can join", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#people");
    await page.getByRole("button", { name: "Invite people" }).click();
    const dialog = page.getByRole("dialog", { name: "Invite people" });
    await dialog
      .getByLabel("Email addresses")
      .fill("ana@keystoneui.io, grace@keystoneui.io eve@gmail.com nope");
    await expect(dialog.getByText("Not an email address: nope.")).toBeVisible();
    await expect(
      dialog.getByText(
        "Already in the workspace or invited: grace@keystoneui.io."
      )
    ).toBeVisible();
    await expect(
      dialog.getByText("Outside your allowed domains", { exact: false })
    ).toContainText("eve@gmail.com");
    await dialog.getByRole("button", { name: "Send invitation" }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("ana@keystoneui.io", { exact: true })
    ).toBeVisible();
  });

  test("ownership moves only by transfer", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#general");
    // Hand ownership to Grace, so you are the only other admin.
    await page.getByLabel("New owner").click();
    await page.getByRole("option", { name: "Grace Hopper" }).click();
    await page.getByRole("button", { name: "Transfer", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Transfer ownership" })
      .click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(
      page.getByText("Grace Hopper owns this workspace.", { exact: false })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Delete workspace" })
    ).toBeDisabled();

    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "People" })
      .click();
    const grace = page.getByRole("row", { name: GRACE });
    await expect(grace.getByText("Owner")).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "Role for Ada Lovelace" })
    ).toContainText("Admin");
    await page
      .getByRole("button", { name: "More actions for Grace Hopper" })
      .click();
    await page.getByRole("menuitem", { name: "Remove from workspace" }).click();
    await expect(
      page.getByText("Transfer ownership before removing the owner.")
    ).toBeVisible();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
  });

  test("General checks the workspace URL on save", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#general");
    const url = page.getByLabel("Workspace URL");
    await url.fill("globex");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(
      page.getByText("Another workspace already uses “globex”.")
    ).toBeVisible();
    await url.fill("Babbage Labs");
    await url.blur();
    await expect(url).toHaveValue("babbage-labs");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status")).toHaveText("Workspace saved.");
  });

  test("Security tidies a pasted domain, and People respects it", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#security");
    const domain = page.getByLabel("Add a domain");
    await domain.fill("not a domain");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Enter a domain like acme.com.")).toBeVisible();
    await domain.fill("https://Analytical.org/team");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(
      page.getByText("analytical.org", { exact: true })
    ).toBeVisible();

    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "People" })
      .click();
    await page.getByRole("button", { name: "Invite people" }).click();
    const dialog = page.getByRole("dialog", { name: "Invite people" });
    await dialog.getByLabel("Email addresses").fill("babbage@analytical.org");
    await expect(
      dialog.getByRole("button", { name: "Send invitation" })
    ).toBeEnabled();
  });

  test("Notifications keep a locked channel on", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#notifications");
    const locked = page.getByRole("checkbox", {
      name: "Email: Security alerts",
    });
    await expect(locked).toBeChecked();
    await expect(locked).toBeDisabled();

    const push = page.getByRole("checkbox", { name: "Push: Comments" });
    await push.click();
    await expect(push).toBeChecked();
    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "Profile" })
      .click();
    await page
      .getByRole("navigation", { name: "Settings" })
      .getByRole("link", { name: "Notifications" })
      .click();
    await expect(
      page.getByRole("checkbox", { name: "Push: Comments" })
    ).toBeChecked();
  });

  test("Billing refuses a plan that would lock people out", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#billing");
    await page.getByRole("button", { name: "Change plan" }).click();
    const dialog = page.getByRole("dialog", { name: "Change plan" });
    await dialog.getByRole("radio", { name: FREE }).click();
    await expect(
      dialog.getByText("Free holds 3 people and you have 6.", { exact: false })
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Downgrade to Free" })
    ).toBeDisabled();

    await dialog.getByRole("radio", { name: BUSINESS }).click();
    await expect(dialog.getByText("New bill:")).toContainText("£120");
    await dialog.getByRole("button", { name: "Upgrade to Business" }).click();
    await expect(dialog).toBeHidden();
    const subscription = page.getByRole("region", {
      name: "Current subscription",
    });
    await expect(subscription).toContainText("Business");
    await expect(subscription).toContainText("£120 / mo");
  });

  test("the default card cannot be removed", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#billing");
    await page
      .getByRole("button", { name: "More actions for Visa ending 0323" })
      .click();
    await expect(
      page.getByRole("menuitem", { name: "Remove card" })
    ).toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Escape");
    await page
      .getByRole("button", { name: "More actions for Mastercard ending 9686" })
      .click();
    await page.getByRole("menuitem", { name: "Make default" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "Mastercard" })
    ).toContainText("Default");
  });

  test("Tags rename, hide and refuse a duplicate name", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#tags");
    await page.getByRole("button", { name: "New tag" }).click();
    const dialog = page.getByRole("dialog", { name: "New tag" });
    await dialog.getByLabel("Name").fill(" b2b ");
    await dialog.getByRole("button", { name: "Create tag" }).click();
    await expect(
      dialog.getByText("There is already a tag called “B2B”.")
    ).toBeVisible();
    await dialog.getByLabel("Name").fill("Fintech");
    await dialog.getByRole("radio", { name: "Green" }).click();
    await dialog.getByRole("button", { name: "Create tag" }).click();
    await expect(dialog).toBeHidden();
    const fintech = page.getByRole("listitem").filter({ hasText: "Fintech" });
    await expect(fintech).toContainText("0 records");

    // The row's color tile opens the picker; a choice applies at once.
    await page.getByRole("button", { name: "Change color of B2B" }).click();
    await page.getByRole("radio", { name: "Red" }).click();
    await expect(
      page.getByRole("button", { name: "Change color of B2B" }).locator("span")
    ).toHaveCSS("background-color", "rgb(248, 113, 113)");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Hide B2C" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "B2C" })
    ).toContainText("Hidden");
  });

  test("AI agents switch, set what they read, and save instructions", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#ai-agents");
    // The default agent stays on; the others switch.
    await expect(
      page.getByRole("switch", {
        name: "Assistant is the default agent and stays on",
      })
    ).toBeDisabled();
    const writer = page.getByRole("switch", { name: "Writer on" });
    await expect(writer).not.toBeChecked();
    await writer.click();
    await expect(writer).toBeChecked();

    // The default agent starts open: a source applies at once.
    const summary = page.getByText("Balanced · 5 data sources");
    await expect(summary).toBeVisible();
    await page.getByRole("button", { name: "Billing", exact: true }).click();
    await expect(page.getByText("Balanced · 6 data sources")).toBeVisible();

    // Instructions wait for Save.
    const instructions = page.getByRole("textbox", { name: "Instructions" });
    await instructions.fill("Answer in two sentences.");
    await page.getByRole("button", { name: "Save instructions" }).click();
    await expect(
      page.getByRole("button", { name: "Save instructions" })
    ).toBeHidden();

    // A custom agent can be created, and deleted.
    await page.getByRole("button", { name: "New agent" }).click();
    const dialog = page.getByRole("dialog", { name: "New agent" });
    await dialog.getByLabel("Name").fill("assistant");
    await dialog.getByRole("button", { name: "Create agent" }).click();
    await expect(
      dialog.getByText("An agent already has this name.")
    ).toBeVisible();
    await dialog.getByLabel("Name").fill("Support triage");
    await dialog.getByRole("button", { name: "Create agent" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Balanced · 1 data source")).toBeVisible();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete agent" })
      .click();
    await expect(page.getByText("Support triage")).toBeHidden();
  });

  test("Apps filter, connect in three steps, and disconnect", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#apps");
    await expect(
      page.getByRole("heading", { name: AVAILABLE_HEADING })
    ).toBeVisible();
    await page
      .getByRole("searchbox", { name: "Search apps" })
      .fill("pull requests");
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(page.getByRole("article")).toHaveAccessibleName("GitHub");
    await page.getByRole("searchbox", { name: "Search apps" }).fill("");

    await page.getByRole("button", { name: "Connect Linear" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Continue" }).click();
    await expect(
      dialog.getByText("Enter the account you sign in with.")
    ).toBeVisible();
    await dialog.getByLabel("Linear account").fill("ada@keystoneui.io");
    await dialog.getByRole("button", { name: "Continue" }).click();
    await expect(dialog).toContainText("Signed in as ada@keystoneui.io");
    await dialog.getByRole("switch", { name: "Read issues" }).click();
    await dialog.getByRole("switch", { name: "Create issues" }).click();
    await dialog.getByRole("button", { name: "Continue" }).click();
    await expect(dialog.getByText("at least one")).toBeVisible();
    await dialog.getByRole("switch", { name: "Read issues" }).click();
    await dialog.getByRole("button", { name: "Continue" }).click();
    await expect(
      dialog.getByRole("checkbox", { name: "Assistant" })
    ).toBeChecked();
    await dialog.getByRole("button", { name: "Connect Linear" }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("radio", { name: CONNECTED_CHIP }).click();
    await expect(page.getByRole("article")).toHaveCount(3);
    await page.getByRole("button", { name: "Manage Linear" }).click();
    await page.getByRole("menuitem", { name: "Disconnect" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Disconnect" })
      .click();
    await expect(page.getByRole("article")).toHaveCount(2);
  });

  test("Slack presets and the custom list agree", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#notifications");
    const card = page.locator("#setting-notifications-slack");
    await expect(card).toContainText("Custom · 2 of 6");
    await page.getByRole("combobox", { name: "Slack preset" }).click();
    await page.getByRole("option", { name: JUST_MINE }).click();
    await expect(card).toContainText("Just mine · 2 of 6");
    await page.getByRole("button", { name: "Choose Slack updates" }).click();
    await page.getByRole("checkbox", { name: "Daily digest" }).click();
    await page.keyboard.press("Escape");
    await expect(card).toContainText("Custom · 3 of 6");
  });

  test("a new API key shows once, then only masked", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#api-keys");
    await page.getByRole("button", { name: "Create key" }).click();
    const dialog = page.getByRole("dialog", { name: "Create an API key" });
    await dialog.getByRole("button", { name: "Create key" }).click();
    await expect(
      dialog.getByText("Name the key after what uses it.")
    ).toBeVisible();
    await dialog.getByLabel("Name").fill("Nightly export");
    await dialog.getByRole("button", { name: "Create key" }).click();

    const shown = page.getByRole("dialog", { name: "Copy your new key" });
    const key = await shown.getByLabel("API key", { exact: true }).inputValue();
    expect(key).toMatch(FULL_KEY);
    await shown.getByRole("button", { name: "I've saved it" }).click();

    const row = page.getByRole("row", { name: NIGHTLY });
    await expect(row).toContainText(`ks_live_…${key.slice(-4)}`);
    await expect(row).toContainText("Never");
  });

  test("webhooks accept only public https endpoints", async ({ page }) => {
    await gotoPreview(page, "block-settings-02", "#api-keys");
    await page.getByRole("button", { name: "Add endpoint" }).click();
    const dialog = page.getByRole("dialog", { name: "Add an endpoint" });
    await dialog.getByLabel("Endpoint URL").fill("http://localhost:3000/hook");
    await dialog.getByRole("button", { name: "Add endpoint" }).click();
    await expect(
      dialog.getByText("Use an https:// address, so events travel encrypted.")
    ).toBeVisible();
    await expect(dialog.getByText("Pick at least one event.")).toBeVisible();
    await dialog
      .getByLabel("Endpoint URL")
      .fill("https://example.com/keystone");
    await dialog.getByRole("checkbox", { name: "Invoice paid" }).click();
    await dialog.getByRole("button", { name: "Add endpoint" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("https://example.com/keystone")).toBeVisible();
  });

  test("the audit log filters, and opens an event's changes", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02", "#audit-log");
    await page
      .getByRole("radiogroup", { name: "Kind of event" })
      .getByRole("radio", { name: BILLING_CHIP })
      .click();
    await expect(page.getByRole("button", { name: AUDIT_ROW })).toHaveCount(1);
    await page.getByRole("button", { name: CHANGED_PLAN }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("Billing cycle")).toBeVisible();
    await expect(drawer.getByText("Free", { exact: true })).toBeVisible();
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
