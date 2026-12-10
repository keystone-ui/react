import {
  expect,
  type Locator,
  type Page,
  type Route,
  test,
} from "@playwright/test";

import { awaitingReveal, delayStreamedReveal } from "./streaming";

/**
 * The docs site on a phone: the page-level settings and the chrome around
 * the content (header, sidebar drawer, search, theme builder).
 *
 * Emulation can't reproduce sticky hover, the tap highlight, the URL bar or
 * the software keyboard, so these tests pin what the DOM and CSS decide:
 * what paints on top, what fits in a short viewport, which colors the
 * browser chrome gets, and that padding reads the safe-area insets.
 * Chromium's `Emulation.setSafeAreaInsetsOverride` stands in for a notch
 * and a home indicator.
 */

const PHONE = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

/** Light and dark `--background`, as lib/theme-color.ts exports them. */
const LIGHT = "#ffffff";
const DARK = "#09090b";

const SEARCH_TRIGGER = /search/i;
const SKELETON = '[data-slot="skeleton"]';
const DARK_CLASS = /\bdark\b/;
const REGISTRY_GUIDE_URL = /install-from-the-registry/;
const STATIC_JS = /\/_next\/static\/.+\.js(\?.*)?$/;
const CHUNK_JS = /\/_next\/static\/chunks\/.+\.js(\?.*)?$/;

async function setSafeArea(
  page: Page,
  insets: { top?: number; right?: number; bottom?: number; left?: number }
) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 0, right: 0, bottom: 0, left: 0, ...insets },
  });
}

/**
 * The theme color the browser uses: the first theme-color tag whose
 * `media` matches, as the HTML spec picks it. Lowercased, since the tag
 * that follows the class spells its color in uppercase.
 */
function themeColor(page: Page) {
  return page.evaluate(() => {
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      const media = meta.getAttribute("media");
      if (!media || matchMedia(media).matches) {
        return meta.getAttribute("content")?.toLowerCase();
      }
    }
    return null;
  });
}

/**
 * Next's theme-color tags as `media content`. React finds a <meta> by its
 * `content`, so a script that rewrites one, or adds a tag React can mistake
 * for one, leaves React adding copies.
 */
function mediaThemeColors(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('meta[name="theme-color"][media]')]
      .map(
        (meta) =>
          `${meta.getAttribute("media")} ${meta.getAttribute("content")}`
      )
      .sort()
  );
}

/** The body's background as the browser paints it, as `#rrggbb`. */
function paintedBackground(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("no 2d context");
    }
    context.fillStyle = getComputedStyle(document.body).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  });
}

/**
 * The element painted at the middle of `target`, by paint order. A modal
 * dialog sets `pointer-events: none` on the page behind it, which hit
 * testing would skip; the header is made hit-testable first so a header
 * painted over the target is found.
 */
function paintedOnTop(target: Locator) {
  return target.evaluate((element) => {
    const header = document.getElementById("nd-subnav");
    if (header) {
      header.style.pointerEvents = "auto";
    }
    const box = element.getBoundingClientRect();
    const top = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2
    );
    if (header) {
      header.style.pointerEvents = "";
    }
    return top === element || element.contains(top)
      ? "target"
      : (top?.closest("[id]")?.id ?? top?.tagName ?? "nothing");
  });
}

async function openSearch(page: Page) {
  const input = page.getByRole("dialog").getByRole("combobox", {
    name: "Search",
  });
  // A phone gets the icon-only trigger ("Open Search").
  await page
    .getByRole("button", { name: SEARCH_TRIGGER })
    .filter({ visible: true })
    .first()
    .click();
  await expect(input).toBeVisible();
  return input;
}

