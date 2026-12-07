import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * Motion in the docs site's own chrome: the search dialog, the theme
 * switch, the code expand, the docs sidebar, the theme builder preview and
 * the Fumadocs surfaces a phone reaches (drawer, tab switcher, table of
 * contents, home menu).
 *
 * The rules come from the library: no motion on a keyboard surface or a
 * keyboard shortcut, overlays on the Modal overlay timing, popups on the
 * popup timing, disclosures on the Collapsible timing, all on Keystone's
 * motion tokens (`--duration-*`, `--ease-*` in @keystoneui/react/base.css).
 * Fumadocs' `--animate-fd-*` tokens are pointed at them in app/global.css.
 *
 * The suite runs under reduced motion, which stops transitions and cuts
 * animations to a frame (bar the fades checked below), so timing tests
 * turn motion back on and check that it took.
 */

/** What the search dialog watcher reports once the panel has gone. */
interface SearchClose {
  overlay: string;
  panelGoneAfter: number;
  pressed: boolean;
}

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";
const SEARCH_TRIGGER = /search/i;
const DARK_CLASS = /\bdark\b/;

const PHONE = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

async function motionOn(page: Page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

async function expectMotionOn(page: Page) {
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  ).toBe(false);
}

async function expectReducedMotion(page: Page) {
  expect(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches
    )
  ).toBe(true);
}

function animationOf(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      easing: style.animationTimingFunction,
    };
  });
}

function transitionOf(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      property: style.transitionProperty,
      duration: style.transitionDuration,
      easing: style.transitionTimingFunction,
    };
  });
}

/**
 * Resolves with the computed animation of the element matching `selector`
 * at the moment its `data-state` turns "closed". Read in a
 * MutationObserver, so it doesn't race a closing animation.
 */
function closingAnimation(page: Page, selector: string) {
  return page.evaluate(
    (target) =>
      new Promise<{ name: string; duration: string; easing: string }>(
        (resolve) => {
          const observer = new MutationObserver(() => {
            const element = document.querySelector(target);
            if (element?.getAttribute("data-state") === "closed") {
              observer.disconnect();
              const style = getComputedStyle(element);
              resolve({
                name: style.animationName,
                duration: style.animationDuration,
                easing: style.animationTimingFunction,
              });
            }
          });
          observer.observe(document.body, {
            attributes: true,
            attributeFilter: ["data-state"],
            subtree: true,
          });
        }
      ),
    selector
  );
}

