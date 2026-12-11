import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The gaps around overlapped avatars and around a badge are cut out of the
 * avatar, so they show the surface behind it. They used to be a ring in the
 * page background colour, which on any other surface (a Card, a popover)
 * showed as an outline. The fixture sits on pure red: a gap pixel that isn't
 * red is a ring, or a cut in the wrong place.
 */

interface Point {
  x: number;
  y: number;
}

interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

/** Reads the surface's pixels at page points, via a screenshot and a canvas. */
async function sample(page: Page, surface: Locator, points: Point[]) {
  const clip = await surface.boundingBox();
  if (!clip) {
    throw new Error("surface not rendered");
  }
  const png = (await page.screenshot({ clip, scale: "css" })).toString(
    "base64"
  );
  return page.evaluate(
    async ({ data, origin, at }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("no 2d context");
      }
      ctx.drawImage(img, 0, 0);
      return at.map(({ x, y }) => {
        const [r, g, b] = ctx.getImageData(
          Math.floor(x - origin.x),
          Math.floor(y - origin.y),
          1,
          1
        ).data;
        return { b, g, r };
      });
    },
    { at: points, data: png, origin: { x: clip.x, y: clip.y } }
  );
}

const isSurface = ({ r, g, b }: { b: number; g: number; r: number }) =>
  r > 200 && g < 80 && b < 80;

async function boxesOf(group: Locator): Promise<Box[]> {
  const items = await group.locator(":scope > *").all();
  const boxes = await Promise.all(items.map((item) => item.boundingBox()));
  return boxes.filter((box): box is Box => box !== null);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/e2e/avatar-cutout");
});

for (const size of ["sm", "default", "lg"]) {
  test(`a ${size} group's gaps show the surface, and only the gaps`, async ({
    page,
  }) => {
    const surface = page.getByTestId("surface");
    const boxes = await boxesOf(page.getByTestId(`group-${size}`));
    expect(boxes).toHaveLength(4);
    const gaps: Point[] = [];
    const bodies: Point[] = [];
    for (let i = 1; i < boxes.length; i++) {
      const next = boxes[i];
      const y = next.y + next.height / 2;
      // 1px before the next item's edge is inside the 2px gap; 4px before
      // it is the earlier avatar's own face, which must not be cut.
      gaps.push({ x: next.x - 1, y });
      bodies.push({ x: next.x - 4, y });
    }
    const colors = await sample(page, surface, [...gaps, ...bodies]);
    expect(colors.slice(0, gaps.length).map(isSurface)).toEqual(
      gaps.map(() => true)
    );
    expect(colors.slice(gaps.length).map(isSurface)).toEqual(
      bodies.map(() => false)
    );
  });
}

test("a right-to-left group cuts on the other side", async ({ page }) => {
  const surface = page.getByTestId("surface");
  const boxes = await boxesOf(page.getByTestId("group-rtl"));
  const gaps: Point[] = [];
  const bodies: Point[] = [];
  for (let i = 1; i < boxes.length; i++) {
    const next = boxes[i];
    // The next item is to the left: the gap is just past its right edge.
    expect(next.x).toBeLessThan(boxes[i - 1].x);
    const y = next.y + next.height / 2;
    gaps.push({ x: next.x + next.width + 1, y });
    bodies.push({ x: next.x + next.width + 4, y });
  }
  const colors = await sample(page, surface, [...gaps, ...bodies]);
  expect(colors.slice(0, gaps.length).map(isSurface)).toEqual(
    gaps.map(() => true)
  );
  expect(colors.slice(gaps.length).map(isSurface)).toEqual(
    bodies.map(() => false)
  );
});

test("a badge's gap shows the surface at every size", async ({ page }) => {
  const surface = page.getByTestId("surface");
  const badges = await Promise.all(
    ["sm", "default", "lg"].map((size) =>
      page.getByTestId(`badge-${size}`).boundingBox()
    )
  );
  // Just left of each badge, at its centre height: over the avatar's face,
  // inside the gap.
  const points: Point[] = badges.map((badge) => {
    if (!badge) {
      throw new Error("badge not rendered");
    }
    return { x: badge.x - 1, y: badge.y + badge.height / 2 };
  });
  const colors = await sample(page, surface, points);
  expect(colors.map(isSurface)).toEqual([true, true, true]);
});

test("an avatar with nothing to cut has no mask", async ({ page }) => {
  const fallback = page
    .getByTestId("lone")
    .locator('[data-slot="avatar-fallback"]');
  await expect(fallback).toHaveCSS("mask-image", "none");
});
