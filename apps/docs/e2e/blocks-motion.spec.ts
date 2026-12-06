import { expect, type Locator, type Page, test } from "@playwright/test";

import { gotoPreview } from "./preview";

/**
 * Motion in the blocks: what animates, for how long, and what doesn't.
 *
 * Keyboard actions get no motion, a frequent action doesn't replay an
 * entrance, and reduced motion stops movement, including movement a library
 * drives from JavaScript. Motion is read where it happens: computed
 * transitions, running animations, and positions sampled once per frame.
 */

const STRONG_EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
/** `--ease-ks-in-out`, for something already on screen that moves. */
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
const CURVE_NUMBER = /-?\d*\.?\d+/g;

/** A cubic-bezier's four numbers, however the curve was written. */
function curve(value: string): string {
  return (value.match(CURVE_NUMBER) ?? []).map(Number).join();
}

/**
 * What `startSampling` reads on each frame, in px: the first chart bar's
 * height, or the top of the element stored in `probe.marked`.
 */
type Reading = "bar" | "marked";

interface Probe {
  done?: boolean;
  marked?: Element | null;
  samples: number[];
}

/**
 * Reads `reading` once per frame for 30 frames from the first frame it
 * exists in, so a slow render on a busy machine still yields 30 readings.
 * When it already exists, the first reading is taken before this returns,
 * so it is from before whatever the test does next. Gives up after 300
 * frames.
 */
function startSampling(page: Page, reading: Reading): Promise<void> {
  return page.evaluate((what) => {
    const holder = window as unknown as { probe?: Probe };
    holder.probe ??= { samples: [] };
    const probe = holder.probe;
    probe.samples = [];
    probe.done = false;
    const read = () => {
      const element =
        what === "bar"
          ? document.querySelector(".recharts-rectangle")
          : probe.marked;
      if (!element) {
        return null;
      }
      const box = element.getBoundingClientRect();
      return Math.round(what === "bar" ? box.height : box.top);
    };
    const taken = probe.samples;
    let frames = 0;
    const tick = () => {
      const value = read();
      if (value !== null) {
        taken.push(value);
      }
      frames += 1;
      if (taken.length < 30 && frames < 300) {
        requestAnimationFrame(tick);
      } else {
        probe.done = true;
      }
    };
    tick();
  }, reading);
}

/** The readings, once sampling has finished. */
async function samples(page: Page): Promise<number[]> {
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { probe: Probe }).probe.done)
    )
    .toBe(true);
  return page.evaluate(
    () => (window as unknown as { probe: Probe }).probe.samples
  );
}

/**
 * Running animations on a match for `selector` or inside one, or, `around`,
 * on an element that holds one.
 */
function runningOn(
  page: Page,
  selector: string,
  around = false
): Promise<number> {
  return page.evaluate(
    ({ match, holds }) =>
      document.getAnimations().filter((animation) => {
        const target =
          animation.effect instanceof KeyframeEffect
            ? animation.effect.target
            : null;
        if (animation.playState !== "running" || !target) {
          return false;
        }
        return holds
          ? target.querySelector(match) !== null
          : target.closest(match) !== null;
      }).length,
    { holds: around, match: selector }
  );
}

/**
 * Records every element script animates from here on, as each animation
 * starts, so a count does not depend on reading it inside the motion's own
 * time.
 */
function recordScriptAnimations(page: Page): Promise<void> {
  return page.evaluate(() => {
    const holder = window as unknown as { animated: Element[] };
    holder.animated = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (
      this: Element,
      ...args: Parameters<Element["animate"]>
    ) {
      holder.animated.push(this);
      return animate.apply(this, args);
    };
  });
}

/**
 * Recorded script animations on a match for `selector` or inside one, or,
 * `around`, on an element that holds one.
 */
function scriptAnimatedOn(
  page: Page,
  selector: string,
  around = false
): Promise<number> {
  return page.evaluate(
    ({ match, holds }) =>
      (window as unknown as { animated: Element[] }).animated.filter(
        (target) =>
          holds
            ? target.querySelector(match) !== null
            : target.closest(match) !== null
      ).length,
    { holds: around, match: selector }
  );
}

/** Waits two frames, so a 0.01ms animation started this frame has ended. */
function twoFrames(page: Page): Promise<void> {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
}

interface Transition {
  duration: string;
  property: string;
  timing: string;
}

/** The duration a computed transition gives `property`, in seconds. */
function durationFor(style: Transition, property: string): number {
  const properties = style.property.split(",").map((p) => p.trim());
  const durations = style.duration.split(",").map((d) => Number.parseFloat(d));
  const index = properties.indexOf(property);
  expect(index, `${property} in "${style.property}"`).toBeGreaterThan(-1);
  return durations[index % durations.length] ?? Number.NaN;
}

