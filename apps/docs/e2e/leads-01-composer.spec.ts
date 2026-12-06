import { expect, type Locator, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * leads-01's email composer follows one finger at a time. A second finger
 * landing on the pop-up's header or the drawer's edge, as happens when a
 * tablet is held, must neither start another drag nor pull the one under
 * way to itself.
 *
 * Playwright drives one pointer, so the fingers are dispatched as pointer
 * events: the first is primary, the second is not. Pointer capture refuses a
 * dispatched pointer, which the composer already tolerates.
 */

/** leads-01: open the first lead's record, then its email composer. */
async function openComposer(page: Page) {
  await gotoPreview(page, "block-leads-01");
  await page.locator("[data-open-lead]").first().click();
  await page.getByRole("button", { exact: true, name: "Email" }).click();
  const dialog = page.getByRole("dialog", { name: "New email" });
  await expect(dialog).toBeVisible();
  return dialog;
}

interface Finger {
  id: number;
  primary: boolean;
}

const FIRST: Finger = { id: 11, primary: true };
const SECOND: Finger = { id: 12, primary: false };

/** Sends `type` for `finger` at (x, y) to `target`. */
function send(
  target: Locator,
  type: "pointerdown" | "pointermove" | "pointerup",
  finger: Finger,
  x: number,
  y: number
): Promise<void> {
  return target.evaluate(
    (node, { kind, id, primary, clientX, clientY }) => {
      node.dispatchEvent(
        new PointerEvent(kind, {
          bubbles: true,
          button: kind === "pointermove" ? -1 : 0,
          buttons: kind === "pointerup" ? 0 : 1,
          cancelable: true,
          clientX,
          clientY,
          isPrimary: primary,
          pointerId: id,
          pointerType: "touch",
        })
      );
    },
    {
      clientX: x,
      clientY: y,
      id: finger.id,
      kind: type,
      primary: finger.primary,
    }
  );
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error("no box");
  }
  return box;
}

test.describe("leads-01 composer, two fingers", () => {
  test.use({ viewport: { height: 900, width: 1280 } });

  test("the pop-up follows the first finger on its header", async ({
    page,
  }) => {
    const dialog = await openComposer(page);
    const header = dialog.locator("h2").locator("..");
    const before = await boxOf(dialog);
    const grip = await boxOf(header);
    const x = grip.x + 40;
    const y = grip.y + grip.height / 2;

    await send(header, "pointerdown", FIRST, x, y);
    await send(header, "pointermove", FIRST, x - 100, y - 50);
    // A second finger lands and moves far away, then lifts.
    await send(header, "pointerdown", SECOND, x + 200, y);
    await send(header, "pointermove", SECOND, x + 400, y + 300);
    await send(header, "pointerup", SECOND, x + 400, y + 300);
    // The first finger is still dragging, from where it was.
    await send(header, "pointermove", FIRST, x - 120, y - 60);
    await send(header, "pointerup", FIRST, x - 120, y - 60);

    const after = await boxOf(dialog);
    expect(Math.round(after.x - before.x)).toBe(-120);
    expect(Math.round(after.y - before.y)).toBe(-60);
  });

  test("the drawer resizes with the first finger on its edge", async ({
    page,
  }) => {
    const dialog = await openComposer(page);
    await dialog.getByRole("button", { name: "Open as" }).click();
    await page.getByRole("menuitemradio", { name: "Drawer" }).click();
    const handle = page.getByRole("separator", {
      name: "Resize email drawer",
    });
    await expect(handle).toBeVisible();
    const start = Number(await handle.getAttribute("aria-valuenow"));
    const edge = await boxOf(handle);
    const x = edge.x + edge.width / 2;
    const y = edge.y + edge.height / 2;

    await send(handle, "pointerdown", FIRST, x, y);
    await send(handle, "pointermove", FIRST, x - 40, y);
    await send(handle, "pointerdown", SECOND, x, y + 100);
    await send(handle, "pointermove", SECOND, x + 300, y + 100);
    await send(handle, "pointerup", SECOND, x + 300, y + 100);
    await send(handle, "pointermove", FIRST, x - 60, y);
    await send(handle, "pointerup", FIRST, x - 60, y);

    // Moving towards the page widens the drawer by what the first finger
    // travelled, and the second finger's lift did not end the resize early.
    await expect(handle).toHaveAttribute("aria-valuenow", String(start + 60));
  });
});