test.describe("the search dialog", () => {
  test.beforeEach(async ({ page }) => {
    await motionOn(page);
  });

  test("opens and closes with no motion on the panel, behind a short overlay fade", async ({
    page,
  }) => {
    await page.goto("/docs");
    await expectMotionOn(page);
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // A keyboard surface: the panel neither scales nor fades.
    expect((await animationOf(dialog)).name).toBe("none");
    expect(
      await dialog.evaluate((element) => element.getAnimations().length)
    ).toBe(0);
    // The overlay keeps the library's Modal overlay fade.
    const overlay = page.locator('.fixed.inset-0[data-state="open"]');
    expect(await animationOf(overlay)).toEqual({
      name: "fd-fade-in",
      duration: "0.125s",
      easing: EASE_OUT,
    });

    // Results take their height at once; typing doesn't tween the list.
    const input = dialog.getByRole("combobox", { name: "Search" });
    await input.fill("button");
    await expect(dialog.getByRole("option").first()).toBeVisible();
    const list = dialog.locator(":has(> #fd-search-list)");
    expect((await transitionOf(list)).property).toBe("none");

    // Escape removes the panel at once while the overlay fades out. The
    // watcher is installed, and awaited, before the key goes down. Started
    // without an await, it raced the key press: when the keydown won, the
    // start time stayed 0 and the test measured the time since navigation
    // (991ms and 1970ms on one CI run) instead of the close.
    await page.evaluate(() => {
      const target = window as Window & { searchClosed?: Promise<SearchClose> };
      target.searchClosed = new Promise<SearchClose>((resolve) => {
        let pressed = 0;
        window.addEventListener(
          "keydown",
          () => {
            pressed = performance.now();
          },
          { capture: true, once: true }
        );
        const observer = new MutationObserver(() => {
          if (!document.querySelector('[role="dialog"]')) {
            observer.disconnect();
            const overlayElement = document.querySelector(
              ".fixed.inset-0[data-state]"
            );
            const style = overlayElement && getComputedStyle(overlayElement);
            resolve({
              panelGoneAfter: performance.now() - pressed,
              pressed: pressed > 0,
              overlay: style
                ? `${style.animationName} ${style.animationDuration} ${style.animationTimingFunction}`
                : "gone",
            });
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
      });
    });
    await page.keyboard.press("Escape");
    const {
      panelGoneAfter,
      pressed,
      overlay: fading,
    } = await page.evaluate(
      () =>
        (window as Window & { searchClosed?: Promise<SearchClose> })
          .searchClosed as Promise<SearchClose>
    );
    // The watcher saw the key, so the time below runs from the press.
    expect(pressed).toBe(true);
    // It used to scale out over 300ms first. The bound sits under that, with
    // room for a slow runner's commit.
    expect(panelGoneAfter).toBeLessThan(250);
    expect(fading).toBe(`fd-fade-out 0.1s ${EASE_OUT}`);
  });
});

test.describe("the theme switch", () => {
  test.beforeEach(async ({ page }) => {
    await motionOn(page);
    // Count View Transitions: the toggle crossfades, the hotkey must not.
    await page.addInitScript(() => {
      const start = document.startViewTransition?.bind(document);
      (window as unknown as { viewTransitions: number }).viewTransitions = 0;
      if (start) {
        document.startViewTransition = ((...args: Parameters<typeof start>) => {
          (window as unknown as { viewTransitions: number }).viewTransitions++;
          return start(...args);
        }) as typeof start;
      }
    });
  });

  const viewTransitions = (page: Page) =>
    page.evaluate(
      () => (window as unknown as { viewTransitions: number }).viewTransitions
    );
  const isDark = async (page: Page) =>
    DARK_CLASS.test((await page.locator("html").getAttribute("class")) ?? "");

  test("the D hotkey swaps the theme at once; the toggle keeps its crossfade", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expectMotionOn(page);
    // Hydrated: the toggle shows the active mode only after mount.
    await expect(
      page.locator("[data-theme-toggle] .bg-fd-accent").first()
    ).toBeVisible();
    const dark = await isDark(page);

    await page.keyboard.press("d");
    await expect.poll(() => isDark(page)).toBe(!dark);
    expect(await viewTransitions(page)).toBe(0);

    await page.locator("[data-theme-toggle]").filter({ visible: true }).click();
    await expect.poll(() => isDark(page)).toBe(dark);
    expect(await viewTransitions(page)).toBe(1);
  });

  test("typing D in the search field leaves the theme alone", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expect(
      page.locator("[data-theme-toggle] .bg-fd-accent").first()
    ).toBeVisible();
    const dark = await isDark(page);
    await page
      .getByRole("button", { name: SEARCH_TRIGGER })
      .filter({ visible: true })
      .first()
      .click();
    const input = page
      .getByRole("dialog")
      .getByRole("combobox", { name: "Search" });
    await input.pressSequentially("d");
    await expect(input).toHaveValue("d");
    expect(await isDark(page)).toBe(dark);
    // Nor does a D pressed with a modifier, or inside the open dialog.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.keyboard.press("Shift+ControlOrMeta+d");
    expect(await isDark(page)).toBe(dark);
  });
});

test.describe("the code expand", () => {
  test.beforeEach(async ({ page }) => {
    await motionOn(page);
  });

  for (const [surface, path] of [
    ["component preview", "/docs/components/button"],
    ["block preview", "/docs/blocks/signin-01"],
  ] as const) {
    test(`runs on the library's disclosure timing in the ${surface}`, async ({
      page,
    }) => {
      await page.goto(path);
      await expectMotionOn(page);
      const expand = page.getByRole("button", { name: "Expand" }).first();
      await expect(expand).toBeVisible();
      // The tweened box is the code section's first child; the chevron is
      // the button's icon.
      const box = expand.locator(
        "xpath=ancestor::div[contains(@class,'rounded-b-xl')][1]/div[1]"
      );
      expect(await transitionOf(box)).toEqual({
        property: "height",
        duration: "0.18s",
        easing: EASE_OUT,
      });
      expect(await transitionOf(expand.locator("svg"))).toMatchObject({
        duration: "0.18s",
        easing: EASE_OUT,
      });
    });

    // The pill answered a hover and nothing else: a mouse press showed no
    // sign that it was heard. It presses like the library's Button now.
    test(`presses like the library's Button in the ${surface}`, async ({
      page,
    }) => {
      await page.goto(path);
      await expectMotionOn(page);
      const expand = page.getByRole("button", { name: "Expand" }).first();
      await expect(expand).toBeVisible();
      expect(await transitionOf(expand)).toEqual({
        property: "scale, background-color, color",
        duration: "0.125s",
        easing: EASE_OUT,
      });
      await expectPressed(page, expand);
    });
  }
});

/**
 * Holds the mouse down on `control` until it has scaled to Button's press,
 * then slides off before letting go, so no click fires.
 */
async function expectPressed(page: Page, control: Locator) {
  await control.hover();
  await page.mouse.down();
  await expect
    .poll(() => control.evaluate((element) => getComputedStyle(element).scale))
    .toBe("0.98");
  await page.mouse.move(0, 0);
  await page.mouse.up();
}

test.describe("the docs sidebar", () => {
  const sidebar = (page: Page) => page.locator("#nd-sidebar");
  const views = (page: Page) => sidebar(page).locator("[data-view]");
  const durations = (page: Page) =>
    views(page).evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).transitionDuration)
    );

  test("a keyboard press swaps the views at once; a pointer press slides", async ({
    page,
  }) => {
    await motionOn(page);
    await page.goto("/docs/components/button");
    await expectMotionOn(page);
    const forms = sidebar(page)
      .locator('[data-view="main"]')
      .getByRole("button", { name: "Forms" });
    await forms.focus();
    await page.keyboard.press("Enter");
    const back = sidebar(page).getByRole("button", { name: "Back from Forms" });
    await expect(back).toBeFocused();
    expect(await durations(page)).toEqual(["0s", "0s"]);

    // A pointer press right after a keyboard one still slides: the
    // transition comes back in the same update that moves the views. Read
    // a frame later, well inside the 180ms slide, once React has committed.
    const running = await back.evaluate(async (button) => {
      button.dispatchEvent(
        new MouseEvent("click", { bubbles: true, detail: 1 })
      );
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const view = document.querySelector('#nd-sidebar [data-view="main"]');
      return view
        ? view
            .getAnimations()
            .map((animation) => (animation as CSSTransition).transitionProperty)
            .sort()
        : [];
    });
    expect(running).toEqual(["opacity", "translate"]);
    await expect(forms).toBeFocused();
    expect(await durations(page)).toEqual(["0.18s", "0.18s"]);
    expect(await transitionOf(views(page).first())).toMatchObject({
      property: "opacity, translate",
      easing: EASE_OUT,
    });
  });

  test("a page change opens its section at once", async ({ page }) => {
    await motionOn(page);
    await page.goto("/docs/components/button");
    await sidebar(page)
      .locator('[data-view="main"]')
      .getByRole("button", { name: "Forms" })
      .click();
    await sidebar(page).getByRole("link", { name: "Checkbox" }).click();
    await page.waitForURL(
      (url) => url.pathname === "/docs/components/checkbox"
    );
    // Back to Button, a top-level page: the sidebar returns to the main
    // list because the page changed, not because of a press on it.
    await page.goBack();
    await page.waitForURL((url) => url.pathname === "/docs/components/button");
    await expect(
      sidebar(page).locator('[data-view="section"]')
    ).toHaveAttribute("inert", "");
    expect(await durations(page)).toEqual(["0s", "0s"]);
  });

  // Like the library's Tabs and Collapsible: base.css stops the transition
  // outright under reduced motion.
  test("under reduced motion a pointer press swaps the views at once", async ({
    page,
  }) => {
    await page.goto("/docs/components/button");
    await expectReducedMotion(page);
    await sidebar(page)
      .locator('[data-view="main"]')
      .getByRole("button", { name: "Forms" })
      .click();
    await expect(
      sidebar(page).getByRole("button", { name: "Back from Forms" })
    ).toBeVisible();
    expect(await durations(page)).toEqual(["0s", "0s"]);
  });
});

