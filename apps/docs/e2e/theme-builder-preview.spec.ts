import { expect, type Locator, type Page, test } from "@playwright/test";

/**
 * The preview has to show the two k2 settings, which no unit test can see:
 * a heading font reaches the titles (they read `--font-heading` and inherit
 * the body font without it), and compact density moves the controls one
 * rung down the ladder. Both are URL state, so most tests load them
 * directly; one drives the selects themselves.
 */

const PREVIEW = "#theme-preview";
const TITLE = `${PREVIEW} [data-slot="card-title"]`;
// THEME_STYLE_ID in theme-builder/constants.ts.
const THEME_STYLE = "style#theme-builder-css";
const SOURCE_SERIF = /Source Serif 4/;
const DEFAULT_K1 = "k1_zinc_0.21_0.006_285.885_default_geist";
const COMPACT_CODE =
  "k4_zinc_0.21_0.006_285.885_default_geist_source-serif_compact_default_default";
const HEADING_PARAM = /[?&]heading=source-serif/;
const DENSITY_PARAM = /[?&]density=compact/;
const ANY_HEADING_PARAM = /[?&]heading=/;
const ANY_K2_PARAM = /[?&](heading|density|style)=/;

/** The select under one of the builder's control labels. */
function control(page: Page, label: string) {
  // Visible only: below md the hidden sidebar and the open drawer both hold
  // the same labels.
  return page
    .getByText(label, { exact: true })
    .filter({ visible: true })
    .locator("..")
    .locator('[data-slot="select-trigger"]');
}

/** The text the select's trigger shows, without its chevron. */
function shown(page: Page, label: string) {
  return control(page, label).locator('[data-slot="select-value"]');
}

/** An option by the label it starts with; a Style option adds a description. */
function optionNamed(option: string) {
  return new RegExp(`^${option.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`);
}

async function choose(page: Page, label: string, option: string) {
  await control(page, label).click();
  await page.getByRole("option", { name: optionNamed(option) }).click();
  await expect(shown(page, label)).toHaveText(option);
}

function preview(page: Page) {
  const root = page.locator(PREVIEW);
  return {
    // The "View Event" button is a default-size Button (the md rung).
    button: root.getByRole("button", { name: "View Event" }),
    title: page.locator(TITLE, { hasText: "Design systems meetup" }),
  };
}

function fontFamily(page: Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily);
}

test("titles inherit the body font until a heading font is set", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  const { title } = preview(page);
  await expect(title).toBeVisible();
  // The theme (and its font variables) comes with the HTML; without it, a
  // body font read here would be the site's, not the theme's.
  await expect(page.locator(THEME_STYLE)).toBeAttached();
  const body = await fontFamily(page, PREVIEW);
  await expect
    .poll(() => title.evaluate((el) => getComputedStyle(el).fontFamily))
    .toBe(body);
});

test("the preview's pill titles stay on one line", async ({ page }) => {
  // Each pill hides its checkbox behind a negative margin. When that margin
  // outweighed the box and the gap, every unchecked title got 2px less than
  // its text, and FieldLabel's overflow-wrap: anywhere broke "Referral" and
  // "Other" mid-word.
  await page.goto("/theme-builder");
  const titles = page.locator(
    `${PREVIEW} [data-slot="field-label"][for^="demo-pill-"] [data-slot="field-title"]`
  );
  await expect(titles).toHaveCount(4);
  // The preview lays out once its theme is applied and it is on screen;
  // before that a title has no line boxes, so read until it has some.
  await titles.first().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      titles.evaluateAll((elements) =>
        elements.map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const tops = new Set(
            [...range.getClientRects()].map((rect) => Math.round(rect.top))
          );
          return `${element.textContent}: ${tops.size}`;
        })
      )
    )
    .toEqual([
      "Social Media: 1",
      "Search Engine: 1",
      "Referral: 1",
      "Other: 1",
    ]);
});

test("a heading font reaches the preview's titles", async ({ page }) => {
  await page.goto("/theme-builder?heading=source-serif");
  const { title } = preview(page);
  await expect(title).toBeVisible();
  await expect
    .poll(() => title.evaluate((el) => getComputedStyle(el).fontFamily))
    .toMatch(SOURCE_SERIF);
  // The body font stays where it was.
  expect(await fontFamily(page, PREVIEW)).not.toMatch(SOURCE_SERIF);
});

