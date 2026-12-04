import { expect, type Page, test } from "@playwright/test";

/**
 * The preview has to show the two k2 settings, which no unit test can see:
 * a heading font reaches the titles (they read `--font-heading` and inherit
 * the body font without it), and compact density moves the controls one
 * rung down the ladder. Both are URL state, so the test loads them directly.
 */

const PREVIEW = "#theme-preview";
const TITLE = `${PREVIEW} [data-slot="card-title"]`;
const SOURCE_SERIF = /Source Serif 4/;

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
