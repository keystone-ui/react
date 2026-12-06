// @vitest-environment node

/**
 * What a component does on a phone, read from its source.
 *
 * A phone never hovers, so every `hover:` tone needs an `active:` twin to
 * show a press: Button's recipe. Before this, a tap on a SelectionBar
 * action flashed Button's page-coloured `active:bg-accent` on the inverted
 * bar, a link Button showed nothing (Button turns the browser's tap flash
 * off), and a Tag or Carousel dot showed only the grey flash.
 *
 * `hover:` itself must stay the variant from `base.css`, never a raw
 * `:hover` inside an arbitrary selector, which no media query gates: on a
 * phone it sticks after the tap. Bubble's linked content did this.
 *
 * And no `vh`: on a phone it is the height with the URL bar hidden, so a
 * `100vh` box runs under the bar. `dvh` tracks the bar, `svh` stays clear
 * of it.
 *
 * A box that scrolls vertically stops a flick at its end
 * (`overscroll-*-contain`), or the flick scrolls the page behind a popup.
 * And the browser's tap flash is turned off only on the element that draws
 * its own press.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const SRC_DIR = import.meta.dirname;
const SOURCE_FILE = /\.(tsx|ts|css)$/;

/**
 * A `hover:` utility with the variants chained before it. `group-hover` and
 * `peer-hover` are skipped: they style a part from its parent's hover,
 * which is not the element being pressed.
 */