test.describe("prose links with a mouse", () => {
  test("keep their hover fade", async ({ page }) => {
    await motionOn(page);
    await page.goto("/docs/installation");
    const link = page
      .locator("#nd-page")
      .getByRole("link", { name: "Install from the registry" })
      .first();
    await link.scrollIntoViewIfNeeded();
    expect((await transitionOf(link)).duration).toBe("0.2s");
    await link.hover();
    await expect
      .poll(() => link.evaluate((element) => getComputedStyle(element).opacity))
      .toBe("0.8");
  });
});

test.describe("Fumadocs surfaces on a phone", () => {
  test.use(PHONE);

  test.beforeEach(async ({ page }) => {
    await motionOn(page);
  });

  test("the sidebar drawer slides on the drawer curve and leaves faster", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expectMotionOn(page);
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    const drawer = page.locator("#nd-sidebar-mobile");
    await expect(drawer).toBeVisible();
    expect(await animationOf(drawer)).toEqual({
      name: "fd-sidebar-in",
      duration: "0.25s",
      easing: EASE_DRAWER,
    });
    expect(
      await animationOf(page.locator('.fixed.inset-0[data-state="open"]'))
    ).toEqual({ name: "fd-fade-in", duration: "0.125s", easing: EASE_OUT });

    const leaving = closingAnimation(page, "#nd-sidebar-mobile");
    await drawer.getByRole("button", { name: "Close Sidebar" }).click();
    expect(await leaving).toEqual({
      name: "fd-sidebar-out",
      duration: "0.2s",
      easing: EASE_DRAWER,
    });
  });

  test("the drawer's tab switcher opens on the popup timing", async ({
    page,
  }) => {
    await page.goto("/docs/components/checkbox");
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    await page
      .getByRole("complementary")
      .getByRole("button", { name: "Components", exact: true })
      .click();
    const popup = page.locator(
      '[data-radix-popper-content-wrapper] > [data-state="open"]'
    );
    await expect(popup).toBeVisible();
    expect(await animationOf(popup)).toEqual({
      name: "fd-popover-in",
      duration: "0.18s",
      easing: EASE_OUT,
    });
  });

  test("the table of contents opens on the Collapsible timing", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    const trigger = page.locator("[data-toc-popover-trigger]");
    // Only `stroke-dashoffset` and the color it draws in, not `all`.
    expect(
      (await transitionOf(trigger.locator("circle").last())).property
    ).toBe("stroke-dashoffset, color");
    await trigger.click();
    const content = page.locator(
      '[data-toc-popover-content][data-state="open"]'
    );
    await expect(content).toBeVisible();
    expect(await animationOf(content)).toEqual({
      name: "fd-collapsible-down",
      duration: "0.18s",
      easing: EASE_OUT,
    });
  });

  test("the home menu opens on the popup timing", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Toggle Menu" }).click();
    const viewport = page.locator(
      '[style*="--radix-navigation-menu-viewport-height"]'
    );
    await expect(viewport).toBeVisible();
    expect(await animationOf(viewport)).toEqual({
      name: "fd-nav-menu-in",
      duration: "0.18s",
      easing: EASE_OUT,
    });
  });
});

