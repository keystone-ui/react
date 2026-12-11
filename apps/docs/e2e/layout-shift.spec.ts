import { instant } from "@next/playwright";
import { expect, type Page, type Route, test } from "@playwright/test";

import { awaitingReveal, delayStreamedReveal } from "./streaming";

/**
 * Layout-shift guards for the docs chrome.
 *
 * Each test holds back the part that arrives late (a demo's code, a page's
 * payload) so the state change happens on cue rather than on a slow
 * network, then checks that what was already on screen stayed where it was.
 * Positions are compared within a pixel, so font metrics on another machine
 * cannot fail them.
 */

const SCRIPT_CHUNK = /\/_next\/static\/chunks\/.+\.js(\?.*)?$/;

/** Hold every script chunk whose source contains `marker` until released. */
async function holdChunks(page: Page, marker: string) {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(SCRIPT_CHUNK, async (route: Route) => {
    const response = await route.fetch();
    const body = await response.text();
    if (body.includes(marker)) {
      await held;
    }
    await route.fulfill({ response, body });
  });
  return release;
}

// A chunk still in flight when a test ends is not an error.
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test.describe("a docs page with a live demo, on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // On a phone the docs sidebar becomes a drawer after hydration. That
  // update reached the page while its demos' code was still loading, and
  // React replaced the server-rendered page with the loading skeleton until
  // the code arrived: on a slow connection the whole page blinked to grey
  // bars for a second or two, and lost the reader's scroll position.
  test("keeps its server-rendered content while a demo's code loads", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as typeof window & { __skeletonAfterContent?: boolean };
      w.__skeletonAfterContent = false;
      const SKELETON = '[data-slot="skeleton"]';
      // The streamed page arrives in a hidden container before it is
      // swapped in, so content counts once its title is out of it.
      const contentShown = () => {
        const title = document.querySelector("#nd-page h1");
        return title !== null && title.closest("[hidden]") === null;
      };
      let contentSeen = false;
      new MutationObserver((records) => {
        if (!contentSeen) {
          contentSeen = contentShown();
          return;
        }
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (
              node instanceof Element &&
              (node.matches(SKELETON) || node.querySelector(SKELETON))
            ) {
              w.__skeletonAfterContent = true;
            }
          }
        }
      }).observe(document, { childList: true, subtree: true });
    });
    // The default button demo's chunk is the only one with its label.
    const release = await holdChunks(page, "Default Button");
    // Link prefetches start once the layout has hydrated.
    const hydrated = page.waitForRequest((request) =>
      request.url().includes("_rsc=")
    );

    await page.goto("/docs/components/button", { waitUntil: "commit" });
    const title = page.locator("#nd-page h1");
    await expect(title).toHaveText("Button");
    await title.evaluate((node) => {
      (window as typeof window & { __title?: Element }).__title = node;
    });

    await hydrated;
    // Give the post-hydration update its turn while the demo is held.
    await page.waitForTimeout(1000);
    const held = await page.evaluate(() => {
      const w = window as typeof window & {
        __skeletonAfterContent?: boolean;
        __title?: Element;
      };
      return {
        skeleton: w.__skeletonAfterContent,
        sameTitle: w.__title?.isConnected === true,
      };
    });
    expect(held).toEqual({ skeleton: false, sameTitle: true });

    release();
    // The page's demos hydrate together; the last one names itself here.
    await page
      .locator("html[data-demo-hydrated]")
      .waitFor({ state: "attached" });
    const after = await page.evaluate(() => {
      const w = window as typeof window & {
        __skeletonAfterContent?: boolean;
        __title?: Element;
      };
      return {
        skeleton: w.__skeletonAfterContent,
        sameTitle: w.__title?.isConnected === true,
      };
    });
    expect(after).toEqual({ skeleton: false, sameTitle: true });
  });

  // The same switch, on a load where the layout hydrates before React has
  // revealed the streamed page. React can't hydrate a page it hasn't
  // revealed, so it rendered the page again on the client and threw the
  // server's HTML away: with the demo's code still loading, the reader kept
  // the skeleton until the code arrived. Even deferred, the switch was a new
  // value for a context above the page, which is all it took.
  test("keeps its server-rendered content when the layout hydrates before the page is revealed", async ({
    page,
  }) => {
    await delayStreamedReveal(page);
    const release = await holdChunks(page, "Default Button");
    const hydrated = page.waitForRequest((request) =>
      request.url().includes("_rsc=")
    );

    await page.goto("/docs/components/button", { waitUntil: "commit" });
    const title = page.locator("#nd-page h1");
    await expect(title).toHaveText("Button");
    await title.evaluate((node) => {
      (window as typeof window & { __title?: Element }).__title = node;
    });
    await hydrated;
    expect(await awaitingReveal(title)).toBe(true);

    // React swaps in the page it streamed: the server's title is on screen.
    await expect(title).toBeVisible();
    expect(
      await title.evaluate(
        (node) =>
          node === (window as typeof window & { __title?: Element }).__title
      )
    ).toBe(true);
    release();
  });
});

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