test.describe("the page on a phone", () => {
  test.use(PHONE);

  // Fumadocs sizes the header's icon buttons for a mouse: search, the
  // sidebar and the home menu were 34px squares under a thumb, and the
  // theme builder's own buttons 32px. Under a finger every icon-only
  // control in a header takes the control ladder's 40px.
  test("gives a finger 40px on every icon button in a header", async ({
    page,
  }) => {
    for (const path of ["/docs/components/button", "/", "/theme-builder"]) {
      // biome-ignore lint/performance/noAwaitInLoops: one page at a time
      await page.goto(path);
      const icons = await page.locator("header").evaluateAll((headers) =>
        headers.flatMap((header) =>
          [...header.querySelectorAll("button, a[href]")]
            .filter(
              (control) =>
                control.getClientRects().length > 0 &&
                !control.textContent?.trim() &&
                !control.querySelector("img")
            )
            .map((control) => {
              const box = control.getBoundingClientRect();
              return {
                name:
                  control.getAttribute("aria-label") ??
                  control.getAttribute("title"),
                width: box.width,
                height: box.height,
              };
            })
        )
      );
      // Search and the menu everywhere, plus the builder's three.
      expect(icons.length, path).toBeGreaterThanOrEqual(2);
      expect(
        icons.filter((box) => box.width < 40 || box.height < 40),
        path
      ).toEqual([]);
    }
  });

  test("gives the browser chrome the page's background, in the mode the page shows", async ({
    page,
  }) => {
    // The site switches theme with a class: a reader who picked dark on a
    // phone set to light still gets a dark page, so a theme-color chosen
    // by `prefers-color-scheme` alone would paint a white status bar over
    // it.
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("theme", "dark");
        sessionStorage.setItem("seeded", "1");
      }
    });
    await page.goto("/docs/installation");
    await expect(page.locator("html")).toHaveClass(DARK_CLASS);
    await expect.poll(() => themeColor(page)).toBe(DARK);
    // Under reduced motion base.css stops transitions (0s), so the body
    // takes the color as soon as the class lands; polled like the paint
    // checks after it.
    await expect.poll(() => paintedBackground(page)).toBe(DARK);

    // The theme hotkey (components/theme-hotkey.tsx).
    await page.keyboard.press("d");
    await expect(page.locator("html")).not.toHaveClass(DARK_CLASS);
    await expect.poll(() => themeColor(page)).toBe(LIGHT);
    await expect.poll(() => paintedBackground(page)).toBe(LIGHT);

    // A client-side navigation keeps it.
    await page.keyboard.press("d");
    await expect.poll(() => themeColor(page)).toBe(DARK);
    await page
      .locator("#nd-page")
      .getByRole("link", { name: "Install from the registry" })
      .first()
      .click();
    await expect(page).toHaveURL(REGISTRY_GUIDE_URL);
    await expect.poll(() => themeColor(page)).toBe(DARK);
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(3);
    expect(await mediaThemeColors(page)).toEqual([
      `(prefers-color-scheme: dark) ${DARK}`,
      `(prefers-color-scheme: light) ${LIGHT}`,
    ]);
  });

  test("sets theme-color for the stored mode before any script loads", async ({
    page,
  }) => {
    // A phone can take seconds to hydrate; the status bar is painted first.
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.route(STATIC_JS, (route: Route) => route.abort());
    await page.goto("/docs/installation");
    await expect(page.locator("html")).toHaveClass(DARK_CLASS);
    expect(await themeColor(page)).toBe(DARK);
  });

  test("keeps pull-to-refresh on the docs and turns it off in the theme builder", async ({
    page,
  }) => {
    // The docs are a scrolling document: overscroll at the top reloads,
    // as on any page. The builder is pinned to the screen with its own
    // scrolling preview, so a pull there would reload it mid-edit.
    const overscroll = () =>
      page.evaluate(() => ({
        html: getComputedStyle(document.documentElement).overscrollBehaviorY,
        preview:
          document.getElementById("theme-preview") &&
          getComputedStyle(document.getElementById("theme-preview") as Element)
            .overscrollBehaviorY,
      }));
    await page.goto("/docs/installation");
    expect((await overscroll()).html).toBe("auto");
    await page.goto("/theme-builder");
    await expect(page.locator("#theme-preview")).toBeVisible();
    expect(await overscroll()).toEqual({ html: "none", preview: "contain" });
  });

  test("lets a tap fire at once and keeps control labels out of text selection", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    const searchTrigger = page
      .getByRole("button", { name: SEARCH_TRIGGER })
      .filter({ visible: true })
      .first();
    const sidebarTrigger = page.getByRole("button", { name: "Open Sidebar" });
    const link = page.locator("#nd-page a[href]").first();
    const prose = page.locator("#nd-page p").first();
    const style = (locator: Locator) =>
      locator.evaluate((element) => {
        const s = getComputedStyle(element);
        return { touchAction: s.touchAction, userSelect: s.userSelect };
      });
    const control = { touchAction: "manipulation", userSelect: "none" };
    expect(await style(searchTrigger)).toEqual(control);
    expect(await style(sidebarTrigger)).toEqual(control);
    expect((await style(link)).touchAction).toBe("manipulation");
    // Content stays selectable.
    expect((await style(prose)).userSelect).not.toBe("none");

    // Keystone UI behaves as it does installed: none of the docs' touch
    // rules reach a plain button in a demo, or in a Keystone popup a demo
    // portals to <body>, outside the demo's box.
    //
    // The button goes in once React has hydrated the page. A node added to
    // server HTML React has yet to hydrate is a mismatch (#418): React
    // renders the page again on the client and the button is gone. The
    // loader names a demo on <html> once its code has hydrated, and the
    // preview frames around the demos hydrate with the page, before that.
    await page.locator("html[data-demo-hydrated]").waitFor({
      state: "attached",
    });
    const demo = page.locator("[data-demo]").first();
    await demo.evaluate((element) => {
      const button = document.createElement("button");
      button.id = "plain-demo-button";
      button.textContent = "Plain";
      element.append(button);
    });
    await page.evaluate(() => {
      const popup = document.createElement("div");
      popup.setAttribute("data-slot", "drawer-content");
      const button = document.createElement("button");
      button.id = "plain-portal-button";
      button.textContent = "Plain";
      popup.append(button);
      document.body.append(popup);
    });
    const installed = { touchAction: "auto", userSelect: "auto" };
    expect(await style(page.locator("#plain-portal-button"))).toEqual(
      installed
    );
    const plain = page.locator("#plain-demo-button");
    expect(await style(plain)).toEqual(installed);
    await plain.scrollIntoViewIfNeeded();
    const box = await plain.boundingBox();
    if (!box) {
      throw new Error("plain demo button has no box");
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    expect(
      await plain.evaluate((element) => ({
        active: element.matches(":active"),
        opacity: getComputedStyle(element).opacity,
      }))
    ).toEqual({ active: true, opacity: "1" });
    await page.mouse.up();
  });

  test("dims a link while it is pressed, now that the tap highlight is off", async ({
    page,
  }) => {
    // With motion on: the suite's reduced-motion setting cuts every
    // transition short, which would hide a dim that fades in.
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/docs/installation");
    const link = page
      .locator("#nd-page")
      .getByRole("link", { name: "Install from the registry" })
      .first();
    await link.scrollIntoViewIfNeeded();
    const opacity = () =>
      link.evaluate((element) => getComputedStyle(element).opacity);
    expect(await opacity()).toBe("1");
    // The link wraps onto two lines, so the middle of its bounding box is
    // the paragraph: press its first line.
    const line = await link.evaluate((element) => {
      const rect = element.getClientRects()[0];
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    await page.mouse.move(line.x, line.y);
    await page.mouse.down();
    // At once: a short tap would end before a fade showed.
    expect(await opacity()).toBe("0.6");
    // Release away from the link, so the press doesn't navigate.
    await page.mouse.move(1, 1);
    await page.mouse.up();
    await expect.poll(opacity).toBe("1");
  });
});