// The suite's default. base.css plays every animation once at 0.01ms here;
// the surfaces the library would fade (overlays, drawers, popups) fade in
// place over `--duration-fade` instead, with no slide, scale or height.
test.describe("Fumadocs surfaces under reduced motion", () => {
  test.use(PHONE);

  const FADE_IN = { name: "fd-fade-in", duration: "0.125s", easing: EASE_OUT };
  const FADE_OUT = { name: "fd-fade-out", duration: "0.1s", easing: EASE_OUT };

  test("the search overlay fades and the panel stays still", async ({
    page,
  }) => {
    await page.goto("/docs");
    await expectReducedMotion(page);
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    expect((await animationOf(dialog)).name).toBe("none");
    expect(
      await animationOf(page.locator('.fixed.inset-0[data-state="open"]'))
    ).toEqual(FADE_IN);
  });

  test("the sidebar drawer and its backdrop fade in place", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expectReducedMotion(page);
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    const drawer = page.locator("#nd-sidebar-mobile");
    await expect(drawer).toBeVisible();
    expect(await animationOf(drawer)).toEqual(FADE_IN);
    expect(
      await animationOf(page.locator('.fixed.inset-0[data-state="open"]'))
    ).toEqual(FADE_IN);

    const leaving = closingAnimation(page, "#nd-sidebar-mobile");
    await drawer.getByRole("button", { name: "Close Sidebar" }).click();
    expect(await leaving).toEqual(FADE_OUT);
    await expect(drawer).toBeHidden();
  });

  test("the drawer's tab switcher fades without scaling", async ({ page }) => {
    await page.goto("/docs/components/checkbox");
    await page.getByRole("button", { name: "Open Sidebar" }).click();
    await page
      .getByRole("complementary")
      .getByRole("button", { name: "Components", exact: true })
      .click();
    const popup = page.locator(
      '[data-radix-popper-content-wrapper] > [data-state="open"]'
    );
    await expect(popup).toBeVisible();
    expect(await animationOf(popup)).toEqual(FADE_IN);
  });

  test("the home menu fades without growing", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Toggle Menu" }).click();
    const viewport = page.locator(
      '[style*="--radix-navigation-menu-viewport-height"]'
    );
    await expect(viewport).toBeVisible();
    expect(await animationOf(viewport)).toEqual(FADE_IN);
  });

  // A disclosure, like the library's Collapsible: instant under reduced
  // motion, so it keeps base.css's single 0.01ms frame.
  test("the table of contents opens at once", async ({ page }) => {
    await page.goto("/docs/installation");
    await page.locator("[data-toc-popover-trigger]").click();
    const content = page.locator(
      '[data-toc-popover-content][data-state="open"]'
    );
    await expect(content).toBeVisible();
    const { name, duration } = await animationOf(content);
    expect(name).toBe("fd-collapsible-down");
    expect(Number.parseFloat(duration)).toBeLessThan(0.001);
  });
});

