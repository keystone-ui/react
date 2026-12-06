import { expect, test } from "@playwright/test";

import { gotoPreview } from "./preview";

const FILTER = /^Filter/;
const VIEW = /^View/;
const BRUNO = /Bruno Silva/;
const OPERATOR = /Change how it matches/;
const NOT_SAVED = /not saved/;

/**
 * leads-01's Filter and View menus with the keyboard alone.
 *
 * A page with a short list of options has no search field, so nothing on it
 * could take focus: opening Owner left focus on the popup, the arrow keys did
 * nothing, and Tab walked out of the menu onto the View button behind it.
 */
test.describe("leads-01 menus by keyboard", () => {
  test("Filter: arrows pick an owner, Tab stays in the menu, Escape returns", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    const trigger = page.getByRole("button", { name: FILTER });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByPlaceholder("Filter by…")).toBeFocused();

    await page.keyboard.type("Owner");
    await page.keyboard.press("Enter");
    const owners = page.getByRole("listbox", { name: "Owner" });
    await expect(owners).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(owners.getByRole("option", { name: BRUNO })).toContainText(
      "selected"
    );
    await expect(trigger).toContainText("1");

    // Back, the operator, ⋯, the list, and round again.
    const back = page.getByRole("button", { name: "Back" });
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: OPERATOR })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "More actions for the Owner filter" })
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(owners).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(owners).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("View: arrows reach Row height and pick Compact", async ({ page }) => {
    await gotoPreview(page, "block-leads-01");
    const trigger = page.getByRole("button", { name: VIEW });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("listbox", { name: "View settings" })
    ).toBeFocused();

    // Filter, Sort, Columns, Group, Row height.
    for (let step = 0; step < 4; step += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: key presses are sequential
      await page.keyboard.press("ArrowDown");
    }
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("listbox", { name: "Row height" })
    ).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAccessibleName(NOT_SAVED);
  });
});

const POSITION = /^\d+ of \d+$/;
const FIRST = /^1 of /;
const SECOND = /^2 of /;

/** What has focus, by the name it is announced with. */
function focusedName(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    return (active?.getAttribute("aria-label") ?? active?.innerText ?? "")
      .trim()
      .replaceAll("\n", " ");
  });
}

test.describe("leads-01 list and record by keyboard", () => {
  test("Tab walks the views, then search and the actions", async ({ page }) => {
    await gotoPreview(page, "block-leads-01");
    const views = page.getByRole("group", { name: "Saved views" });
    await views.getByRole("button").first().focus();
    const names: string[] = [];
    for (let step = 0; step < 9; step += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: Tab order is sequential
      names.push(await focusedName(page));
      await page.keyboard.press("Tab");
    }
    expect(names.slice(5)).toEqual([
      "Search leads",
      "Filter",
      "View",
      "New lead",
    ]);
  });

  test("Enter opens a record on its name, J and K step without motion, Escape returns to the row", async ({
    page,
  }) => {
    await gotoPreview(page, "block-leads-01");
    const first = page.locator("[data-open-lead]").first();
    const second = page.locator("[data-open-lead]").nth(1);
    const secondName = (await second.innerText()).trim();
    await first.focus();
    await page.keyboard.press("Enter");

    // Focus starts in the record, on its name, not at the top of the page.
    const heading = page.getByRole("heading", { level: 2 }).first();
    await expect(heading).toBeFocused();
    const position = page.getByText(POSITION);
    await expect(position).toHaveText(FIRST);

    // Count every CSS transition that starts while J steps. Under reduced
    // motion (this suite's default) none may: a transition nobody declared
    // used to run here, because the reduced-motion rule gave every element
    // a 0.01ms duration and an element's `transition-property` defaults to
    // `all`. Counting starts, not what is still running a moment later,
    // keeps the check from depending on timing.
    await page.evaluate(() => {
      const counter = window as unknown as { transitionsStarted: string[] };
      counter.transitionsStarted = [];
      document.addEventListener(
        "transitionrun",
        (event) => {
          const target = event.target as Element;
          counter.transitionsStarted.push(
            `${event.propertyName} on <${target.tagName.toLowerCase()}>`
          );
        },
        true
      );
    });
    await page.keyboard.press("j");
    await expect(position).toHaveText(SECOND);
    // Let a frame or two pass, so a transition the step started has run.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        )
    );
    const started = await page.evaluate(
      () =>
        (window as unknown as { transitionsStarted: string[] })
          .transitionsStarted
    );
    expect(started).toEqual([]);
    // A step from the keyboard appears at once: nothing on the record runs.
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation.playState === "running" &&
              animation.effect instanceof KeyframeEffect &&
              animation.effect.target instanceof Element &&
              animation.effect.target.contains(
                document.querySelector("h2[tabindex='-1']")
              )
          ).length
    );
    expect(running).toBe(0);
    await page.keyboard.press("j");
    await page.keyboard.press("k");
    await expect(position).toHaveText(SECOND);

    // Escape goes back to the list, on the lead the record ended on.
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-open-lead]").nth(1)).toBeFocused();
    expect(await focusedName(page)).toBe(secondName);
  });
});
