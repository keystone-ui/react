import {
  type Browser,
  expect,
  type Locator,
  type Page,
  test,
} from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * Blocks hold their layout still while content arrives: nothing on the page
 * moves unless the reader moved it, and a control never moves out from under
 * the pointer. Every timer is the test's own (`page.clock`), so a late price,
 * a slow request or a streaming run lands exactly when the test says.
 *
 * Positions are compared to the pixel, with 1px of slack for rounding.
 */

const REPLAY = { name: "Replay" } as const;
const NEXT_PAGE = { name: "Go to next page" } as const;
const PLACE_BET = /^Place bet/;
const ACCEPT_ODDS = "Accept odds changes";
const NO_MATCHES = /match these filters/;
/** A row's own checkbox, not the header's "Select all … on this page". */
const SELECT_ROW = /^Select (?!all )/;
/** The copy button by either of its names, so one locator covers both. */
const COPY_BUTTON = /^(Copy IDs|Copied)$/;

interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error(`${locator} has no box`);
  }
  return box;
}

/** Every visible element's box, in document order. */
function boxesOf(locator: Locator): Promise<Box[]> {
  return locator.evaluateAll((elements) =>
    elements
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .map(({ height, width, x, y }) => ({ height, width, x, y }))
  );
}

function expectSameBox(actual: Box, expected: Box, what: string) {
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs(actual[key] - expected[key]),
      `${what}: ${key} ${expected[key]} -> ${actual[key]}`
    ).toBeLessThanOrEqual(1);
  }
}

function expectSameBoxes(actual: Box[], expected: Box[], what: string) {
  expect(actual.length, `${what}: count`).toBe(expected.length);
  actual.forEach((box, index) => {
    expectSameBox(box, expected[index], `${what} #${index + 1}`);
  });
}

/**
 * Fake the page's timers and stop them. `clock.install()` alone lets fake
 * time keep pace with the real clock, so a 300ms request could answer before
 * the test reads the skeleton. From here only `clock.runFor` moves time, on
 * this page and on every page it navigates to.
 */
async function pauseClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
}

// ---------------------------------------------------------------------------
// AI blocks: they load finished, and Replay plays them above the turn
// ---------------------------------------------------------------------------

const AI_BLOCKS = [
  "reasoning-01",
  "chain-of-thought-01",
  "plan-01",
  "task-01",
  "queue-01",
  "subagent-01",
  "terminal-01",
  "stack-trace-01",
  "tool-01",
  "test-results-01",
];

/** The turn and Replay: what a reader sees move if the block grows. */
const turnParts = (page: Page) =>
  page.locator('[data-slot="message"], button:has-text("Replay")');

/** The block as the server rendered it, before any script runs. */
async function serverBoxes(
  browser: Browser,
  name: string,
  reducedMotion: "reduce" | "no-preference"
) {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto(`/preview/block-${name}`);
  const boxes = await boxesOf(turnParts(page));
  await context.close();
  return boxes;
}

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test.describe(`AI blocks load finished (${reducedMotion} motion)`, () => {
    test.use({ reducedMotion, viewport: { width: 390, height: 844 } });

    for (const name of AI_BLOCKS) {
      test(`${name} paints what the server rendered and holds it`, async ({
        browser,
        page,
      }) => {
        const server = await serverBoxes(browser, name, reducedMotion);
        expect(server.length).toBeGreaterThan(0);

        await pauseClock(page);
        await gotoPreview(page, `block-${name}`);
        // Hydration matches the server: a block that rendered its first step
        // on the server swapped to the final state here under reduced motion.
        expectSameBoxes(await boxesOf(turnParts(page)), server, "hydrated");

        // No timer grows it: a block that played on load grew here.
        await page.clock.runFor(20_000);
        expectSameBoxes(await boxesOf(turnParts(page)), server, "settled");
      });
    }
  });
}

