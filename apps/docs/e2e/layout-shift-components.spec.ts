import {
  type Browser,
  expect,
  type Locator,
  type Page,
  test,
} from "@playwright/test";
import { gotoPreview } from "./preview";

/**
 * Component previews that held still only on a fast machine: a label that
 * resized its button and pushed the next one, a timestamp whose line was
 * missing from the server HTML. Each test drives the change with a click
 * (timers held by the page clock) or compares the server HTML with the
 * hydrated page, never times a slow network, and allows 1px for font metrics.
 */

const within1 = (a: number, b: number) => Math.abs(a - b) <= 1;

// The spinner's own label ("Loading") joins the button's name.
const PROCESSING = /Processing/;

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) {
    throw new Error("element has no box");
  }
  return b;
}

/** The first n `data-slot="button"` elements of the demo, by position. */
function buttons(page: Page) {
  return page.locator('[data-slot="button"]');
}

test("spinner-with-button: Submit keeps its width while processing, and its neighbour stays put", async ({
  page,
}) => {
  // The demo resets after 2s: the page clock holds it in the busy state.
  await page.clock.install();
  await gotoPreview(page, "spinner-with-button");
  const submit = buttons(page).nth(0);
  const neighbour = buttons(page).nth(1);
  await expect(submit).toHaveAccessibleName("Submit");
  const before = { submit: await box(submit), neighbour: await box(neighbour) };

  await submit.click();
  await expect(submit).toHaveAccessibleName(PROCESSING);
  await expect(submit).toBeDisabled();
  const after = { submit: await box(submit), neighbour: await box(neighbour) };

  expect(within1(after.submit.width, before.submit.width)).toBe(true);
  expect(within1(after.neighbour.x, before.neighbour.x)).toBe(true);
});

test("button-custom-loading: the toggle and the buttons beside the manual loader stay put", async ({
  page,
}) => {
  await gotoPreview(page, "button-custom-loading");
  const all = buttons(page);
  const toggle = all.nth(0);
  await expect(toggle).toHaveAccessibleName("Start Loading");
  const count = await all.count();
  const before = await Promise.all(
    Array.from({ length: count }, (_, i) => box(all.nth(i)))
  );

  await toggle.click();
  await expect(toggle).toHaveAccessibleName("Stop Loading");
  await expect(all.nth(1)).toBeDisabled();
  const after = await Promise.all(
    Array.from({ length: count }, (_, i) => box(all.nth(i)))
  );

  for (let i = 0; i < count; i++) {
    expect(
      within1(after[i].x, before[i].x) &&
        within1(after[i].width, before[i].width),
      `button ${i}: ${JSON.stringify(before[i])} -> ${JSON.stringify(after[i])}`
    ).toBe(true);
  }
});

/** The boxes of `selector` in the server HTML (JavaScript off) and hydrated. */
async function serverAndHydrated(
  browser: Browser,
  name: string,
  selector: string,
  ready: (page: Page) => Promise<void> = async () => undefined
) {
  const boxes = async (javaScriptEnabled: boolean) => {
    const context = await browser.newContext({ javaScriptEnabled });
    const page = await context.newPage();
    if (javaScriptEnabled) {
      await gotoPreview(page, name);
      await ready(page);
    } else {
      await page.goto(`/preview/${name}`);
    }
    await page.evaluate(() => document.fonts.ready);
    const items = page.locator(selector);
    const all = await Promise.all(
      Array.from({ length: await items.count() }, (_, i) => box(items.nth(i)))
    );
    await context.close();
    return all;
  };
  return { server: await boxes(false), hydrated: await boxes(true) };
}

test("resizable-vertical: the group keeps its height and the handle its place after hydration", async ({
  browser,
}) => {
  const { server, hydrated } = await serverAndHydrated(
    browser,
    "resizable-vertical",
    '[data-slot="resizable-panel-group"], [data-slot="resizable-handle"]'
  );
  expect(server).toHaveLength(2);
  expect(hydrated).toHaveLength(2);
  // A vertical group sized by its content collapsed to its borders.
  expect(hydrated[0].height).toBeGreaterThan(150);
  for (let i = 0; i < 2; i++) {
    expect(
      within1(server[i].y, hydrated[i].y) &&
        within1(server[i].height, hydrated[i].height),
      `${i}: server ${JSON.stringify(server[i])}, hydrated ${JSON.stringify(hydrated[i])}`
    ).toBe(true);
  }
});

