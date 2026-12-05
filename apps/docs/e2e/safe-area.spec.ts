import { expect, type Page, test } from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * Overlays keep their content clear of a phone's notch, status bar and home
 * indicator. The insets reach a page only when it sets
 * `viewport-fit=cover`; Chromium's override sets them without the meta tag.
 */

// An iPhone 15 upright, and held sideways with the notch on the left.
const UPRIGHT = { width: 390, height: 844 };
const UPRIGHT_INSETS = { top: 47, bottom: 34 };
const SIDEWAYS = { width: 844, height: 390 };
const SIDEWAYS_INSETS = { left: 47, right: 47, bottom: 21 };

async function setInsets(
  page: Page,
  insets: { top?: number; right?: number; bottom?: number; left?: number }
) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets });
}

/** The element's box once its open animation (a scale, a slide) has ended. */
async function box(page: Page, selector: string) {
  const element = page.locator(selector).last();
  await element.evaluate((el) =>
    Promise.all(
      el
        .closest("[role=dialog], [role=alertdialog]")
        ?.getAnimations({ subtree: true })
        .map((animation) => animation.finished) ?? []
    )
  );
  const found = await element.boundingBox();
  if (!found) {
    throw new Error(`${selector} has no box`);
  }
  return found;
}

test.describe("Drawer", () => {
  for (const side of ["Left", "Right"] as const) {
    test(`a ${side.toLowerCase()} drawer clears the status bar and home indicator`, async ({
      page,
    }) => {
      await setInsets(page, UPRIGHT_INSETS);
      await page.setViewportSize(UPRIGHT);
      await gotoPreview(page, "drawer-sides");
      await page.getByRole("button", { name: side }).click();
      await expect(page.getByRole("dialog")).toBeVisible();

      const header = await box(page, '[data-slot="drawer-header"]');
      const footer = await box(page, '[data-slot="drawer-footer"]');
      expect(header.y).toBeGreaterThanOrEqual(UPRIGHT_INSETS.top);
      expect(footer.y + footer.height).toBeLessThanOrEqual(
        UPRIGHT.height - UPRIGHT_INSETS.bottom
      );
    });
  }

  test("a bottom drawer clears the notch held sideways", async ({ page }) => {
    await setInsets(page, SIDEWAYS_INSETS);
    await page.setViewportSize(SIDEWAYS);
    await gotoPreview(page, "drawer-sides");
    await page.getByRole("button", { name: "Bottom" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    const header = await box(page, '[data-slot="drawer-header"]');
    expect(header.x).toBeGreaterThanOrEqual(SIDEWAYS_INSETS.left);
    expect(header.x + header.width).toBeLessThanOrEqual(
      SIDEWAYS.width - SIDEWAYS_INSETS.right
    );
  });
});

test.describe("Modal", () => {
  test("an inside-scrolling modal stops short of the home indicator", async ({
    page,
  }) => {
    await setInsets(page, SIDEWAYS_INSETS);
    await page.setViewportSize(SIDEWAYS);
    await gotoPreview(page, "modal-scrollable");
    await page.getByRole("button", { name: "Scrollable Content" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    // Centred, so each end keeps the larger of the two vertical insets.
    const popup = await box(page, '[data-slot="modal-content"]');
    expect(popup.y).toBeGreaterThanOrEqual(SIDEWAYS_INSETS.bottom - 0.5);
    expect(popup.y + popup.height).toBeLessThanOrEqual(
      SIDEWAYS.height - SIDEWAYS_INSETS.bottom + 0.5
    );
  });

  test("a tall modal scrolled to its top clears the status bar", async ({
    page,
  }) => {
    await setInsets(page, UPRIGHT_INSETS);
    await page.setViewportSize(UPRIGHT);
    await gotoPreview(page, "modal-long-content");
    await page.getByRole("button", { name: "Terms & Conditions" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();

    const popup = await box(page, '[data-slot="modal-content"]');
    expect(popup.y).toBeGreaterThanOrEqual(UPRIGHT_INSETS.top);
  });
});

test.describe("AlertDialog", () => {
  test("at 200% text held sideways, it clears the notch and the home indicator", async ({
    page,
  }) => {
    await setInsets(page, SIDEWAYS_INSETS);
    await page.setViewportSize(SIDEWAYS);
    await gotoPreview(page, "alert-dialog-default");
    // Doubled rems make the popup wider and taller than the room inside the
    // safe area, so both caps apply.
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    await page.getByRole("button", { name: "Open Alert Dialog" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();

    // Centred, so each axis keeps the larger of its two insets.
    const popup = await box(page, '[data-slot="alert-dialog-content"]');
    expect(popup.x).toBeGreaterThanOrEqual(SIDEWAYS_INSETS.left - 0.5);
    expect(popup.x + popup.width).toBeLessThanOrEqual(
      SIDEWAYS.width - SIDEWAYS_INSETS.right + 0.5
    );
    expect(popup.y).toBeGreaterThanOrEqual(SIDEWAYS_INSETS.bottom - 0.5);
    expect(popup.y + popup.height).toBeLessThanOrEqual(
      SIDEWAYS.height - SIDEWAYS_INSETS.bottom + 0.5
    );
  });
});
