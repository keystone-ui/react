import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * The tool, terminal, test-results and stack-trace previews pad a phone the
 * way context-01 and inline-citation-01 do: 1rem, and 1.5rem from `sm` up.
 * Their 1.5rem everywhere took 6rem of a 320px screen at 200% text, where a
 * file path or a test name needs every column it can get.
 */

const BLOCKS = [
  "block-tool-01",
  "block-terminal-01",
  "block-test-results-01",
  "block-stack-trace-01",
];

test.describe("AI block previews on a phone", () => {
  test.use({ viewport: { height: 640, width: 320 } });

  for (const name of BLOCKS) {
    test(`${name} keeps 1rem of padding at 320px and 200% text`, async ({
      page,
    }) => {
      await gotoPreview(page, name);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const column = await page
        .locator("div.mx-auto.max-w-lg")
        .first()
        .evaluate((node) => {
          const style = getComputedStyle(node);
          return (
            node.clientWidth -
            Number.parseFloat(style.paddingLeft) -
            Number.parseFloat(style.paddingRight)
          );
        });
      // 320px less 1rem (32px at 200%) on each side.
      expect(column).toBe(256);
    });
  }
});
