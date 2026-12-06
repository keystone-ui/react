import { expect, type Locator, type Page, test } from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * A column's resize handle is 8px wide under a mouse, which a fingertip
 * cannot find. Under a coarse pointer it grows to 24px, inward from the
 * head's end edge (a fixed-layout head clips anything past it), and never
 * past a third of the head, so the head's own label or sort button keeps
 * the rest of the head for a tap.
 */
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

const RESIZER = '[data-slot="table-column-resizer"]';

function headOf(handle: Locator): Locator {
  return handle.locator("xpath=ancestor::th[1]");
}

/** The handle's box against its head's, and what a tap on the label hits. */
function measure(handle: Locator) {
  return handle.evaluate((el, resizer) => {
    const head = el.closest("th");
    if (!head) {
      throw new Error("resizer outside a head");
    }
    const headBox = head.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const text = [...head.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
    );
    if (!text) {
      throw new Error("head without a label");
    }
    const range = document.createRange();
    range.selectNodeContents(text);
    const label = range.getBoundingClientRect();
    // The label's own start: a narrow head may cut its end.
    const hit = document.elementFromPoint(
      Math.max(label.left, headBox.left) + 4,
      label.top + label.height / 2
    );
    return {
      end: box.right,
      // The handle is placed in the head's padding box: a grid divider is
      // the head's own border, outside it.
      headEnd: headBox.left + head.clientLeft + head.clientWidth,
      headWidth: headBox.width,
      labelTapHitsHead: hit !== null && head.contains(hit),
      labelTapHitsResizer: hit?.closest(resizer) != null,
      width: box.width,
    };
  }, RESIZER);
}

async function touchDrag(page: Page, x: number, y: number, dx: number) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", at = x) =>
    cdp.send("Input.dispatchTouchEvent", {
      touchPoints: type === "touchEnd" ? [] : [{ x: at, y }],
      type,
    });
  await touch("touchStart");
  for (let step = 1; step <= 4; step += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: each move follows the last, like a finger
    await touch("touchMove", x + (dx * step) / 4);
  }
  await touch("touchEnd");
  await cdp.detach();
}

test("a finger gets a 24px handle on each head's end edge, clear of the label", async ({
  page,
}) => {
  await gotoPreview(page, "table-resizable");
  expect(
    await page.evaluate(() => matchMedia("(pointer: coarse)").matches)
  ).toBe(true);
  const handles = page.locator(RESIZER);
  await expect(handles).toHaveCount(4);
  for (const handle of await handles.all()) {
    // biome-ignore lint/performance/noAwaitInLoops: each head is scrolled into view before it is measured
    await headOf(handle).scrollIntoViewIfNeeded();
    const m = await measure(handle);
    expect(m.width).toBeCloseTo(24, 0);
    expect(m.end).toBeCloseTo(m.headEnd, 0);
    expect(m.labelTapHitsResizer).toBe(false);
    expect(m.labelTapHitsHead).toBe(true);
  }
});

test("a narrow head keeps two thirds of itself for its own label", async ({
  page,
}) => {
  await gotoPreview(page, "table-resizable");
  const handle = page.getByRole("separator", { name: "Resize Value column" });
  const head = headOf(handle);
  // Narrower than the demo allows, the way a consumer's own minimum might:
  // the empty last column takes the slack, so only this head changes.
  await head.evaluate((el) => {
    el.style.width = "60px";
  });
  await head.scrollIntoViewIfNeeded();
  const m = await measure(handle);
  expect(m.headWidth).toBeCloseTo(60, 0);
  expect(m.width).toBeLessThanOrEqual(m.headWidth / 3 + 0.5);
  expect(m.end).toBeCloseTo(m.headEnd, 0);
  expect(m.labelTapHitsResizer).toBe(false);
  expect(m.labelTapHitsHead).toBe(true);
});

test("a finger drags a column wider from inside the handle's touch area", async ({
  page,
}) => {
  await gotoPreview(page, "table-resizable");
  const handle = page.getByRole("separator", { name: "Resize Company column" });
  const head = headOf(handle);
  await head.scrollIntoViewIfNeeded();
  const before = await head.boundingBox();
  const box = await handle.boundingBox();
  const value = Number(await handle.getAttribute("aria-valuenow"));
  if (!(before && box)) {
    throw new Error("no Company head");
  }
  // 22px in from the edge: inside the 24px handle, and past the reach of
  // Chromium's touch adjustment, which snaps a touch that lands within about
  // 10px of a small focusable target onto it.
  await touchDrag(page, box.x + box.width - 22, box.y + box.height / 2, 40);
  await expect
    .poll(async () => (await head.boundingBox())?.width ?? 0)
    .toBeGreaterThan(before.width + 36);
  expect((await head.boundingBox())?.width ?? 0).toBeLessThan(
    before.width + 44
  );
  await expect(handle).toHaveAttribute("aria-valuenow", String(value + 40));
});
