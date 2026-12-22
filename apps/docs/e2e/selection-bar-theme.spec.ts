import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

test("SelectionBar follows the local palette when the theme changes", async ({
  page,
}) => {
  await gotoPreview(page, "selection-bar-tones");
  const frame = page.locator('[data-slot="selection-bar"]');
  const toolbar = frame.getByRole("toolbar");
  const approve = toolbar.getByRole("button", { name: "Approve" });

  // Distinct pairs catch both a fixed color and a dark bar using page tokens.
  await frame.evaluate((el) => {
    document.documentElement.classList.remove("dark");
    el.style.setProperty("--foreground", "rgb(10, 20, 30)");
    el.style.setProperty("--background", "rgb(250, 248, 246)");
  });
  await expect(toolbar).toHaveCSS("background-color", "rgb(10, 20, 30)");
  await expect(approve).toHaveCSS("color", "rgb(250, 248, 246)");

  await frame.evaluate((el) => {
    el.classList.add("dark");
    el.style.setProperty("--foreground", "rgb(255, 255, 255)");
    el.style.setProperty("--background", "rgb(8, 8, 8)");
    el.style.setProperty("--popover", "rgb(32, 36, 40)");
    el.style.setProperty("--popover-foreground", "rgb(226, 238, 250)");
  });
  await expect(toolbar).toHaveCSS("background-color", "rgb(32, 36, 40)");
  await expect(approve).toHaveCSS("color", "rgb(226, 238, 250)");
  await expect(toolbar.getByRole("separator")).not.toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)"
  );
});

for (const width of [375, 1280]) {
  test(`SelectionBar uses 14px medium text and small controls at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await gotoPreview(page, "selection-bar-with-bulk-actions");
    const toolbar = page.getByRole("toolbar");
    const styles = await toolbar
      .locator(
        'button, [data-slot="selection-bar-label"], [data-slot="selection-bar-bullet"]'
      )
      .evaluateAll((parts) =>
        parts.map((part) => {
          const css = getComputedStyle(part);
          return [css.fontSize, css.fontWeight];
        })
      );
    expect(styles.length).toBeGreaterThan(3);
    expect(styles).toEqual(styles.map(() => ["14px", "500"]));
    const heights = await toolbar
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().height)
      );
    expect([...new Set(heights)]).toEqual([32]);
  });
}

test("SelectionBar shortcut hints match the action text", async ({ page }) => {
  await gotoPreview(page, "selection-bar-keyboard-shortcuts");
  const shortcut = page.getByRole("toolbar").locator("kbd").first();
  await expect(shortcut).toHaveCSS("font-size", "14px");
  await expect(shortcut).toHaveCSS("font-weight", "500");
});