test("code-block-streaming: the block opens at its full height and Replay sits above the code", async ({
  browser,
}) => {
  const { server, hydrated } = await serverAndHydrated(
    browser,
    "code-block-streaming",
    '[data-slot="code-block"]',
    async (page) => {
      // Settled: Replay is enabled once nothing streams.
      await expect(page.getByRole("button", { name: "Replay" })).toBeEnabled();
    }
  );
  expect(server).toHaveLength(1);
  expect(
    within1(server[0].height, hydrated[0].height),
    `server ${JSON.stringify(server[0])}, hydrated ${JSON.stringify(hydrated[0])}`
  ).toBe(true);
});

test("code-block-streaming: Replay does not move while the code streams in again", async ({
  page,
}) => {
  await page.clock.install();
  await gotoPreview(page, "code-block-streaming");
  const replay = page.getByRole("button", { name: "Replay" });
  await expect(replay).toBeEnabled();
  const before = await box(replay);
  await replay.click();
  await expect(replay).toBeDisabled();
  await page.clock.runFor(300);
  const during = await box(replay);
  expect(within1(during.y, before.y) && within1(during.x, before.x)).toBe(true);
});

for (const name of ["carousel-with-dots", "carousel-with-counter"]) {
  test(`${name}: the carousel in the server HTML is as tall as the hydrated one`, async ({
    browser,
  }) => {
    // The dots and the count arrive once embla has counted the slides.
    const { server, hydrated } = await serverAndHydrated(
      browser,
      name,
      '[data-slot="carousel"]',
      async (page) => {
        await expect(
          page.locator(
            '[data-slot="carousel-dots"] button, [data-slot="carousel-counter"]:has-text("/")'
          )
        ).not.toHaveCount(0);
      }
    );
    expect(server).toHaveLength(1);
    expect(
      within1(server[0].height, hydrated[0].height),
      `server ${JSON.stringify(server[0])}, hydrated ${JSON.stringify(hydrated[0])}`
    ).toBe(true);
  });
}

test("relative-time-numeric: the grid in the server HTML is as tall as the hydrated grid", async ({
  browser,
}) => {
  // Every time in the grid is pending until the demo mounts.
  const { server, hydrated } = await serverAndHydrated(
    browser,
    "relative-time-numeric",
    "div.grid.grid-cols-2",
    async (page) => {
      await expect(
        page.locator('[data-slot="relative-time"][data-pending]')
      ).toHaveCount(0);
    }
  );
  expect(server).toHaveLength(1);
  expect(
    within1(server[0].height, hydrated[0].height),
    `server ${JSON.stringify(server[0])}, hydrated ${JSON.stringify(hydrated[0])}`
  ).toBe(true);
});

for (const name of ["relative-time-default", "relative-time-future"]) {
  test(`${name}: the time in the server HTML is as wide as the hydrated time`, async ({
    browser,
  }) => {
    // Inside a sentence, a time that gets its text at hydration widens the
    // line: a centered sentence re-centres and the words after it move.
    const { server, hydrated } = await serverAndHydrated(
      browser,
      name,
      '[data-slot="relative-time"]',
      async (page) => {
        await expect(
          page.locator('[data-slot="relative-time"][data-pending]')
        ).toHaveCount(0);
      }
    );
    expect(server).toHaveLength(1);
    expect(server[0].width).toBeGreaterThan(20);
    expect(
      within1(server[0].x, hydrated[0].x) &&
        within1(server[0].width, hydrated[0].width),
      `server ${JSON.stringify(server[0])}, hydrated ${JSON.stringify(hydrated[0])}`
    ).toBe(true);
  });
}

/** Every box in `locators`, in order. */
function boxesOf(locators: Locator[]) {
  return Promise.all(locators.map(box));
}

function expectStill(
  step: string,
  before: { x: number; y: number; width: number }[],
  after: { x: number; y: number; width: number }[]
) {
  for (let i = 0; i < before.length; i++) {
    expect(
      within1(after[i].x, before[i].x) &&
        within1(after[i].y, before[i].y) &&
        within1(after[i].width, before[i].width),
      `${step}, ${i}: ${JSON.stringify(before[i])} -> ${JSON.stringify(after[i])}`
    ).toBe(true);
  }
}