test.describe("AI blocks replay above the turn", () => {
  test.use({
    reducedMotion: "no-preference",
    viewport: { width: 390, height: 844 },
  });

  for (const name of AI_BLOCKS) {
    test(`${name}'s Replay stays put while the run plays`, async ({ page }) => {
      await pauseClock(page);
      await gotoPreview(page, `block-${name}`);
      const replay = page.getByRole("button", REPLAY);
      const before = await boxOf(replay);

      await replay.click();
      expectSameBox(await boxOf(replay), before, "Replay, pressed");
      await page.clock.runFor(20_000);
      expectSameBox(await boxOf(replay), before, "Replay, run over");
    });
  }
});

// ---------------------------------------------------------------------------
// bet-slip-01: a price moving, or a stake over the limit, moves no control
// ---------------------------------------------------------------------------

test.describe("bet slip holds still", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await pauseClock(page);
    await gotoPreview(page, "block-bet-slip-01");
  });

  const placeButton = (page: Page) =>
    page.locator('[data-slot="card-footer"] button');

  test("a price change moves neither the button nor the price row", async ({
    page,
  }) => {
    await expect(placeButton(page)).toHaveText(PLACE_BET);
    const button = await boxOf(placeButton(page));
    const prices = await boxesOf(page.locator("li span.tabular-nums"));

    // The feed moves a price every 6 seconds.
    await page.clock.runFor(6000);
    await expect(page.getByText("Odds have changed")).toBeVisible();
    await expect(placeButton(page)).toHaveText(ACCEPT_ODDS);

    expectSameBox(await boxOf(placeButton(page)), button, "button");
    expectSameBoxes(
      await boxesOf(page.locator("li span.tabular-nums")),
      prices,
      "price row"
    );
  });

  test("a stake over the limit does not push the button down", async ({
    page,
  }) => {
    const button = await boxOf(placeButton(page));

    await page.getByLabel("Stake on Over 2.5").fill("35");
    await expect(page.getByText("Over your daily limit").first()).toBeVisible();

    expectSameBox(await boxOf(placeButton(page)), button, "button");
  });
});

// ---------------------------------------------------------------------------
// signup-01: the strength meter keeps its row before the first key
// ---------------------------------------------------------------------------

test("signup-01's strength meter pushes nothing down when it appears", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoPreview(page, "block-signup-01");
  const below = page.locator('#confirm-password, form button[type="submit"]');
  const before = await boxesOf(below);

  await page.locator("#password").fill("a");
  await expect(
    page.getByRole("progressbar", { name: "Password strength" })
  ).toBeVisible();

  expectSameBoxes(await boxesOf(below), before, "below the meter");
});

// ---------------------------------------------------------------------------
// admin-01 and users-01: the tables' columns and pager hold still while a
// request is in flight and when it answers
// ---------------------------------------------------------------------------

const TABLES = [
  { route: "block-users-01", search: "?size=5", width: 390 },
  { route: "block-users-01", search: "?size=5", width: 1440 },
  { route: "block-admin-01", search: "?view=users&size=5", width: 1440 },
  { route: "block-admin-01", search: "?view=payments", width: 390 },
  { route: "block-admin-01", search: "?view=payments", width: 1440 },
];

/** The simulated request's latency, in `use-data-table.ts`. */
const LATENCY = 300;

const table = (page: Page) => page.locator('[data-slot="table"]').first();

/**
 * Lets the table's simulated request answer, under the paused clock.
 *
 * A page opened with a query asks twice: once for the default query as it
 * hydrates, and again when it reads `?view=`, `?sort=` or `?size=` from the
 * address bar, which restarts the wait. That restore is a second render, and
 * the effect that sets its timer runs a task after the demo reports itself
 * hydrated, so a single `runFor` can land between the two: it answers the
 * stale request, and the current one's timer, set after the clock stopped
 * moving, never fires. Moving the clock one latency at a time until the table
 * settles answers whichever request is current.
 */
async function answer(page: Page) {
  await expect
    .poll(async () => {
      await page.clock.runFor(LATENCY);
      return table(page).getAttribute("aria-busy");
    })
    .toBe("false");
}

/** The column widths, by their header cells. */
const columns = (page: Page) =>
  boxesOf(table(page).locator("thead th")).then((boxes) =>
    boxes.map(({ width, x }) => ({ height: 0, width, x, y: 0 }))
  );