test.describe("overlays on a phone", () => {
  test.use(PHONE);

  test("the search field paints above the docs header", async ({ page }) => {
    await page.goto("/docs");
    const input = await openSearch(page);
    expect(await paintedOnTop(input)).toBe("target");
  });

  test("the sidebar drawer's close button paints above the docs header", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    const drawer = page.locator("#nd-sidebar-mobile");
    await expect(drawer).toBeVisible();
    const close = drawer.getByRole("button", { name: "Close Sidebar" });
    expect(await paintedOnTop(close)).toBe("target");
  });

  test("a component's drawer paints above the docs header", async ({
    page,
  }) => {
    await page.goto("/docs/components/drawer");
    const trigger = page
      .locator('[data-name="drawer-default"]')
      .getByRole("button", { name: "Open Drawer" });
    const popup = page.locator('[data-slot="drawer-content"]').first();
    // The demo's code loads after the page; a tap before it does nothing.
    await expect(async () => {
      await trigger.click();
      await expect(popup).toBeVisible({ timeout: 1000 });
    }).toPass();
    // Let it finish sliding in.
    await popup.evaluate((element) =>
      Promise.all(
        element.getAnimations({ subtree: true }).map((a) => a.finished)
      )
    );
    const title = popup.locator('[data-slot="drawer-title"]').first();
    await expect(title).toBeInViewport();
    expect(await paintedOnTop(title)).toBe("target");
  });
});

