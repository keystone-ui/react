import { expect, type Page, test } from "@playwright/test";

/**
 * The preview has to show the two k2 settings, which no unit test can see:
 * a heading font reaches the titles (they read `--font-heading` and inherit
 * the body font without it), and compact density moves the controls one
 * rung down the ladder. Both are URL state, so most tests load them
 * directly; one drives the selects themselves.
 */

const PREVIEW = "#theme-preview";
const TITLE = `${PREVIEW} [data-slot="card-title"]`;
// THEME_STYLE_ID in theme-builder/constants.ts.
const THEME_STYLE = "style#theme-builder-css";
const SOURCE_SERIF = /Source Serif 4/;
const DEFAULT_K1 = "k1_zinc_0.21_0.006_285.885_default_geist";
const K2 = "k2_zinc_0.21_0.006_285.885_default_geist_source-serif_compact";
const HEADING_PARAM = /[?&]heading=source-serif/;
const DENSITY_PARAM = /[?&]density=compact/;
const ANY_K2_PARAM = /[?&](heading|density)=/;

/** The select under one of the builder's control labels. */
function control(page: Page, label: string) {
  return page
    .getByText(label, { exact: true })
    .locator("..")
    .locator('[data-slot="select-trigger"]');
}

/** The text the select's trigger shows, without its chevron. */
function shown(page: Page, label: string) {
  return control(page, label).locator('[data-slot="select-value"]');
}

async function choose(page: Page, label: string, option: string) {
  await control(page, label).click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(shown(page, label)).toHaveText(option);
}

function preview(page: Page) {
  const root = page.locator(PREVIEW);
  return {
    // The "View Event" button is a default-size Button (the md rung).
    button: root.getByRole("button", { name: "View Event" }),
    title: page.locator(TITLE, { hasText: "Design systems meetup" }),
  };
}

function fontFamily(page: Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily);
}

test("titles inherit the body font until a heading font is set", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  const { title } = preview(page);
  await expect(title).toBeVisible();
  // The builder injects the theme (and its font variables) in an effect
  // after hydration. On a slow runner the title is visible before that, and
  // a body font read then is the site's, not the theme's.
  await expect(page.locator(THEME_STYLE)).toBeAttached();
  const body = await fontFamily(page, PREVIEW);
  await expect
    .poll(() => title.evaluate((el) => getComputedStyle(el).fontFamily))
    .toBe(body);
});

test("a heading font reaches the preview's titles", async ({ page }) => {
  await page.goto("/theme-builder?heading=source-serif");
  const { title } = preview(page);
  await expect(title).toBeVisible();
  await expect
    .poll(() => title.evaluate((el) => getComputedStyle(el).fontFamily))
    .toMatch(SOURCE_SERIF);
  // The body font stays where it was.
  expect(await fontFamily(page, PREVIEW)).not.toMatch(SOURCE_SERIF);
});

test("compact density moves the preview's controls one rung down", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  const { button } = preview(page);
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(40);

  await page.goto("/theme-builder?density=compact");
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(32);
});

test("the selects set the k2 settings and clear them again", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  // Each trigger shows its option's label, not the raw value.
  await expect(shown(page, "Body font")).toHaveText("Geist");
  await expect(shown(page, "Radius")).toHaveText("Default");
  await expect(shown(page, "Heading font")).toHaveText("Same as body");
  await expect(shown(page, "Density")).toHaveText("Default");

  await page.getByTitle("View CSS code").click();
  // The panel also shows the font items alone and the CSS, whose header
  // names them, so pick the install command by its slot.
  const install = page.locator('[data-slot="theme-install-command"]');
  const fonts = page.locator('[data-slot="theme-font-install-command"]');
  // Every code's item depends on its font items itself.
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${DEFAULT_K1}.json`
  );
  await expect(fonts).toHaveText(
    "npx shadcn@latest add https://keystoneui.io/r/font-geist.json"
  );

  await choose(page, "Heading font", "Source Serif 4");
  await expect(page).toHaveURL(HEADING_PARAM);
  await choose(page, "Density", "Compact");
  await expect(page).toHaveURL(DENSITY_PARAM);
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${K2}.json`
  );
  await expect(fonts).toHaveText(
    "npx shadcn@latest add https://keystoneui.io/r/font-geist.json https://keystoneui.io/r/font-heading-source-serif.json"
  );

  await choose(page, "Heading font", "Same as body");
  await choose(page, "Density", "Default");
  await expect(page).not.toHaveURL(ANY_K2_PARAM);
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${DEFAULT_K1}.json`
  );
});

/**
 * The command truncates, with the whole command as its title; its row, copy
 * button included, never overflows.
 */
async function expectRowFits(page: Page, slot: string) {
  const command = page.locator(`[data-slot="${slot}"]`);
  await expect(command).toBeVisible();
  await expect(command).toHaveAttribute(
    "title",
    (await command.textContent()) ?? ""
  );
  const row = command.locator("..");
  const overflow = await row.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow, slot).toBeLessThanOrEqual(0);
  await expect(row.getByRole("button")).toBeInViewport();
}

test("the install rows fit the code panel on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder?heading=source-serif");
  await page.getByTitle("View CSS code").click();
  await expectRowFits(page, "theme-install-command");
  await expectRowFits(page, "theme-font-install-command");
});

// One row on a phone, scrolling sideways inside its Reel: wrapped, the
// controls took three rows and squeezed the preview
// (e2e/mobile-native.spec.ts measures that). The page itself never
// scrolls sideways, and the last control can be scrolled to.
test("the control row scrolls on a phone instead of overflowing the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder");
  await expect(control(page, "Density")).toBeVisible();
  const scroller = page.locator('[data-app-shell] [data-slot="reel-viewport"]');
  const rowOverflow = await scroller.evaluate(
    (el) => el.scrollWidth - el.clientWidth
  );
  expect(rowOverflow).toBeGreaterThan(0);
  const pageOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );
  expect(pageOverflow).toBeLessThanOrEqual(0);
  await control(page, "Density").scrollIntoViewIfNeeded();
  await expect(control(page, "Density")).toBeInViewport({ ratio: 1 });
});