// The desktop table of contents keeps the heading being read in view by
// scrolling its own list from script (fumadocs-core's TOCItem). A script
// scroll ignores CSS `scroll-behavior`, so the call itself has to pick
// "instant" under reduced motion (patches/fumadocs-core@16.17.8.patch).
test.describe("the desktop table of contents", () => {
  // Short, so the list overflows its column and has to follow the page.
  test.use({ viewport: { width: 1440, height: 520 } });

  /** Records the `behavior` of every scroll() call on the list. */
  async function recordListScrolls(page: Page) {
    await page.addInitScript(() => {
      const calls: string[] = [];
      Object.assign(window, { __tocScrolls: calls });
      const scroll = Element.prototype.scroll;
      Element.prototype.scroll = function (this: Element, ...args: unknown[]) {
        const [options] = args;
        if (options && typeof options === "object" && this.closest("#nd-toc")) {
          calls.push(String((options as ScrollToOptions).behavior));
        }
        return Reflect.apply(scroll, this, args);
      } as Element["scroll"];
    });
  }

  /**
   * Scrolls the page to a heading halfway down the list and returns the
   * list's scroll calls.
   */
  async function followToTheMiddle(page: Page) {
    await page.goto("/docs/components/button");
    await expect(page.locator("#nd-toc a").first()).toBeVisible();
    await page
      .locator("html[data-demo-hydrated]")
      .waitFor({ state: "attached" });
    // The list is the links' nearest scrolling ancestor.
    const listScrollTop = () =>
      page
        .locator("#nd-toc a")
        .first()
        .evaluate((link) => {
          let element = link.parentElement;
          while (element && getComputedStyle(element).overflowY !== "auto") {
            element = element.parentElement;
          }
          return element?.scrollTop ?? -1;
        });
    const before = await listScrollTop();
    await page.evaluate(() => {
      const links = document.querySelectorAll("#nd-toc a");
      const href = links[Math.floor(links.length / 2)]?.getAttribute("href");
      document
        .getElementById(href?.slice(1) ?? "")
        ?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    // The list moved: the call happened, whatever its behavior.
    await expect.poll(listScrollTop).toBeGreaterThan(before);
    return page.evaluate(
      () => (window as typeof window & { __tocScrolls: string[] }).__tocScrolls
    );
  }

  test("glides with motion on", async ({ page }) => {
    await motionOn(page);
    await recordListScrolls(page);
    expect(await followToTheMiddle(page)).toContain("smooth");
  });

  test("jumps under reduced motion", async ({ page }) => {
    await expectReducedMotion(page);
    await recordListScrolls(page);
    const calls = await followToTheMiddle(page);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls).not.toContain("smooth");
  });
});

test.describe("the theme builder preview", () => {
  test("pill checkboxes ease out on the press token", async ({ page }) => {
    await motionOn(page);
    await page.goto("/theme-builder");
    await expectMotionOn(page);
    // The pill is the field inside the label; the checkbox slides into it.
    const pill = page.locator(
      'label[for="demo-pill-social-media"] > [data-slot="field"]'
    );
    const checkbox = pill.getByRole("checkbox");
    await expect(checkbox).toBeVisible();
    // The same classes as the Checkbox pill demo and story.
    const timing = { duration: "0.125s", easing: EASE_OUT };
    expect(await transitionOf(pill)).toEqual({
      property: "padding",
      ...timing,
    });
    expect(await transitionOf(checkbox)).toEqual({
      property: "margin, translate",
      ...timing,
    });
  });

  // Hand-rolled squares on Tailwind's default 150ms, with no press at all
  // with a mouse. They are the library's Button now.
  test("the header buttons press like the library's Button", async ({
    page,
  }) => {
    await motionOn(page);
    await page.goto("/theme-builder");
    await expectMotionOn(page);
    for (const name of [
      "Show the preview in light mode",
      "Copy theme link",
      "View CSS code",
    ]) {
      const button = page.getByRole("button", { name, exact: true });
      // biome-ignore lint/performance/noAwaitInLoops: one press at a time, on the one mouse
      expect(await transitionOf(button), name).toMatchObject({
        duration: "0.125s",
        easing: EASE_OUT,
      });
      expect((await transitionOf(button)).property, name).toContain("scale");
      await expectPressed(page, button);
    }
  });
});

// The home page's 48px links are drawn as buttons but answered a hover and
// nothing else, on Tailwind's default 150ms. They press like the library's
// Button now, and on a phone, which never hovers, the press shows the hover
// color while the finger is down.
test.describe("the home page calls to action", () => {
  const BUTTON_TRANSITION =
    "scale, background-color, color, border-color, box-shadow, outline-color";
  const calls = (page: Page) => [
    page.getByRole("link", { name: "Get Started" }),
    page.getByRole("link", { name: "Browse Components" }),
    page.getByRole("link", { name: "Read the Docs" }),
    // The footer has a GitHub link too; the call to action is in a section.
    page.locator("section").getByRole("link", { name: "GitHub" }),
  ];

  test("press like the library's Button, on its timing", async ({ page }) => {
    await motionOn(page);
    await page.goto("/");
    await expectMotionOn(page);
    for (const link of calls(page)) {
      // biome-ignore lint/performance/noAwaitInLoops: one press at a time, on the one mouse
      const name = await link.innerText();
      expect(await transitionOf(link), name).toEqual({
        property: BUTTON_TRANSITION,
        duration: "0.125s",
        easing: EASE_OUT,
      });
      await expectPressed(page, link);
    }
  });

  test.describe("on a phone", () => {
    test.use(PHONE);

    test("show their pressed color and scale while held", async ({ page }) => {
      await page.goto("/");
      const look = (link: Locator) =>
        link.evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            background: style.backgroundColor,
            scale: style.scale,
            touchAction: style.touchAction,
          };
        });
      for (const link of calls(page)) {
        // biome-ignore lint/performance/noAwaitInLoops: one press at a time, on the one pointer
        const name = await link.innerText();
        await link.scrollIntoViewIfNeeded();
        const rest = await look(link);
        expect(rest, name).toMatchObject({
          scale: "none",
          touchAction: "manipulation",
        });
        const box = await link.boundingBox();
        if (!box) {
          throw new Error(`${name} has no box`);
        }
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        const pressed = await look(link);
        // Slide off before letting go, so no click fires.
        await page.mouse.move(1, 1);
        await page.mouse.up();
        expect(
          {
            scale: pressed.scale,
            colorChanged: pressed.background !== rest.background,
          },
          name
        ).toEqual({ scale: "0.98", colorChanged: true });
      }
    });
  });
});