const pager = (page: Page) =>
  boxOf(page.getByRole("button", NEXT_PAGE).first());

for (const { route, search, width } of TABLES) {
  test(`${route}${search} at ${width}px keeps its columns from skeleton to data`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await pauseClock(page);
    await gotoPreview(page, route, search);

    // The first request is in flight: skeleton rows, no count yet.
    await expect(table(page)).toHaveAttribute("aria-busy", "true");
    const skeleton = await columns(page);
    const skeletonPager = await pager(page);

    await answer(page);
    expectSameBoxes(await columns(page), skeleton, "columns, first answer");
    expectSameBox(await pager(page), skeletonPager, "pager, first answer");

    // The next page: skeleton rows again, then its data.
    await page.getByRole("button", NEXT_PAGE).first().click();
    await expect(table(page)).toHaveAttribute("aria-busy", "true");
    expectSameBoxes(await columns(page), skeleton, "columns, next page asked");

    await answer(page);
    expectSameBoxes(await columns(page), skeleton, "columns, next page");
  });
}

/** Every column each table sorts by. */
const SORTED_TABLES = [
  {
    keys: ["id", "name", "role", "seats", "lastActive"],
    search: "?view=users&size=5",
  },
  {
    keys: ["createdAt", "finishedAt", "amount", "playerEmail", "status"],
    search: "?view=payments",
  },
];

for (const { keys, search } of SORTED_TABLES) {
  for (const width of [390, 1440]) {
    test(`block-admin-01${search} at ${width}px holds its columns and pager on every page of every sort`, async ({
      page,
    }) => {
      test.slow();
      await page.setViewportSize({ width, height: 900 });
      await pauseClock(page);
      const next = () => page.getByRole("button", NEXT_PAGE).first();
      let first: { columns: Box[]; pager: Box } | undefined;

      for (const key of keys) {
        for (const direction of ["asc", "desc"]) {
          const sort = `${key}.${direction}`;
          // biome-ignore lint/performance/noAwaitInLoops: one page, navigated in turn
          await gotoPreview(page, "block-admin-01", `${search}&sort=${sort}`);
          await answer(page);
          first ??= { columns: await columns(page), pager: await pager(page) };

          // A short last page keeps the pager where a full page put it, so
          // Previous is still under the pointer that pressed Next.
          for (let pageNumber = 1; ; pageNumber++) {
            const at = `${sort}, page ${pageNumber}`;
            // biome-ignore lint/performance/noAwaitInLoops: one page at a time
            expectSameBoxes(await columns(page), first.columns, at);
            expectSameBox(await pager(page), first.pager, `pager, ${at}`);
            if (await next().isDisabled()) {
              break;
            }
            await next().click();
            await answer(page);
          }
        }
      }
    });
  }
}

/**
 * Renderers set the same date at different widths: 141px on macOS, up to
 * 150px on the Linux Chrome that CI runs, which also lets two dates differ by
 * a pixel or two. The widths checked are whichever renderer runs the test, so
 * CI holds the columns to the widest.
 */