type Box = { x: number; y: number; width: number; height: number } | null;

function expectSameBox(actual: Box, expected: Box, what: string) {
  expect(actual, what).not.toBeNull();
  expect(expected, what).not.toBeNull();
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs((actual?.[key] ?? 0) - (expected?.[key] ?? 0)),
      `${what} ${key}: ${actual?.[key]} vs ${expected?.[key]}`
    ).toBeLessThanOrEqual(1);
  }
}

/** A box that must exist: an element without one fails the test here. */
function present(box: Box): NonNullable<Box> {
  if (box === null) {
    throw new Error("the element has no layout box");
  }
  return box;
}

/** The vertical middle of a box. */
function middle(box: Box) {
  const { y, height } = present(box);
  return y + height / 2;
}

// A link nobody hovered paints the route's shared shell, the page skeleton,
// until the page's own payload arrives. On a phone the skeleton had no
// table-of-contents row, so the title came in 40px below its bar, and it
// showed the pager, which sat under the bars and then dropped away. Needs
// the testing API build, like instant-navigation.spec.ts.
for (const viewport of VIEWPORTS) {
  test(`the docs page skeleton puts the title where the page's own goes at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/docs/components/button");
    await page.waitForLoadState("networkidle");
    const link = page.locator('a[href="/docs/components/select"]').first();
    // The page navigated from stays mounted but hidden, so every lookup
    // inside #nd-page keeps to what is on screen.
    const pager = page
      .locator('#nd-page [class~="@container"] a')
      .filter({ visible: true });

    let skeleton: { title: Box; description: Box; pagerLinks: number } = {
      title: null,
      description: null,
      pagerLinks: -1,
    };
    await instant(page, async () => {
      // No hover and no focus: only the shared shell is prefetched.
      await link.dispatchEvent("click");
      await page.waitForURL(
        (url) => url.pathname === "/docs/components/select"
      );
      const bars = page
        .locator('#nd-page [data-slot="skeleton"]')
        .filter({ visible: true });
      await expect(bars.first()).toBeVisible();
      skeleton = {
        title: await bars.nth(0).boundingBox(),
        description: await bars.nth(1).boundingBox(),
        pagerLinks: await pager.count(),
      };
    });

    const title = page.getByRole("heading", { level: 1, name: "Select" });
    await expect(title).toBeVisible();
    const description = page
      .locator("#nd-page h1 + p")
      .filter({ visible: true });
    // Each bar sits on the middle of the line its text will take.
    const lineOf = (box: Box, lineHeight: number) =>
      present(box).y + lineHeight / 2;
    const titleLine = await title.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).lineHeight)
    );
    const descriptionLine = await description.evaluate((node) =>
      Number.parseFloat(getComputedStyle(node).lineHeight)
    );
    expect(
      Math.abs(
        middle(skeleton.title) - lineOf(await title.boundingBox(), titleLine)
      )
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(
        middle(skeleton.description) -
          lineOf(await description.boundingBox(), descriptionLine)
      )
    ).toBeLessThanOrEqual(1);
    expect(skeleton.pagerLinks).toBe(0);
  });
}

// A calendar reads the clock, so its demos render after hydration behind a
// placeholder. The placeholder was a fixed 288px whatever the calendar, and
// a calendar showing the current month is four to six weeks tall, so every
// preview under one jumped when it rendered.
for (const viewport of VIEWPORTS) {
  for (const [month, now] of [
    ["a five-week month", "2026-06-15T12:00:00"],
    ["a six-week month", "2026-08-15T12:00:00"],
  ]) {
    test(`calendar demos keep their frames when they render, in ${month} at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.clock.setFixedTime(new Date(now));
      // react-day-picker is in every calendar demo's code, and only theirs.
      const release = await holdChunks(page, "rdp-");
      await page.goto("/docs/components/calendar");

      const previews = page.locator('[data-name^="calendar-"]');
      const placeholder = previews.locator(
        '[aria-hidden="true"].animate-pulse'
      );
      const count = await previews.count();
      await expect(placeholder).toHaveCount(count);
      // The page can still be waiting for React to swap it in from the
      // hidden container it streamed into (see ./streaming.ts), where every
      // box measures zero.
      await expect(previews.filter({ visible: true })).toHaveCount(count);
      const placeholders = await previews.evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return { x, y, width, height };
        })
      );

      release();
      await expect(placeholder).toHaveCount(0);
      await expect(previews.locator('[data-slot="calendar"]')).toHaveCount(
        await previews.count()
      );
      const rendered = await previews.evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return { x, y, width, height };
        })
      );

      expect(rendered.length).toBe(placeholders.length);
      for (const [i, box] of rendered.entries()) {
        expectSameBox(box, placeholders[i] ?? null, `calendar preview ${i}`);
      }
    });
  }
}

