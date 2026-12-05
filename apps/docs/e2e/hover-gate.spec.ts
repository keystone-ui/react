import { expect, test } from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * Some Android phones report a hover-capable primary input with a coarse
 * pointer. A gate on `(hover: hover)` alone let a tap there leave a control
 * in its hover state; `base.css` now also needs `(pointer: fine)`.
 *
 * Launch flags, not touch emulation: Chromium's touch emulation reports
 * `hover: none`, which the old gate already handled. These flags report the
 * combination the old gate missed, while the mouse still moves the pointer,
 * so `page.hover()` puts the element under it as a tap would.
 */
test.use({
  launchOptions: {
    args: ["--blink-settings=primaryPointerType=2,primaryHoverType=2"],
  },
});

const background = (el: Element) => getComputedStyle(el).backgroundColor;

test("a hover-capable coarse pointer leaves no hover state behind", async ({
  page,
}) => {
  await gotoPreview(page, "button-variants");
  const reports = await page.evaluate(() => ({
    coarse: matchMedia("(pointer: coarse)").matches,
    hover: matchMedia("(hover: hover)").matches,
  }));
  expect(reports).toEqual({ coarse: true, hover: true });

  const outline = page.getByRole("button", { name: "Outline" });
  const rest = await outline.evaluate(background);
  await outline.hover();
  // The config sets reduced motion, which stops the colour transition, so
  // a hover fill would show at once.
  expect(await outline.evaluate(background)).toBe(rest);
});