for (const width of [1280, 390]) {
  test(`table-pagination-default (${width}px): the pagination stays put on the short last page`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await gotoPreview(page, "table-pagination-default");
    const pager = page.locator('[data-slot="table-pagination"]');
    const next = page.getByRole("button", { name: "Go to next page" });
    const before = await boxesOf([pager, next]);

    // 23 rows at 10 a page: the third page has 3.
    await next.click();
    await next.click();
    await expect(page.getByRole("cell", { name: "INV-1023" })).toBeVisible();
    await expect(next).toBeDisabled();
    expectStill("last page", before, await boxesOf([pager, next]));
  });

  test(`selection-bar-with-bulk-actions (${width}px): the controls stay put as the bar closes, opens and counts up`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await gotoPreview(page, "selection-bar-with-bulk-actions");
    const bar = page.locator('[data-slot="selection-bar"]');
    const controls = [
      page.getByRole("button", { name: "Clear", exact: true }),
      page.getByRole("button", { name: "Select 1", exact: true }),
      page.getByRole("button", { name: "Select all", exact: true }),
    ];
    const before = await boxesOf(controls);

    await controls[0].click();
    await expect(bar).toHaveCount(0);
    expectStill("bar closed", before, await boxesOf(controls));

    await controls[1].click();
    await expect(bar).toHaveAttribute("data-state", "open");
    expectStill("bar open", before, await boxesOf(controls));

    await controls[2].click();
    await expect(bar).toContainText("20 tickets selected");
    expectStill("count 20", before, await boxesOf(controls));
  });

  test(`selection-bar-confirm-and-feedback (${width}px): the controls stay put when Delete closes the bar`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await gotoPreview(page, "selection-bar-confirm-and-feedback");
    const bar = page.locator('[data-slot="selection-bar"]');
    const controls = [
      page.getByRole("button", { name: "Select 1", exact: true }),
      page.getByRole("button", { name: "Select 2", exact: true }),
    ];
    const before = await boxesOf(controls);

    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: "Delete 2?" }).click();
    await expect(bar).toHaveCount(0);
    expectStill("bar closed", before, await boxesOf(controls));

    await controls[1].click();
    await expect(bar).toHaveAttribute("data-state", "open");
    expectStill("bar open", before, await boxesOf(controls));
  });
}

test("selection-bar-default: the toggle keeps its width when Hide selection becomes Show selection", async ({
  page,
}) => {
  await gotoPreview(page, "selection-bar-default");
  const hide = page.getByRole("button", { name: "Hide selection" });
  const before = await box(hide);
  await hide.click();
  const show = page.getByRole("button", { name: "Show selection" });
  await expect(show).toBeVisible();
  expectStill("Show selection", [before], [await box(show)]);
});

test("relative-time-activity-feed: the rows in the server HTML are as tall as the hydrated rows", async ({
  browser,
}) => {
  // The demo's dates are pending until it mounts, as a timestamp rendered on
  // the server without `now` is. The rows must not grow when the text lands.
  const rows = async (javaScriptEnabled: boolean) => {
    const context = await browser.newContext({ javaScriptEnabled });
    const page = await context.newPage();
    if (javaScriptEnabled) {
      await gotoPreview(page, "relative-time-activity-feed");
      await expect(
        page.locator('[data-slot="relative-time"]:not([data-pending])')
      ).toHaveCount(4);
    } else {
      await page.goto("/preview/relative-time-activity-feed");
      await expect(page.locator('[data-slot="relative-time"]')).toHaveCount(4);
      await expect(
        page.locator('[data-slot="relative-time"][data-pending]')
      ).toHaveCount(4);
    }
    await page.evaluate(() => document.fonts.ready);
    const items = page.locator("li");
    const boxes = await Promise.all(
      Array.from({ length: await items.count() }, (_, i) => box(items.nth(i)))
    );
    await context.close();
    return boxes;
  };

  const server = await rows(false);
  const hydrated = await rows(true);
  expect(server).toHaveLength(4);
  for (let i = 0; i < server.length; i++) {
    expect(
      within1(server[i].y, hydrated[i].y) &&
        within1(server[i].height, hydrated[i].height),
      `row ${i}: server ${JSON.stringify(server[i])}, hydrated ${JSON.stringify(hydrated[i])}`
    ).toBe(true);
  }
});