// The builder's controls share one row in a panel pinned under the
// preview. A trigger that resized with its value slid the controls after
// it, and the panel wasn't pinned at all: the page had grown to the
// preview's full length, so the controls moved whenever a font or density
// changed the preview's height.
const BUILDER_CONTROLS = [
  "Style",
  "Density",
  "Base Color",
  "Theme",
  "Chart colors",
  "Heading font",
  "Body font",
  "Radius",
] as const;

const GOOGLE_FONTS = /^https:\/\/fonts\.googleapis\.com\//;

/**
 * Hold every Google Fonts stylesheet request until released. The page then
 * counts each stylesheet link that has loaded or failed, so a test can wait
 * for all of them without hanging when the network is down.
 */
async function holdGoogleFonts(page: Page) {
  await page.addInitScript(() => {
    const settled = new WeakSet<EventTarget>();
    const mark = (event: Event) => {
      if (event.target instanceof HTMLLinkElement) {
        settled.add(event.target);
      }
    };
    document.addEventListener("load", mark, true);
    document.addEventListener("error", mark, true);
    Object.assign(window, {
      __stylesheetSettled: (link: HTMLLinkElement) => settled.has(link),
    });
  });
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(GOOGLE_FONTS, async (route: Route) => {
    await held;
    await route.continue();
  });
  return release;
}

/** Wait until every Google Fonts stylesheet on the page has loaded or failed. */
async function googleFontsSettled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { __stylesheetSettled: settled } = window as typeof window & {
          __stylesheetSettled: (link: HTMLLinkElement) => boolean;
        };
        return [
          ...document.querySelectorAll<HTMLLinkElement>(
            'link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]'
          ),
        ].every(settled);
      })
    )
    .toBe(true);
}

for (const viewport of VIEWPORTS) {
  test(`theme builder controls stay put while a theme is edited at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    // The builder loads the preview's fonts from Google Fonts. Holding them
    // until the controls are measured makes the first measurement the page
    // before any of them arrive, however fast the network is, so a font
    // that changes the page outside the preview fails the test every time.
    const releaseFonts = await holdGoogleFonts(page);
    // The theme comes with the HTML. Its font is the site's own Geist, so
    // nothing is asked of Google Fonts until a font is picked, and the
    // load event isn't held.
    await page.goto("/theme-builder");
    // The site's own fonts; a held stylesheet declares no faces to wait for.
    await page.evaluate(async () => {
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    });

    // Visible only: below md the hidden sidebar and the open drawer both
    // hold the same labels.
    const label = (text: string) =>
      page.getByText(text, { exact: true }).filter({ visible: true });
    const trigger = (text: string) =>
      label(text)
        .locator("..")
        .getByRole("button")
        .or(label(text).locator("..").getByRole("combobox"))
        .first();
    // Below md the settings are in a drawer; open it, and keep it open for
    // every pick. The sidebar and the drawer scroll vertically, so measure
    // from the top each time.
    if (viewport.width < 768) {
      await page.getByRole("button", { name: "Customize" }).click();
    }
    const boxes = async () => {
      await page
        .locator('[data-slot="customizer"]')
        .filter({ visible: true })
        .evaluate((panel) =>
          panel.parentElement?.scrollTo({ top: 0, behavior: "instant" })
        );
      return Promise.all(
        BUILDER_CONTROLS.map((label) => trigger(label).boundingBox())
      );
    };
    const before = await boxes();
    releaseFonts();

    const choose = async (label: string, option: string) => {
      await trigger(label).click();
      // By the label it starts with: a Style option adds a description.
      await page
        .getByRole("option", { name: new RegExp(`^${option}(\\s|$)`) })
        .click();
      await expect(page.getByRole("listbox")).toHaveCount(0);
    };
    await choose("Radius", "Large");
    await choose("Body font", "JetBrains Mono");
    await choose("Heading font", "Source Serif 4");
    await choose("Density", "Compact");
    await choose("Style", "Soft");
    await choose("Chart colors", "Teal");
    await trigger("Base Color").click();
    await page.getByRole("button", { name: "Neutral", exact: true }).click();
    await page.keyboard.press("Escape");
    // The picked fonts load from the network and reflow the preview. A
    // stylesheet still in flight declares no faces yet, so `fonts.ready`
    // alone could resolve before its fonts are even requested.
    await googleFontsSettled(page);
    await page.evaluate(async () => {
      document.body.getBoundingClientRect();
      await document.fonts.ready;
    });

    const after = await boxes();
    for (const [i, label] of BUILDER_CONTROLS.entries()) {
      expectSameBox(after[i] ?? null, before[i] ?? null, label);
    }
  });
}