test.describe("the search dialog on a short screen", () => {
  // A phone held sideways, and a phone with the keyboard up: with
  // `interactive-widget=resizes-content`, Android shrinks the layout
  // viewport to the space above the keyboard.
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 390, height: 450 },
  ]) {
    test(`fits and reaches its last result at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/docs");
      const input = await openSearch(page);
      await input.fill("button");
      const dialog = page.getByRole("dialog");
      const results = dialog.getByRole("option");
      await expect(results.first()).toBeVisible();
      // The list takes its rows' height from a ResizeObserver, a frame or
      // so after they render.
      await page.waitForTimeout(500);

      const box = await dialog.boundingBox();
      expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
        viewport.height
      );
      expect(await paintedOnTop(input)).toBe("target");

      const last = results.last();
      await last.scrollIntoViewIfNeeded();
      const lastBox = await last.boundingBox();
      expect(
        (lastBox?.y ?? 0) + (lastBox?.height ?? Number.POSITIVE_INFINITY)
      ).toBeLessThanOrEqual(viewport.height);
    });
  }

  test("labels the return key and leaves code terms uncorrected", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/docs");
    const input = await openSearch(page);
    await expect(input).toHaveAttribute("enterkeyhint", "go");
    await expect(input).toHaveAttribute("autocorrect", "off");
    await expect(input).toHaveAttribute("autocapitalize", "none");
    await expect(input).toHaveAttribute("spellcheck", "false");
  });
});

test.describe("safe areas", () => {
  test.use(PHONE);

  test("in landscape, the docs keep clear of the notch on both sides", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await setSafeArea(page, { left: 47, right: 47, bottom: 21 });
    await page.goto("/docs/installation");
    // 844px is wide enough for the desktop layout: the sidebar runs down
    // the left edge and the header spans the screen.
    const sidebar = page.locator("#nd-sidebar");
    await expect(sidebar).toBeVisible();
    const header = page.locator("#nd-subnav [data-header-body]");
    const boxes = await Promise.all(
      [sidebar, header].map((locator) => locator.boundingBox())
    );
    for (const box of boxes) {
      expect(box?.x ?? 0).toBeGreaterThanOrEqual(47);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(844 - 47);
    }
  });

  test("the sidebar drawer keeps its footer above the home indicator", async ({
    page,
  }) => {
    await setSafeArea(page, { bottom: 34 });
    await page.goto("/docs/installation");
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    const drawer = page.locator("#nd-sidebar-mobile");
    await expect(drawer).toBeVisible();
    const padding = await drawer.evaluate(
      (element) => getComputedStyle(element).paddingBottom
    );
    expect(padding).toBe("34px");
  });

  test("the theme builder keeps its controls above the home indicator", async ({
    page,
  }) => {
    await setSafeArea(page, { bottom: 34 });
    await page.goto("/theme-builder");
    await page.getByRole("button", { name: "Customize" }).click();
    // The last row of the settings drawer, with the drawer scrolled to its
    // end as a thumb would leave it. (scrollIntoViewIfNeeded stops with the
    // row's edge on the scroller's, which rounds a fraction past it.)
    const reset = page
      .getByRole("button", { name: "Reset" })
      .filter({ visible: true });
    await expect(reset).toBeVisible();
    await page
      .locator('[data-slot="drawer-body"]')
      .evaluate((body) => body.scrollTo({ top: body.scrollHeight }));
    const box = await reset.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(844 - 34);
  });
});

test.describe("the theme builder on a phone", () => {
  test.use({ ...PHONE, viewport: { width: 390, height: 664 } });

  const CONTROLS = [
    "Theme",
    "Base Color",
    "Radius",
    "Body font",
    "Heading font",
    "Style",
    "Density",
    "Chart colors",
  ];

  test("keeps its controls in a drawer, so the preview gets the screen", async ({
    page,
  }) => {
    await page.goto("/theme-builder");
    await expect(page.locator("#theme-preview")).toBeVisible();
    // No control takes the preview's room until the drawer opens.
    await Promise.all(
      CONTROLS.map((label) =>
        expect(
          page.getByText(label, { exact: true }).filter({ visible: true })
        ).toHaveCount(0)
      )
    );
    const preview = await page.locator("#theme-preview").boundingBox();
    // 664px is an iPhone's visible height with Safari's bars showing.
    expect(preview?.height ?? 0).toBeGreaterThan(664 * 0.7);
    await page.getByRole("button", { name: "Customize" }).click();
    await Promise.all(
      CONTROLS.map((label) =>
        expect(
          page.getByText(label, { exact: true }).filter({ visible: true })
        ).toHaveCount(1)
      )
    );
    // The page itself doesn't scroll: the builder is the screen.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("block previews on a phone", () => {
  test.use(PHONE);

  test("drop the viewport-size presets, which can't fit a phone", async ({
    page,
  }) => {
    await page.goto("/docs/blocks/signin-01");
    const presets = page.getByRole("group", { name: "Viewport size" }).first();
    await expect(presets).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(presets).toBeVisible();
  });
});

test.describe("the sidebar drawer during hydration", () => {
  test.use(PHONE);

  // A tap on the drawer trigger while a demo's code is still loading was
  // a sync update to the sidebar context, and React dropped the
  // server-rendered page for the loading skeleton until the code arrived.
  test("opens without dropping the server-rendered page", async ({ page }) => {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    // The chunk with the default demo's code: held, its Suspense boundary
    // stays dehydrated.
    let heldChunks = 0;
    await page.route(CHUNK_JS, async (route: Route) => {
      const response = await route.fetch();
      const body = await response.text();
      if (body.includes("Default Button")) {
        heldChunks += 1;
        await held;
      }
      await route.fulfill({ response, body });
    });
    await page.addInitScript((selector) => {
      const w = window as typeof window & { __skeleton?: boolean };
      w.__skeleton = false;
      new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (
              node instanceof Element &&
              (node.matches(selector) || node.querySelector(selector))
            ) {
              w.__skeleton = true;
            }
          }
        }
      }).observe(document, { childList: true, subtree: true });
    }, SKELETON);
    const hydrated = page.waitForRequest((request) =>
      request.url().includes("_rsc=")
    );
    await page.goto("/docs/components/button", { waitUntil: "commit" });
    const title = page.locator("#nd-page h1");
    await expect(title).toHaveText("Button");
    await hydrated;
    await page.evaluate(() => {
      const w = window as typeof window & { __skeleton?: boolean };
      w.__skeleton = false;
    });
    const titleNode = await title.elementHandle();
    // Otherwise nothing is still loading and the test proves nothing.
    expect(heldChunks).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Open Sidebar" }).click();
    // The drawer opens at once: it doesn't wait for the demo's code.
    await expect(page.locator("#nd-sidebar-mobile")).toBeVisible();
    expect(
      await page.evaluate(
        () => (window as typeof window & { __skeleton?: boolean }).__skeleton
      )
    ).toBe(false);
    expect(await titleNode?.evaluate((node) => node.isConnected)).toBe(true);

    release();
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });

  // The streamed page waits in a hidden container for React to reveal it,
  // up to 300ms after the first paint, and React can't hydrate it until
  // then. A tap in that window changed the context above the page, and
  // React rendered the page again on the client, dropping its HTML.
  test("opens before the page is revealed without dropping it", async ({
    page,
  }) => {
    await delayStreamedReveal(page);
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

    await page.getByRole("button", { name: "Open Sidebar" }).click();
    await expect(page.locator("#nd-sidebar-mobile")).toBeVisible();

    // React swaps in the page it streamed: the server's title is on screen.
    await expect(title).toBeVisible();
    expect(
      await title.evaluate(
        (node) =>
          node === (window as typeof window & { __title?: Element }).__title
      )
    ).toBe(true);
  });
});
