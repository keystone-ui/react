import { expect, type Page, test } from "@playwright/test";
import { delayStreamedReveal } from "./streaming";

// The docs center each demo in a flex row. The standalone preview stretches
// it as a block, which hides both collapsed widths and clipped edges.
async function openExamples(page: Page, component: string, width: number) {
  await page.setViewportSize({ height: 900, width });
  await page.goto(`/docs/components/${component}`);
  // React can stream the whole page into a hidden container. Fonts can be
  // ready there while every box still measures zero.
  const previews = page.locator(`[data-name^="${component}-"] > [data-demo]`);
  await expect(previews.first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return (example: string) =>
    page.locator(`[data-name="${component}-${example}"] > [data-demo]`);
}

test("selection bars show every action when the preview has room", async ({
  page,
}) => {
  await openExamples(page, "selection-bar", 1500);
  const bars = page.locator('[data-demo] [data-slot="selection-bar-viewport"]');
  await expect(bars).toHaveCount(5);
  const clipped = await bars.evaluateAll((els) =>
    els
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.closest("[data-name]")?.getAttribute("data-name"))
  );
  expect(clipped).toEqual([]);
});

for (const [component, examples] of [
  ["aspect-ratio", ["default", "square", "portrait", "wide"]],
  ["carousel", ["vertical"]],
] as const) {
  test(`${component} examples reach their maximum width on desktop`, async ({
    page,
  }) => {
    // Exercise the reveal race even on a fast local server.
    if (component === "carousel") {
      await delayStreamedReveal(page);
    }
    const demo = await openExamples(page, component, 1500);
    await Promise.all(
      examples.map(async (name) => {
        const example = demo(name).locator(":scope > :first-child");
        await expect(example).toBeVisible();
        const unused = await example.evaluate(
          (el) =>
            Number.parseFloat(getComputedStyle(el).maxWidth) -
            el.getBoundingClientRect().width
        );
        expect(unused, name).toBeLessThanOrEqual(1);
      })
    );
  });
}

for (const [component, name, slot] of [
  ["tabs", "scrollable", "reel-viewport"],
  ["table", "with-pagination", "table-container"],
  ["icon-picker", "default", "icon-picker"],
  ["circular-progress", "colors", "circular-progress"],
  ["circular-progress", "custom-center-content", "circular-progress"],
] as const) {
  test(`${component}-${name} fits the phone preview`, async ({ page }) => {
    const demo = await openExamples(page, component, 320);
    const frame = demo(name);
    const parts = frame.locator(`[data-slot="${slot}"]`);
    await expect(parts.first()).toBeVisible();
    const bounds = await frame.evaluate((el) => el.getBoundingClientRect());
    const boxes = await parts.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect())
    );
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(bounds.left);
      expect(box.right).toBeLessThanOrEqual(bounds.right);
    }
  });
}

test("empty state buttons fit their labels on a phone", async ({ page }) => {
  const demo = await openExamples(page, "empty", 320);
  const buttons = demo("with-list").getByRole("button");
  await expect(buttons).toHaveCount(3);
  const clipped = await buttons.evaluateAll((els) =>
    els
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent)
  );
  expect(clipped).toEqual([]);
});

test("stat figures stay on one line on a phone", async ({ page }) => {
  const demo = await openExamples(page, "stat", 320);
  const figures = demo("direction").locator('[data-slot="stat-value"]');
  await expect(figures).toHaveCount(5);
  // Measure the figure alone. The delta may wrap below it.
  const lines = await figures.evaluateAll((els) =>
    els.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.firstChild ?? el);
      return range.getClientRects().length;
    })
  );
  expect(new Set(lines)).toEqual(new Set([1]));
});
