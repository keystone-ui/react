import { expect, test } from "@playwright/test";

/**
 * Every top-level section shares one site header.
 *
 * `/blocks` shipped with no header, nav or footer: it lived outside the
 * `(home)` route group, so only the bare root layout wrapped it, and the
 * "Blocks" link in the navbar dead-ended on a page with no way back. The
 * header is asserted to appear exactly once, which also guards against a
 * nested layout wrapping `HomeLayout` a second time.
 */

const SECTIONS = ["/", "/gallery", "/blocks", "/theme-builder"];

test.describe("top-level sections render the site header", () => {
  for (const path of SECTIONS) {
    test(`${path} shows the shared header exactly once`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("header#nd-nav")).toHaveCount(1);
      await expect(
        page.locator("header#nd-nav").getByRole("link", { name: "Blocks" })
      ).toBeVisible();
    });
  }
});

// The builder's own row opened with a second "Keystone UI" link under the
// site's logo, so a phone showed the brand twice, in what read as two
// headers, and the page had no heading or title of its own.
test("the theme builder names the page instead of repeating the brand", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder");
  await expect(page).toHaveTitle("Theme builder | Keystone UI");
  await expect(
    page.getByRole("heading", { level: 1, name: "Theme builder" })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Keystone UI", exact: true })
  ).toHaveCount(1);
  // The nav link right above the heading spells it the same way.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(
    page
      .locator("header#nd-nav")
      .getByRole("link", { name: "Theme builder", exact: true })
  ).toBeVisible();
});

// Descriptions run from one line to six, so each card in a row put its
// category tag at a different height. Three lines at most, and the tag sits
// on the card's foot, level with its neighbours'.
test.describe("the blocks index", () => {
  for (const width of [768, 1440]) {
    test(`lines up the cards in a row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/blocks");
      const cards = await page
        .locator('main a[href^="/docs/blocks/"]')
        .evaluateAll((links) =>
          links.map((link) => {
            const description = link.querySelector("p");
            const lines = description
              ? Math.round(
                  description.getBoundingClientRect().height /
                    Number.parseFloat(getComputedStyle(description).lineHeight)
                )
              : 0;
            return {
              name: link.getAttribute("href"),
              top: Math.round(link.getBoundingClientRect().top),
              tagBottom: Math.round(
                link.lastElementChild?.getBoundingClientRect().bottom ?? 0
              ),
              lines,
            };
          })
        );
      expect(cards.length).toBeGreaterThan(3);
      for (const card of cards) {
        expect(
          card.lines,
          `${card.name} description lines`
        ).toBeLessThanOrEqual(3);
      }
      const rows = new Map<number, number[]>();
      for (const card of cards) {
        rows.set(card.top, [...(rows.get(card.top) ?? []), card.tagBottom]);
      }
      for (const [top, bottoms] of rows) {
        expect(
          Math.max(...bottoms) - Math.min(...bottoms),
          `tags in the row at ${top}px`
        ).toBeLessThanOrEqual(1);
      }
    });
  }
});