test("block-admin-01?view=payments fits every date in its date columns", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await pauseClock(page);
  await gotoPreview(page, "block-admin-01", "?view=payments");
  const next = () => page.getByRole("button", NEXT_PAGE).first();

  // Finished starts hidden: show it from the Columns menu, as a person would.
  // Showing a column asks for no rows; the menu's entry and exit run on the
  // paused clock's frames, so the clock moves until each has happened.
  await answer(page);
  await page.getByRole("button", { name: "Columns" }).click();
  const finished = page.getByRole("menuitemcheckbox", { name: "Finished" });
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return finished.count();
    })
    .toBe(1);
  await finished.click();
  await expect(
    page.getByRole("columnheader", { name: "Finished" })
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return page.locator('[data-slot="dropdown-menu-content"]').count();
    })
    .toBe(0);

  for (let pageNumber = 1; ; pageNumber++) {
    // biome-ignore lint/performance/noAwaitInLoops: one page at a time
    await answer(page);

    for (const label of ["Created", "Finished"]) {
      const at = `${label}, page ${pageNumber}`;
      // biome-ignore lint/performance/noAwaitInLoops: one column at a time
      const { column, figures, padding, widths } = await table(page).evaluate(
        (element, name) => {
          const heads = [...element.querySelectorAll("thead th")];
          const index = heads.findIndex((head) =>
            head.textContent?.includes(name)
          );
          const cells = [...element.querySelectorAll("tbody tr")]
            .map((row) => row.querySelectorAll("td")[index])
            .filter((cell) => cell && cell.textContent !== "-");
          const style = getComputedStyle(cells[0]);
          return {
            column: heads[index].getBoundingClientRect().width,
            figures: cells.map(
              (cell) => getComputedStyle(cell).fontVariantNumeric
            ),
            padding:
              Number.parseFloat(style.paddingLeft) +
              Number.parseFloat(style.paddingRight),
            widths: cells.map((cell) => {
              const range = document.createRange();
              range.selectNodeContents(cell);
              return range.getBoundingClientRect().width;
            }),
          };
        },
        label
      );
      const widest = Math.max(...widths);

      // Tabular figures: a date's width doesn't depend on its digits, so a
      // page of wide digits ("0", "8") is no wider than a page of narrow ones
      // ("1"), which with Geist's own figures are half as wide.
      for (const value of figures) {
        expect(value, `${at}: figures`).toContain("tabular-nums");
      }
      // The column is its own width, not its widest date's, so the skeleton,
      // whose bars don't size it, and every page lay it out the same.
      expect(
        widest + padding,
        `${at}: widest date ${widest}px in a ${column}px column`
      ).toBeLessThanOrEqual(column);
    }

    if (await next().isDisabled()) {
      break;
    }
    await next().click();
  }
});

/** A search that matches nothing, in each table's own search field. */
const EMPTY_SEARCHES = [
  { label: "Search users", search: "?view=users&size=5" },
  { label: "Search payments by email", search: "?view=payments" },
];

for (const { label, search } of EMPTY_SEARCHES) {
  for (const width of [390, 1440]) {
    test(`block-admin-01${search} at ${width}px keeps its columns when a search matches nothing`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await pauseClock(page);
      await gotoPreview(page, "block-admin-01", search);
      await answer(page);
      const loaded = await columns(page);

      // The row menu was the only thing giving the last column its width.
      await page.getByLabel(label).fill("zzzz");
      await page.clock.runFor(LATENCY);
      await expect(page.getByText(NO_MATCHES)).toBeVisible();
      expectSameBoxes(await columns(page), loaded, "columns, no results");
    });
  }
}

// ---------------------------------------------------------------------------
// admin-01 selection bars: "Copied" comes and goes on a timer, under the
// pointer, so the centred bar must not change width for it
// ---------------------------------------------------------------------------

for (const view of ["users", "payments"]) {
  for (const width of [390, 1440]) {
    test(`block-admin-01?view=${view} at ${width}px keeps its selection bar still around "Copied"`, async ({
      context,
      page,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: 900 });
      await pauseClock(page);
      await gotoPreview(page, "block-admin-01", `?view=${view}`);
      await answer(page);

      await page.getByRole("checkbox", { name: SELECT_ROW }).first().click();
      const bar = page.locator('[data-slot="selection-bar"]');
      const copy = bar.getByRole("button", { name: COPY_BUTTON });
      await expect(copy).toHaveAccessibleName("Copy IDs");
      const parts = () => Promise.all([boxOf(bar), boxOf(copy)]);
      const [barBefore, copyBefore] = await parts();

      await copy.click();
      await expect(copy).toHaveAccessibleName("Copied");
      const [barDone, copyDone] = await parts();
      expectSameBox(barDone, barBefore, "bar, copied");
      expectSameBox(copyDone, copyBefore, "Copy IDs, copied");

      // "Copied" goes back on a timer, with nobody clicking.
      await page.clock.runFor(2000);
      await expect(copy).toHaveAccessibleName("Copy IDs");
      const [barAfter, copyAfter] = await parts();
      expectSameBox(barAfter, barBefore, "bar, label back");
      expectSameBox(copyAfter, copyBefore, "Copy IDs, label back");
    });
  }
}
