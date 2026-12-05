import { expect, type Page, test } from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * iOS Safari zooms the page into any text field under 16px when it takes
 * focus, and never zooms back out. Every field the library renders is 16px
 * under a coarse pointer (and 14px only under a fine one). ColorPicker's hex
 * field inherited its row's 14px.
 *
 * `packages/ui/src/input-font-size.test.ts` reads the classes; this reads
 * the computed size in a touch browser, so a field that inherits its size
 * from somewhere the source scan cannot see is caught too.
 */
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

const FIELDS =
  'input:not([type="checkbox"], [type="radio"], [type="file"], [type="hidden"], [type="range"], [type="color"]), textarea, select, [contenteditable="true"]';

/** Demos that show each text field the library renders, and how to open it. */
const DEMOS: { name: string; open?: (page: Page) => Promise<void> }[] = [
  { name: "input-default" },
  { name: "textarea-default" },
  { name: "input-group-default" },
  { name: "input-otp-default" },
  { name: "native-select-default" },
  {
    name: "command-default",
    open: (page) => page.getByRole("button", { name: "Open Menu" }).tap(),
  },
  { name: "combobox-default" },
  { name: "combobox-multiple" },
  { name: "date-input-default" },
  { name: "emoji-picker-default" },
  { name: "icon-picker-default" },
  { name: "prompt-input-default" },
  {
    name: "color-picker-default",
    open: (page) => page.getByRole("button", { name: "Custom color" }).tap(),
  },
];

for (const demo of DEMOS) {
  test(`${demo.name}: every field is 16px or more on touch`, async ({
    page,
  }) => {
    await gotoPreview(page, demo.name);
    expect(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches)
    ).toBe(true);
    await demo.open?.(page);
    const fields = page.locator(FIELDS).filter({ visible: true });
    await expect(fields.first()).toBeVisible();
    const sizes = await fields.evaluateAll((els) =>
      els.map((el) => ({
        field:
          el.getAttribute("aria-label") ??
          el.getAttribute("placeholder") ??
          el.getAttribute("data-slot") ??
          el.tagName,
        px: Number.parseFloat(getComputedStyle(el).fontSize),
      }))
    );
    expect(sizes.filter((s) => s.px < 16)).toEqual([]);
  });
}