function transitionOf(locator: Locator): Promise<Transition> {
  return locator.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      duration: style.transitionDuration,
      property: style.transitionProperty,
      timing: style.transitionTimingFunction,
    };
  });
}

/**
 * tickets-01: pick the first row up from the keyboard and move it down two
 * 25px steps, past the middle of the row below.
 */
async function startKeyboardSort(page: Page) {
  await gotoPreview(page, "block-tickets-01");
  await page.getByRole("button", { name: "Drag to reorder" }).first().focus();
  await page.keyboard.press("Space");
  const dragged = page.locator("[data-dragging]");
  await expect(dragged).toHaveCount(1);
  // dnd-kit's keyboard sensor starts listening on a timeout after the
  // pick-up, so a key pressed at once can be lost: confirm each step.
  await twoFrames(page);
  for (const offset of [25, 50]) {
    // biome-ignore lint/performance/noAwaitInLoops: one step at a time
    await page.keyboard.press("ArrowDown");
    await expect(dragged).toHaveAttribute(
      "style",
      new RegExp(`translate3d\\(0px, ${offset}px`)
    );
  }
}

/** leads-01: open the first lead's record, then its email composer. */
async function openComposer(page: Page) {
  await gotoPreview(page, "block-leads-01");
  await page.locator("[data-open-lead]").first().click();
  await page.getByRole("button", { exact: true, name: "Email" }).click();
  const dialog = page.getByRole("dialog", { name: "New email" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("block motion, with motion allowed", () => {
  test.use({ reducedMotion: "no-preference" });

  test("admin-01 grows its chart once, not on every return to Overview", async ({
    page,
  }) => {
    await gotoPreview(page, "block-admin-01");
    const bar = page.locator(".recharts-rectangle").first();
    await expect(bar).toBeVisible();
    // Leave only once the 250ms entrance is over: the bar is the same height
    // in two readings further apart than that. Leaving mid-entrance and
    // coming back plays it again, which is not what this checks.
    let last = 0;
    await expect
      .poll(
        async () => {
          const height = Math.round((await bar.boundingBox())?.height ?? 0);
          const same = height > 0 && height === last;
          last = height;
          return same;
        },
        { intervals: [400] }
      )
      .toBe(true);

    const nav = page.locator('[data-slot="sidebar-menu-button"]');
    await nav.filter({ hasText: "Users" }).click();
    await expect(page.locator(".recharts-rectangle")).toHaveCount(0);
    await startSampling(page, "bar");
    await nav.filter({ hasText: "Overview" }).click();
    const drawn = await samples(page);
    expect(drawn).toHaveLength(30);
    // Every frame shows the bar at one height: nothing grows again.
    expect(Math.max(...drawn) - Math.min(...drawn)).toBeLessThanOrEqual(1);
  });

  test("tickets-01 rows make way on the motion tokens", async ({ page }) => {
    await startKeyboardSort(page);
    const style = await transitionOf(
      page.locator('[data-slot="table-body"] tr:not([data-dragging])').first()
    );
    expect(durationFor(style, "transform")).toBe(0.18);
    expect(style.timing).toContain(STRONG_EASE_OUT);
  });

  test("tickets-01's dropped row settles into its slot without a jump", async ({
    page,
  }) => {
    await startKeyboardSort(page);
    await page.evaluate(() => {
      (window as unknown as { probe: Probe }).probe = {
        marked: document.querySelector("[data-dragging]"),
        samples: [],
      };
    });
    await startSampling(page, "marked");
    await page.keyboard.press("Space");
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    const tops = await samples(page);
    const start = tops[0];
    const end = tops.at(-1) ?? start;
    expect(end).not.toBe(start);
    // From where it was dropped to its slot, never past either end.
    for (const top of tops) {
      expect(top).toBeGreaterThanOrEqual(Math.min(start, end) - 1);
      expect(top).toBeLessThanOrEqual(Math.max(start, end) + 1);
    }
  });

  test("tickets-01's other rows stay where they look when a pointer drops a row", async ({
    page,
  }) => {
    await gotoPreview(page, "block-tickets-01");
    const handle = page
      .getByRole("button", { name: "Drag to reorder" })
      .first();
    const box = await handle.boundingBox();
    if (!box) {
      throw new Error("no drag handle");
    }
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    // Down two rows, in small steps, so the rows it passes make way.
    await page.mouse.move(x, y + 90, { steps: 20 });
    await expect(page.locator("[data-dragging]")).toHaveCount(1);
    // The row that made way for it, once it has finished moving up.
    await page.evaluate(() => {
      (window as unknown as { probe: Probe }).probe = {
        marked: document.querySelectorAll('[data-slot="table-body"] tr')[1],
        samples: [],
      };
    });
    const top = () =>
      page.evaluate(() =>
        Math.round(
          (
            window as unknown as { probe: Probe }
          ).probe.marked?.getBoundingClientRect().top ?? 0
        )
      );
    // Settled: the same top in two readings further apart than its 180ms.
    let last = Number.NaN;
    await expect
      .poll(
        async () => {
          const now = await top();
          const same = now === last;
          last = now;
          return same;
        },
        { intervals: [250] }
      )
      .toBe(true);

    await startSampling(page, "marked");
    await page.mouse.up();
    await expect(page.locator("[data-dragging]")).toHaveCount(0);
    // It is already in its new place: no frame shows it anywhere else.
    for (const sample of await samples(page)) {
      expect(Math.abs(sample - last)).toBeLessThanOrEqual(1);
    }
  });

  test("settings-02 jumps to a searched setting instead of scrolling to it", async ({
    page,
  }) => {
    await gotoPreview(page, "block-settings-02");
    // The row's distance from the pane's top, read the moment the search
    // outlines it (in the same effect that scrolls to it) and again once a
    // smooth scroll would be over.
    await page.evaluate(() => {
      const offsets: number[] = [];
      (window as unknown as { offsets: number[] }).offsets = offsets;
      new MutationObserver((records) => {
        for (const record of records) {
          const row = record.target as HTMLElement;
          if (row.hasAttribute("data-highlighted") && offsets.length === 0) {
            const pane = row.closest("main") as HTMLElement;
            const read = () =>
              Math.round(
                row.getBoundingClientRect().top -
                  pane.getBoundingClientRect().top
              );
            offsets.push(read());
            setTimeout(() => offsets.push(read()), 700);
          }
        }
      }).observe(document.body, {
        attributeFilter: ["data-highlighted"],
        subtree: true,
      });
    });
    await page.keyboard.press("/");
    const dialog = page.getByRole("dialog", { name: "Search settings" });
    await page.keyboard.type("reduce motion");
    await expect(dialog.getByRole("option").first()).toHaveText(
      "Reduce motion"
    );
    await page.keyboard.press("Enter");
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { offsets: number[] }).offsets.length
        )
      )
      .toBe(2);
    const [landed, later] = await page.evaluate(
      () => (window as unknown as { offsets: number[] }).offsets
    );
    expect(Math.abs(landed - later)).toBeLessThanOrEqual(1);
  });

  test("file-tree-01 opens and closes folders at once from the keyboard, and eases them for a click", async ({
    page,
  }) => {
    await gotoPreview(page, "block-file-tree-01");
    const folder = page.locator('[role="treeitem"][aria-expanded]').first();
    const id = (await folder.getAttribute("aria-owns")) ?? "";
    // Every height transition the folder's panel starts.
    await page.evaluate((panelId) => {
      const counter = window as unknown as { heightRuns: number };
      counter.heightRuns = 0;
      document.addEventListener("transitionrun", (event) => {
        const target = event.target as HTMLElement;
        if (target.id === panelId && event.propertyName === "height") {
          counter.heightRuns += 1;
        }
      });
    }, id);
    const heightRuns = () =>
      page.evaluate(
        () => (window as unknown as { heightRuns: number }).heightRuns
      );

    // Two frames after each toggle, so a transition would have started.
    await folder.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(folder).toHaveAttribute("aria-expanded", "false");
    await twoFrames(page);
    expect(await heightRuns()).toBe(0);
    await page.keyboard.press("ArrowRight");
    await expect(folder).toHaveAttribute("aria-expanded", "true");
    await twoFrames(page);
    expect(await heightRuns()).toBe(0);

    // A click still eases the folder shut.
    await folder.click();
    await expect(folder).toHaveAttribute("aria-expanded", "false");
    await expect.poll(heightRuns).toBeGreaterThan(0);
  });

  test("leads-01 rows glide for a pointer sort and swap at once for a keyboard one", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    await recordScriptAnimations(page);
    const glides = () => scriptAnimatedOn(page, "[data-glide-id]");
    const order = () =>
      page
        .locator("[data-glide-id]")
        .evaluateAll((rows) =>
          rows.map((row) => (row as HTMLElement).dataset.glideId).join()
        );
    const value = page
      .locator('[data-slot="table-sort-button"]')
      .filter({ hasText: "Value" });

    const unsorted = await order();
    await value.focus();
    await page.keyboard.press("Enter");
    await expect.poll(order).not.toBe(unsorted);
    await twoFrames(page);
    expect(await glides()).toBe(0);

    await value.click();
    await expect.poll(glides).toBeGreaterThan(0);
  });

  test("leads-01 rows that move on screen ease in and out", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    // A sort only moves rows that are already on screen, so every glide it
    // starts is a move.
    await page.evaluate(() => {
      const holder = window as unknown as { easings: string[] };
      holder.easings = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (
        this: Element,
        ...args: Parameters<Element["animate"]>
      ) {
        if (this instanceof HTMLElement && this.dataset.glideId) {
          const options = args[1];
          holder.easings.push(
            typeof options === "object" ? String(options.easing) : ""
          );
        }
        return animate.apply(this, args);
      };
    });
    await page
      .locator('[data-slot="table-sort-button"]')
      .filter({ hasText: "Value" })
      .click();
    const easings = () =>
      page.evaluate(() => (window as unknown as { easings: string[] }).easings);
    await expect.poll(async () => (await easings()).length).toBeGreaterThan(0);
    // The stylesheet may minify the token ("cubic-bezier(.77,0,.175,1)").
    expect(new Set((await easings()).map(curve))).toEqual(
      new Set([curve(EASE_IN_OUT)])
    );
  });

  test("leads-01's docked composer leaves faster than it arrives", async ({
    page,
  }) => {
    const dialog = await openComposer(page);
    expect(durationFor(await transitionOf(dialog), "opacity")).toBe(0.18);
    // Read a frame after the click, well inside the exit.
    const leaving = await dialog.evaluate(async (node) => {
      node.querySelector<HTMLElement>('button[aria-label="Close"]')?.click();
      await new Promise(requestAnimationFrame);
      const style = getComputedStyle(node);
      return {
        duration: style.transitionDuration,
        property: style.transitionProperty,
        timing: style.transitionTimingFunction,
      };
    });
    expect(durationFor(leaving, "opacity")).toBe(0.12);
    expect(durationFor(leaving, "translate")).toBe(0.12);
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("block motion, with reduced motion", () => {
  test("tickets-01 rows make way without moving", async ({ page }) => {
    await startKeyboardSort(page);
    const style = await transitionOf(
      page.locator('[data-slot="table-body"] tr:not([data-dragging])').first()
    );
    expect(durationFor(style, "transform")).toBeLessThan(0.001);
  });

  test("leads-01 starts no keyframes after a pointer sorts, opens a menu page or opens a record", async ({
    page,
  }) => {
    // The stylesheet's reduced-motion rule cannot reach these: script starts
    // them, so the block must not start them at all.
    await gotoPreview(page, "block-leads-01");
    await recordScriptAnimations(page);
    await page
      .locator('[data-slot="table-sort-button"]')
      .filter({ hasText: "Value" })
      .click();
    await twoFrames(page);
    expect(await scriptAnimatedOn(page, "[data-glide-id]")).toBe(0);
    expect(await runningOn(page, "[data-glide-id]")).toBe(0);

    await page.getByRole("button", { name: "Filter" }).first().click();
    // The popover's own fade in, which the library keeps under reduced
    // motion, ends before the page opens, so anything still running after it
    // is the page's.
    await expect
      .poll(() => runningOn(page, '[data-slot="popover-content"]'))
      .toBe(0);
    await page.getByRole("option", { name: "Stage" }).click();
    await twoFrames(page);
    expect(await scriptAnimatedOn(page, '[data-slot="popover-content"]')).toBe(
      0
    );
    expect(await runningOn(page, '[data-slot="popover-content"]')).toBe(0);
    await page.keyboard.press("Escape");

    await page.locator("[data-open-lead]").first().click();
    const heading = page.getByRole("heading", { level: 2 }).first();
    await expect(heading).toBeFocused();
    await twoFrames(page);
    expect(await scriptAnimatedOn(page, "h2[tabindex='-1']", true)).toBe(0);
    expect(await runningOn(page, "h2[tabindex='-1']", true)).toBe(0);
  });

  test("leads-01's docked composer fades in place, in and out", async ({
    page,
  }) => {
    const dialog = await openComposer(page);
    // In over --duration-fade, as the library's own surfaces do, and only
    // its opacity: nothing rises.
    const entering = await transitionOf(dialog);
    expect(entering.property).toBe("opacity");
    expect(durationFor(entering, "opacity")).toBe(0.125);
    expect(entering.timing).toBe(STRONG_EASE_OUT);
    // Read a frame after the click, well inside the exit.
    const leaving = await dialog.evaluate(async (node) => {
      node.querySelector<HTMLElement>('button[aria-label="Close"]')?.click();
      await new Promise(requestAnimationFrame);
      const style = getComputedStyle(node);
      return {
        connected: node.isConnected,
        duration: style.transitionDuration,
        property: style.transitionProperty,
        timing: style.transitionTimingFunction,
        translate: style.translate,
      };
    });
    // Still there, fading out at four fifths of the fade, in place.
    expect(leaving.connected).toBe(true);
    expect(leaving.property).toBe("opacity");
    expect(durationFor(leaving, "opacity")).toBe(0.1);
    expect(leaving.translate).toBe("none");
    await expect(dialog).toHaveCount(0);
  });
});
