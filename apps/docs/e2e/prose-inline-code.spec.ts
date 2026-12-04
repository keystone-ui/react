import { expect, test } from "@playwright/test";

/**
 * Inline code in prose wraps inside the article on a phone.
 *
 * The longest unbreakable run of inline code in the docs is
 * `new Intl.RelativeTimeFormat(locale).format(value, unit)` on the
 * RelativeTime page: about 350px of monospace against a content column of
 * about 288px at 320px. Without `overflow-wrap: anywhere` it runs past the
 * column, giving the page a sideways scroll or running past the article's
 * edge where a parent clips it. `overflow.spec.ts` measures only the page's
 * width, so this measures the element itself.
 */

const CODE = "new Intl.RelativeTimeFormat(locale).format(value, unit)";

// 1px for subpixel rounding.
const TOLERANCE = 1;

test("inline code in prose stays inside the article at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ height: 800, width: 320 });
  await page.goto("/docs/components/relative-time");

  const code = page.locator("article code").filter({ hasText: CODE }).first();
  await expect(code).toBeAttached();

  const overflow = await code.evaluate((element) => {
    const article = element.closest("article");
    if (!article) {
      return { article: Number.NaN, page: Number.NaN };
    }
    const edge = article.getBoundingClientRect().right;
    const lines = [...element.getClientRects()];
    const right = Math.max(...lines.map((line) => line.right));
    return {
      article: right - edge,
      page:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    };
  });

  expect(
    overflow.article,
    `the inline code runs ${overflow.article}px past the article`
  ).toBeLessThanOrEqual(TOLERANCE);
  expect(
    overflow.page,
    `the page scrolls ${overflow.page}px sideways`
  ).toBeLessThanOrEqual(TOLERANCE);
});

/**
 * A props table keeps each name whole. `overflow-wrap: anywhere` also lowers
 * an element's min-content width, and an auto-layout table sizes its columns
 * from min-content, so in a table it split `variant` into `vari` / `ant` at
 * every width. A table scrolls sideways in its own wrapper instead.
 */
const WORD = /^[A-Za-z]+$/;

for (const width of [375, 1280]) {
  test(`inline code in a props table keeps each word whole at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/docs/components/button");

    const codes = page.locator("article table code");
    await expect(codes.first()).toBeAttached();

    const split = await codes.evaluateAll((elements, source) => {
      const word = new RegExp(source);
      return elements
        .filter((element) => word.test(element.textContent ?? ""))
        .filter((element) => element.getClientRects().length > 1)
        .map((element) => element.textContent);
    }, WORD.source);

    expect(split, "words split across lines").toEqual([]);
  });
}