test("cozy and compact density move the preview's controls down", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  const { button } = preview(page);
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(40);

  await page.goto("/theme-builder?density=cozy");
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(36);

  await page.goto("/theme-builder?density=compact");
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(32);
});

// Density sets sizes and a style sets shape, so the two stack.
// Card padding follows the density: the default control less 16px.
test("cards tighten with the density", async ({ page }) => {
  const padding = async () =>
    Number.parseFloat(
      await page
        .locator(`${PREVIEW} [data-slot="card"]`, { hasText: "Kitchen Island" })
        .first()
        .evaluate((card) => getComputedStyle(card).paddingTop)
    );
  for (const [density, px] of [
    ["default", 24],
    ["cozy", 20],
    ["compact", 16],
  ] as const) {
    // biome-ignore lint/performance/noAwaitInLoops: one page, one URL at a time
    await page.goto(`/theme-builder?density=${density}`);
    await expect(page.locator(PREVIEW)).toBeVisible();
    await expect.poll(padding, { message: density }).toBe(px);
  }
});

test("compact density and the Soft style apply together", async ({ page }) => {
  await page.goto("/theme-builder?density=compact&style=soft");
  const { button } = preview(page);
  await expect(button).toBeVisible();
  await expect.poll(async () => (await button.boundingBox())?.height).toBe(32);
  await expect
    .poll(async () =>
      Number.parseFloat(
        await previewStyle(page, "input", "border-top-left-radius")
      )
    )
    .toBeGreaterThan(100);
});

/** A computed style of the first preview element matching `slot`. */
function previewStyle(page: Page, slot: string, property: string) {
  return page
    .locator(`${PREVIEW} [data-slot="${slot}"]`)
    .first()
    .evaluate(
      (el, prop) => getComputedStyle(el).getPropertyValue(prop),
      property
    );
}

// Regression: the Style and Density options carry a description under the
// label, and on a fixed 32px row the two lines overflowed into the next
// option. Every sidebar select's options must fit their own row.
test("every sidebar select's options fit their rows", async ({ page }) => {
  await page.goto("/theme-builder");
  await expect(page.locator(PREVIEW)).toBeVisible();
  const triggers = page
    .locator('[data-slot="customizer"] [data-slot="select-trigger"]')
    .filter({ visible: true });
  const count = await triggers.count();
  expect(count).toBeGreaterThanOrEqual(6);
  for (let i = 0; i < count; i++) {
    // biome-ignore lint/performance/noAwaitInLoops: one popup open at a time
    await triggers.nth(i).click();
    const options = page.getByRole("option").filter({ visible: true });
    await expect(options.first()).toBeVisible();
    const problems = await options.evaluateAll((els) => {
      const found: string[] = [];
      let previousBottom = Number.NEGATIVE_INFINITY;
      for (const el of els) {
        const box = el.getBoundingClientRect();
        const name = el.textContent ?? "";
        if (el.scrollHeight > el.clientHeight + 1) {
          found.push(
            `${name}: ${el.scrollHeight}px in a ${el.clientHeight}px row`
          );
        }
        if (el.scrollWidth > el.clientWidth + 1) {
          found.push(
            `${name}: ${el.scrollWidth}px wide in ${el.clientWidth}px`
          );
        }
        if (box.top < previousBottom - 0.5) {
          found.push(`${name}: overlaps the option above`);
        }
        previousBottom = box.bottom;
      }
      return found;
    });
    expect(problems, `select ${i + 1}`).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toHaveCount(0);
  }
});

test("Sharp squares every corner, whatever radius was picked", async ({
  page,
}) => {
  await page.goto("/theme-builder?style=sharp&radius=large");
  await expect(page.locator(PREVIEW)).toBeVisible();
  await Promise.all(
    ["card", "button", "input", "switch", "slider-thumb"].map((slot) =>
      expect
        .poll(() => previewStyle(page, slot, "border-top-left-radius"), {
          message: slot,
        })
        .toBe("0px")
    )
  );
  // Sharp owns the radius while it's picked.
  await expect(control(page, "Radius")).toBeDisabled();
});