const HOVER_TOKEN = /(?<![\w-])((?:[^\s"'`]+?:)?)hover:([^\s"'`]+)/g;
/** The media-query text Reel and Carousel spell inside arbitrary variants. */
const MEDIA_QUERY_TEXT = /^hover\)|^hover:hover/;
/**
 * A `:hover` pseudo-class written into an arbitrary selector (`[&>a:hover]`,
 * `[&:is(a):hover_svg]`), not the variant (`[a]:hover:`, always followed by
 * a colon) and not the `(hover:hover)` media query.
 */
const RAW_HOVER = /(?<!\(hover):hover(?=[\])_,>+~\s])/;
/** `100vh`, `h-screen` and friends; `dvh`/`svh`/`lvh` are fine. */
const VIEWPORT_HEIGHT =
  /(?<![\w.])\d+(?:\.\d+)?vh\b|\b(?:min-|max-)?h-screen\b/;

/** A class that makes a box scroll vertically. */
const VERTICAL_SCROLL = /(?<![\w-])overflow-(?:y-)?(?:auto|scroll)\b/;
/** The tap flash turned off, with the variants chained before it. */
const TAP_FLASH_OFF =
  /(?<![\w-])((?:[^\s"'`]+?:)?)\[-webkit-tap-highlight-color:transparent\]/g;

/**
 * Vertical scrollers that stay without `overscroll-*-contain`. `contain`
 * traps the swipe even on a box that does not overflow, so an inline box
 * that is usually short keeps chaining to the page.
 */
const NO_CONTAIN: { file: string; reason: string }[] = [
  {
    file: "hover-card.tsx",
    reason: "a HoverCard never opens on touch",
  },
  {
    file: "prompt-input.tsx",
    reason:
      "the textarea is inline and one line tall until someone writes; contain would stop a swipe over it from scrolling the page",
  },
];

/** A class constant a cell names, such as IconPicker's `CELL`. */
const CONSTANT_NAME = /\b([A-Z][A-Z_]+)\b/g;

/** Tap-target grids where two quick taps must not zoom the page. */
const TAP_GRIDS: { file: string; slot: string }[] = [
  { file: "emoji-picker.tsx", slot: "emoji-picker-emoji" },
  { file: "icon-picker.tsx", slot: "icon-picker-icon" },
];

/** `hover:` tones that need no `active:` twin, each with the reason. */
const NO_TWIN: { file: string; token: string; reason: string }[] = [
  {
    file: "slider.tsx",
    token: "hover:ring-2",
    reason: "the press is `data-dragging`, which draws the same ring",
  },
  {
    file: "slider.tsx",
    token: "hover:ring-ring/20",
    reason: "the press is `data-dragging`, which draws the same ring",
  },
  {
    file: "table.tsx",
    token: "hover:after:opacity-35",
    reason: "the resizer's press is `data-resizing`, a stronger line",
  },
  {
    file: "table.tsx",
    token: "hover:bg-transparent",
    reason: "TableEmpty cancels the row hover; there is nothing to press",
  },
  {
    file: "toggle.tsx",
    token: "hover:bg-muted",
    reason:
      "Toggle presses with `active:scale-[0.98]`; a fill would fight the pressed fill",
  },
  {
    file: "toggle.tsx",
    token: "hover:text-foreground",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle.tsx",
    token: "hover:bg-accent",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle.tsx",
    token: "hover:text-accent-foreground",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle.tsx",
    token: "dark:hover:bg-(--ks-toggle-dark-hover)",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle.tsx",
    token: "hover:bg-secondary-hover",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle.tsx",
    token: "hover:text-secondary-foreground",
    reason: "Toggle presses with `active:scale-[0.98]`",
  },
  {
    file: "toggle-group.tsx",
    token:
      "dark:aria-pressed:hover:[--ks-toggle-press:color-mix(in_oklab,var(--foreground)_10%,transparent)]",
    reason:
      "sets the variable a joined item's `dark:active:` fill reads; the press itself is `active:`",
  },
];

function sources(): { file: string; lines: string[] }[] {
  return readdirSync(SRC_DIR)
    .filter(
      (file) =>
        SOURCE_FILE.test(file) &&
        !file.includes(".test.") &&
        !file.includes(".stories.")
    )
    .map((file) => ({
      file,
      lines: readFileSync(join(SRC_DIR, file), "utf-8").split("\n"),
    }));
}

/** `hover:` tokens on a line that have no `active:` twin on the same line. */
function untwinned(line: string): string[] {
  const out: string[] = [];
  for (const [token, prefix, utility] of line.matchAll(HOVER_TOKEN)) {
    if (
      prefix.includes("group-") ||
      prefix.includes("peer-") ||
      MEDIA_QUERY_TEXT.test(`hover:${utility}`) ||
      prefix.includes("@media")
    ) {
      continue;
    }
    if (!line.includes(`${prefix}active:${utility}`)) {
      out.push(token);
    }
  }
  return out;
}

describe("touch press", () => {
  it("the patterns catch what they claim to", () => {
    expect(untwinned('"hover:bg-accent"')).toEqual(["hover:bg-accent"]);
    expect(untwinned('"hover:bg-accent active:bg-accent"')).toEqual([]);
    expect(untwinned('"[a]:hover:underline [a]:active:underline"')).toEqual([]);
    expect(untwinned('"[a]:hover:underline active:underline"')).toEqual([
      "[a]:hover:underline",
    ]);
    expect(untwinned('"group-hover/card:opacity-100"')).toEqual([]);
    expect(
      untwinned('"[@media(not_((hover:hover)_and_(pointer:fine)))]:block"')
    ).toEqual([]);

    expect(RAW_HOVER.test("[&>a:hover]:bg-accent")).toBe(true);
    expect(RAW_HOVER.test("[&_a]:hover:bg-accent")).toBe(false);
    expect(RAW_HOVER.test("@media ((hover: hover) and (pointer: fine))")).toBe(
      false
    );
    expect(RAW_HOVER.test("[@media(hover:hover)_and_(pointer:fine)]:x")).toBe(
      false
    );

    expect(VIEWPORT_HEIGHT.test("max-h-[80vh]")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("min-h-screen")).toBe(true);
    expect(VIEWPORT_HEIGHT.test("max-h-[80dvh]")).toBe(false);
    expect(VIEWPORT_HEIGHT.test("h-[100svh]")).toBe(false);
  });

  it("gives every hover tone an active: twin, the press on a phone", () => {
    const offenders: string[] = [];
    const used = new Set<(typeof NO_TWIN)[number]>();
    for (const { file, lines } of sources()) {
      if (!file.endsWith(".tsx")) {
        continue;
      }
      lines.forEach((line, i) => {
        for (const token of untwinned(line)) {
          const exempt = NO_TWIN.find(
            (n) => n.file === file && n.token === token
          );
          if (exempt) {
            used.add(exempt);
          } else {
            offenders.push(`${file}:${i + 1} ${token}`);
          }
        }
      });
    }
    expect(offenders).toEqual([]);
    expect(NO_TWIN.filter((n) => !used.has(n)).map((n) => n.token)).toEqual([]);
  });

  it("never writes a raw :hover into a class's selector", () => {
    // base.css is left out: it defines the gated variant itself, and its
    // one other `:hover` styles a desktop scrollbar thumb.
    const offenders: string[] = [];
    for (const { file, lines } of sources()) {
      if (!file.endsWith(".tsx")) {
        continue;
      }
      lines.forEach((line, i) => {
        const trimmed = line.trim();
        if (
          trimmed.startsWith("//") ||
          trimmed.startsWith("*") ||
          trimmed.startsWith("/*")
        ) {
          return;
        }
        if (RAW_HOVER.test(line)) {
          offenders.push(`${file}:${i + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("never sizes anything in vh", () => {
    const offenders: string[] = [];
    for (const { file, lines } of sources()) {
      lines.forEach((line, i) => {
        if (VIEWPORT_HEIGHT.test(line)) {
          offenders.push(`${file}:${i + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it("stops a flick at the end of every vertical scroller", () => {
    const offenders: string[] = [];
    const used = new Set<(typeof NO_CONTAIN)[number]>();
    for (const { file, lines } of sources()) {
      if (!file.endsWith(".tsx")) {
        continue;
      }
      lines.forEach((line, i) => {
        if (isComment(line) || !VERTICAL_SCROLL.test(line)) {
          return;
        }
        if (line.includes("overscroll-")) {
          return;
        }
        const exempt = NO_CONTAIN.find((n) => n.file === file);
        if (exempt) {
          used.add(exempt);
        } else {
          offenders.push(`${file}:${i + 1}`);
        }
      });
    }
    expect(offenders).toEqual([]);
    expect(NO_CONTAIN.filter((n) => !used.has(n)).map((n) => n.file)).toEqual(
      []
    );
  });

  it("turns the tap flash off only where the same element draws a press", () => {
    // `-webkit-tap-highlight-color` inherits, so turning it off on a parent
    // silences the flash on every link inside it. Whatever variants scope
    // the `transparent`, the file must give the same scope an `active:`.
    expect(
      flashOffWithoutPress(
        '"*:data-[slot=x]:[-webkit-tap-highlight-color:transparent] [&>[data-slot=x]:is(a)]:active:bg-accent"'
      )
    ).toEqual(["*:data-[slot=x]:"]);
    expect(
      flashOffWithoutPress(
        '"[a]:[-webkit-tap-highlight-color:transparent] [a]:active:bg-accent"'
      )
    ).toEqual([]);

    const offenders: string[] = [];
    for (const { file, lines } of sources()) {
      if (!file.endsWith(".tsx")) {
        continue;
      }
      for (const scope of flashOffWithoutPress(lines.join("\n"))) {
        offenders.push(`${file} ${scope || "(no variant)"}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("lets quick taps across a picker grid pick, not zoom", () => {
    for (const { file, slot } of TAP_GRIDS) {
      const source = readFileSync(join(SRC_DIR, file), "utf-8");
      const at = source.indexOf(`data-slot="${slot}"`);
      expect(at, `${file} renders ${slot}`).toBeGreaterThan(-1);
      // The cell's opening tag, plus any class constant it names.
      const tag = source.slice(source.lastIndexOf("<", at), at);
      const constants = [...tag.matchAll(CONSTANT_NAME)].map(
        ([, name]) =>
          source.match(new RegExp(`const ${name} =[^;]*;`))?.[0] ?? ""
      );
      expect([tag, ...constants].join(" "), `${file} ${slot}`).toContain(
        "touch-manipulation"
      );
    }
  });
});

function isComment(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("/*")
  );
}

/**
 * Variant scopes that turn the tap flash off with no `active:` beside them.
 * An element that turns it off on itself may draw the press on a child
 * instead (`group-active/…:`, as Reel's arrows do).
 */
function flashOffWithoutPress(source: string): string[] {
  const out: string[] = [];
  for (const [, scope] of source.matchAll(TAP_FLASH_OFF)) {
    const pressed =
      source.includes(`${scope}active:`) ||
      (scope === "" && source.includes("group-active/"));
    if (!pressed) {
      out.push(scope);
    }
  }
  return out;
}