test("Soft rounds single-line controls into pills and lifts cards", async ({
  page,
}) => {
  await page.goto("/theme-builder?style=soft");
  await expect(page.locator(PREVIEW)).toBeVisible();
  await expect
    .poll(async () =>
      Number.parseFloat(
        await previewStyle(page, "input", "border-top-left-radius")
      )
    )
    .toBeGreaterThan(100);
  await expect
    .poll(() => previewStyle(page, "card", "box-shadow"))
    .toContain("24px");
});

// Regression: Base UI centres the thumb on the control's end by default,
// so at 100% half of it hung past the track.
test("a slider at its maximum keeps its thumb inside the track", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  const slider = page.locator(`${PREVIEW} [data-slot="slider"]`).first();
  await expect(slider).toBeVisible();
  await slider.getByRole("slider").focus();
  await page.keyboard.press("End");
  const box = async (slot: string) =>
    slider.locator(`[data-slot="${slot}"]`).first().boundingBox();
  await expect
    .poll(async () => {
      const [thumb, control] = [
        await box("slider-thumb"),
        await box("slider-control"),
      ];
      return (
        (thumb?.x ?? 0) +
        (thumb?.width ?? 0) -
        ((control?.x ?? 0) + (control?.width ?? 0))
      );
    })
    .toBeLessThanOrEqual(0.5);
});

test("the selects set the k2 settings and clear them again", async ({
  page,
}) => {
  await page.goto("/theme-builder");
  // Each trigger shows its option's label, not the raw value.
  await expect(shown(page, "Body font")).toHaveText("Geist");
  await expect(shown(page, "Radius")).toHaveText("Default");
  // No separate heading font: the trigger names the body font it follows.
  await expect(shown(page, "Heading font")).toHaveText("Geist");
  await expect(shown(page, "Density")).toHaveText("Default");
  await expect(shown(page, "Style")).toHaveText("Default");

  await page.getByTitle("View CSS code").click();
  // The panel also shows the font items alone and the CSS, whose header
  // names them, so pick the install command by its slot.
  const install = page.locator('[data-slot="theme-install-command"]');
  const fonts = page.locator('[data-slot="theme-font-install-command"]');
  // Every code's item depends on its font items itself.
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${DEFAULT_K1}.json`
  );
  await expect(fonts).toHaveText(
    "npx shadcn@latest add https://keystoneui.io/r/font-geist.json"
  );

  await choose(page, "Heading font", "Source Serif 4");
  await expect(page).toHaveURL(HEADING_PARAM);
  await choose(page, "Density", "Compact");
  await expect(page).toHaveURL(DENSITY_PARAM);
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${COMPACT_CODE}.json`
  );
  await expect(fonts).toHaveText(
    "npx shadcn@latest add https://keystoneui.io/r/font-geist.json https://keystoneui.io/r/font-heading-source-serif.json"
  );

  // Picking the body font clears the heading font, back to following it.
  await choose(page, "Heading font", "Geist");
  await choose(page, "Density", "Default");
  await expect(page).not.toHaveURL(ANY_K2_PARAM);
  await expect(install).toHaveText(
    `npx shadcn@latest add https://keystoneui.io/r/theme/${DEFAULT_K1}.json`
  );
  await choose(page, "Body font", "Inter");
  await expect(shown(page, "Heading font")).toHaveText("Inter");
  await expect(page).not.toHaveURL(ANY_HEADING_PARAM);
});

/**
 * The command truncates, with the whole command as its title; its row, copy
 * button included, never overflows.
 */
async function expectRowFits(page: Page, slot: string) {
  const command = page.locator(`[data-slot="${slot}"]`);
  await expect(command).toBeVisible();
  await expect(command).toHaveAttribute(
    "title",
    (await command.textContent()) ?? ""
  );
  const row = command.locator("..");
  const overflow = await row.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow, slot).toBeLessThanOrEqual(0);
  await expect(row.getByRole("button")).toBeInViewport();
}

test("the install rows fit the code panel on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder?heading=source-serif");
  await page.getByTitle("View CSS code").click();
  await expectRowFits(page, "theme-install-command");
  await expectRowFits(page, "theme-font-install-command");
});

// On a phone the settings live in a drawer, so the preview gets the screen
// and nothing scrolls the page sideways. The drawer holds every setting.
test("a phone opens the settings in a drawer instead of beside the preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/theme-builder");
  await expect(page.locator(PREVIEW)).toBeVisible();
  await expect(control(page, "Style")).toHaveCount(0);
  const pageOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  );
  expect(pageOverflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Customize" }).click();
  await Promise.all(
    ["Style", "Density", "Chart colors", "Radius"].map((label) =>
      expect(control(page, label)).toBeVisible()
    )
  );
  await choose(page, "Density", "Compact");
  await expect(page).toHaveURL(DENSITY_PARAM);
});

interface PreviewFrame {
  background: string;
  font: string;
  mode: string;
  radius: string;
}

/**
 * Records the preview in every frame it is visible, from the first one,
 * keeping a frame only when something in it changed. A frame is read in
 * `requestAnimationFrame`, just before the browser paints it.
 */
async function recordPreviewFrames(page: Page) {
  await page.addInitScript(() => {
    const frames: PreviewFrame[] = [];
    let last = "";
    Object.assign(window, { __previewFrames: frames });
    const sample = () => {
      const element = document.getElementById("theme-preview");
      if (element?.checkVisibility({ visibilityProperty: true })) {
        const style = getComputedStyle(element);
        const frame = {
          background: style.backgroundColor,
          font: style.fontFamily,
          mode: element.dataset.mode ?? "",
          radius: style.getPropertyValue("--radius").trim(),
        };
        const key = JSON.stringify(frame);
        if (key !== last) {
          last = key;
          frames.push(frame);
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  return () =>
    page.evaluate(
      () =>
        (window as typeof window & { __previewFrames: PreviewFrame[] })
          .__previewFrames
    );
}

/**
 * The preview painted the site's own tokens until the builder applied the
 * theme in an effect after hydration, then repainted: on a shared link,
 * the wrong colours and the wrong mode for a moment before the right ones.
 * The theme now comes with the server HTML, and a link's own settings are
 * applied before the preview shows.
 */
for (const [label, query, mode] of [
  ["the default theme", "", "dark"],
  ["a shared theme", "?mode=light&base=stone&radius=large", "light"],
] as const) {
  test(`${label} paints its own colours from the first frame`, async ({
    page,
  }) => {
    const frames = await recordPreviewFrames(page);
    await page.goto(`/theme-builder${query}`);
    await page.waitForLoadState("networkidle");
    await expect.poll(async () => (await frames()).length).toBeGreaterThan(0);
    const seen = (await frames()).map(
      (frame) => `${frame.mode} ${frame.background} ${frame.radius}`
    );
    expect(new Set(seen).size, seen.join("\n")).toBe(1);
    expect(seen[0]).toMatch(new RegExp(`^${mode} `));
  });
}

const GOOGLE_FONTS = /^https:\/\/fonts\.googleapis\.com\//;
// Computed `font-family` quotes a family name only when it has a space.
const JETBRAINS_MONO = /^"JetBrains Mono"/;
const INTER = /^Inter,/;
const GEIST = /^Geist,/;

/**
 * Holds every Google Fonts stylesheet until released, then answers it:
 * with an empty stylesheet, so nothing waits on the real network, or with
 * a network failure.
 */
async function holdFontSheets(page: Page, answer: "serve" | "fail" = "serve") {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(GOOGLE_FONTS, async (route) => {
    await released;
    if (answer === "fail") {
      await route.abort();
    } else {
      await route.fulfill({ body: "", contentType: "text/css" });
    }
  });
  return release;
}

function radius(page: Page) {
  return page
    .locator(PREVIEW)
    .evaluate((el) => getComputedStyle(el).getPropertyValue("--radius").trim());
}

/**
 * A picked font used to switch the preview at once, to the fallback face,
 * and again when the web font arrived: two reflows per pick. The preview
 * keeps the face it has until the picked one has loaded and switches once,
 * and nothing else waits for it.
 */
test("a picked web font shows once it has loaded; the rest never waits", async ({
  page,
}) => {
  const release = await holdFontSheets(page);
  await page.goto("/theme-builder");
  await choose(page, "Body font", "JetBrains Mono");
  await choose(page, "Radius", "Large");
  await expect.poll(() => radius(page)).toBe("0.875rem");
  expect(await fontFamily(page, PREVIEW)).toMatch(GEIST);
  release();
  await expect.poll(() => fontFamily(page, PREVIEW)).toMatch(JETBRAINS_MONO);
});

test("a pick replaced while its font loads never shows", async ({ page }) => {
  const frames = await recordPreviewFrames(page);
  const release = await holdFontSheets(page);
  await page.goto("/theme-builder");
  await choose(page, "Body font", "JetBrains Mono");
  await choose(page, "Body font", "Inter");
  release();
  await expect.poll(() => fontFamily(page, PREVIEW)).toMatch(INTER);
  const fonts = (await frames()).map(({ font }) => font);
  expect(fonts.filter((font) => JETBRAINS_MONO.test(font))).toEqual([]);
});

test("a font that fails to load still switches, to its fallback", async ({
  page,
}) => {
  const release = await holdFontSheets(page, "fail");
  await page.goto("/theme-builder");
  await choose(page, "Body font", "JetBrains Mono");
  release();
  await expect.poll(() => fontFamily(page, PREVIEW)).toMatch(JETBRAINS_MONO);
});

test("a font that never arrives switches after a wait", async ({ page }) => {
  const release = await holdFontSheets(page, "fail");
  await page.goto("/theme-builder");
  await choose(page, "Body font", "JetBrains Mono");
  await expect
    .poll(() => fontFamily(page, PREVIEW), { timeout: 10_000 })
    .toMatch(JETBRAINS_MONO);
  release();
});

// The buttons keep their names ("Copy theme link"), so a screen reader hears
// the confirmation from the polite region CopyButton puts beside a named one.
const announcement = (button: Locator) =>
  button.locator("xpath=following-sibling::*[@aria-live='polite'][1]");

test.describe("copying", () => {
  test("the theme link and the CSS confirm once they are on the clipboard", async ({
    context,
    page,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/theme-builder?radius=large");
    const link = page.getByRole("button", { name: "Copy theme link" });
    await expect(announcement(link)).toHaveText("");
    await link.click();
    await expect(link).toHaveAttribute("data-copied", "true");
    await expect(announcement(link)).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      page.url()
    );

    await page.getByRole("button", { name: "View CSS code" }).click();
    const css = page.getByRole("button", { name: "Copy CSS" });
    await css.click();
    await expect(css).toHaveAttribute("data-copied", "true");
    await expect(announcement(css)).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "--radius: 0.875rem;"
    );
  });

  // Clipboard access fails whenever the page isn't focused or the context
  // isn't secure. The share button then threw an unhandled rejection, and
  // the CSS copy did too; neither may claim a copy that didn't happen.
  test("a refused write confirms nothing and throws nothing", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const attempts: string[] = [];
      Object.assign(window, { __writes: attempts });
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: (text: string) => {
            attempts.push(text);
            return Promise.reject(
              new DOMException("Write permission denied.", "NotAllowedError")
            );
          },
        },
      });
    });
    const writes = () =>
      page.evaluate(
        () => (window as typeof window & { __writes: string[] }).__writes.length
      );
    await page.goto("/theme-builder");
    const link = page.getByRole("button", { name: "Copy theme link" });
    await link.click();
    await expect.poll(writes).toBe(1);
    await page.getByRole("button", { name: "View CSS code" }).click();
    const css = page.getByRole("button", { name: "Copy CSS" });
    await css.click();
    await expect.poll(writes).toBe(2);
    await expect(link).not.toHaveAttribute("data-copied");
    await expect(css).not.toHaveAttribute("data-copied");
    await expect(announcement(link)).toHaveText("");
    await expect(announcement(css)).toHaveText("");
    expect(errors).toEqual([]);
  });
});
