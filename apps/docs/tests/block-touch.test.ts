/**
 * What a block does on a phone, read from its source: the block-side twin of
 * `packages/ui/src/touch-press.test.ts`. Blocks hand-write controls the
 * library's rules (AGENTS.md, "Touch press") never see, and a consumer
 * installs them as they are.
 *
 * - A phone never hovers, so every `hover:` tone on a tap control has an
 *   `active:` twin: Tailwind's preflight turns the browser's tap flash off,
 *   and a control with only a hover tone shows nothing under the finger.
 * - `hover:` stays the gated variant, never a raw `:hover` in an arbitrary
 *   selector, which sticks after a tap.
 * - A box that scrolls vertically contains its overscroll: in a shell pinned
 *   to the screen, a flick past a pane's end otherwise moves the page or,
 *   at the top, pulls it to refresh.
 * - Status text paints `--success-text` / `--warning-text`, not the fills.
 * - The touch-only "Delete filter" row shows exactly where the hover gate
 *   hides the pill's X, so no device gets both or neither.
 * - The sidebar kit's phone sheet pads the status bar and home indicator
 *   itself: `npm/sidebar` installs it against the published Drawer, which
 *   pads only the sheet's outer side up to 1.0.0-beta.23.
 * - A text field keeps the library's size: 16px on touch, so iOS never zooms
 *   the page when it takes focus. A bare `text-xs` on one replaces only the
 *   touch size (the mouse size sits behind `pointer-fine:`), so it brings
 *   the zoom back and changes nothing under a mouse.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const BLOCKS = join(import.meta.dirname, "..", "demos", "blocks");
const BASE_CSS = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "packages",
  "ui",
  "src",
  "base.css"
);

/**
 * A `hover:` utility with the variants chained before it. `group-hover` and
 * `peer-hover` are skipped: they style a part from its parent's hover, which
 * is not the element being pressed.
 */
/**
 * A `hover:` variant and its utility. Not the `(hover:hover)` feature of an
 * arbitrary media variant, which gates on the device, not on a hover.
 */
const HOVER_TOKEN = /(?<![\w(-])((?:[^\s"'`]+?:)?)hover:([^\s"'`]+)/g;
/** A `:hover` pseudo-class written into an arbitrary selector. */
const RAW_HOVER = /(?<!\(hover):hover(?=[\])_,>+~\s])/;
/** A class that makes a box scroll vertically. */
const VERTICAL_SCROLL = /(?<![\w-])overflow-(?:y-)?(?:auto|scroll)\b/;
/** The tap flash turned off, with the variants chained before it. */
const TAP_FLASH_OFF =
  /(?<![\w-])((?:[^\s"'`]+?:)?)\[-webkit-tap-highlight-color:transparent\]/g;
/** A status fill used as text: 3.22:1 and 2.15:1 on white. */
const STATUS_FILL_TEXT = /(?<![\w(-])text-(?:success|warning)(?![\w-])/;
/** base.css's `hover` variant, capturing its media condition. */
const HOVER_GATE = /@custom-variant hover \{\s*@media (.+?) \{/;
/** pill-shell's hover-less condition, capturing its value. */
const HOVERLESS_CONST = /const HOVERLESS = "(.+?)";/;
/** The sidebar's phone sheet, capturing its class list. */
const SHEET_CLASSES = /<DrawerContent\s+[^>]*?className="([^"]+)"/;
/**
 * A Keystone text field, capturing its class list when the `className` comes
 * before any prop whose value holds a `>`.
 */
const FIELD_CLASSES =
  /<(?:Input|InputGroupInput|Textarea|InputGroupTextarea|ComboboxChipsInput|ComboboxInput|CommandInput|PromptInputTextarea)\b[^>]*?className="([^"]*)"/g;
/** A font size with no variant before it. */
const BARE_TEXT_SIZE = /(?<![\w:-])text-(?:xs|sm|\[\d[^\]]*\])(?![\w-])/;

/** `hover:` tones that need no `active:` twin, each with the reason. */
const NO_TWIN: { file: string; token: string; reason: string }[] = [
  {
    file: "admin-01/pill-shell.tsx",
    token: "hover:bg-foreground/10",
    reason:
      "the X shows only to a hovering pointer or keyboard focus; on touch the pill's menu carries Delete filter",
  },
  {
    file: "admin-01/pill-shell.tsx",
    token: "hover:text-foreground",
    reason:
      "the X shows only to a hovering pointer or keyboard focus; on touch the pill's menu carries Delete filter",
  },
  {
    file: "leads-01/lead-fact.tsx",
    token: "hover:bg-muted/50",
    reason: "the fact row is not a control; the value's trigger in it presses",
  },
  {
    file: "leads-01/lead-sections.tsx",
    token: "hover:bg-muted",
    reason:
      "a row of the company's leads in a popover: popup rows get no active fill, which would flash as a finger scrolls the list",
  },
  {
    file: "leads-01/lead-sections.tsx",
    token: "disabled:hover:bg-transparent",
    reason: "cancels the hover on the current lead's row, which is disabled",
  },
  {
    file: "tickets-01/tickets-table.tsx",
    token: "hover:bg-transparent",
    reason: "cancels the disabled drag handle's hover; it is never pressed",
  },
];

function sources(): { file: string; lines: string[] }[] {
  return readdirSync(BLOCKS, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".tsx"))
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return {
        file: relative(BLOCKS, path),
        lines: readFileSync(path, "utf-8").split("\n"),
      };
    });
}

function isComment(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("*") ||
    trimmed.startsWith("/*")
  );
}

/** `hover:` tokens on a line that have no `active:` twin on the same line. */
function untwinned(line: string): string[] {
  const out: string[] = [];
  for (const [token, prefix, utility] of line.matchAll(HOVER_TOKEN)) {
    if (prefix.includes("group-") || prefix.includes("peer-")) {
      continue;
    }
    if (!line.includes(`${prefix}active:${utility}`)) {
      out.push(token);
    }
  }
  return out;
}

/** The class lists of text fields that set a bare font size. */
function smallFields(source: string): string[] {
  return [...source.matchAll(FIELD_CLASSES)]
    .map(([, classes]) => classes)
    .filter((classes) => BARE_TEXT_SIZE.test(classes));
}

/** Variant scopes that turn the tap flash off with no `active:` beside them. */
function flashOffWithoutPress(source: string): string[] {
  const out: string[] = [];
  for (const [, scope] of source.matchAll(TAP_FLASH_OFF)) {
    if (!source.includes(`${scope}active:`)) {
      out.push(scope);
    }
  }
  return out;
}

describe("blocks on a phone", () => {
  const files = sources();

  it("scans every block", () => {
    expect(files.length).toBeGreaterThan(120);
  });

  it("the patterns catch what they claim to", () => {
    expect(untwinned('"hover:bg-muted"')).toEqual(["hover:bg-muted"]);
    expect(untwinned('"hover:bg-muted active:bg-muted"')).toEqual([]);
    expect(untwinned('"data-open:hover:bg-x data-open:active:bg-x"')).toEqual(
      []
    );
    expect(untwinned('"group-hover/pill:opacity-0"')).toEqual([]);
    expect(
      untwinned('"md:[@media(hover:hover)_and_(pointer:fine)]:opacity-0"')
    ).toEqual([]);
    expect(
      untwinned('"[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"')
    ).toEqual(["[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted"]);
    expect(RAW_HOVER.test("[&>a:hover]:bg-accent")).toBe(true);
    expect(RAW_HOVER.test("[&_a]:hover:bg-accent")).toBe(false);
    expect(STATUS_FILL_TEXT.test('"text-success"')).toBe(true);
    expect(
      STATUS_FILL_TEXT.test('"text-(--success-text,var(--success))"')
    ).toBe(false);
    expect(STATUS_FILL_TEXT.test('"text-success-foreground"')).toBe(false);
    expect(
      smallFields('<InputGroupInput\n  className="font-mono text-xs"')
    ).toEqual(["font-mono text-xs"]);
    expect(smallFields('<Input className="pointer-fine:text-xs" />')).toEqual(
      []
    );
    expect(smallFields('<Input className="text-muted-foreground" />')).toEqual(
      []
    );
  });

  it("leaves every text field at 16px on touch", () => {
    const offenders = files.flatMap(({ file, lines }) =>
      smallFields(lines.join("\n")).map((classes) => `${file}: ${classes}`)
    );
    expect(offenders).toEqual([]);
  });

  it("gives every hover tone on a tap control an active: twin", () => {
    const offenders: string[] = [];
    const used = new Set<(typeof NO_TWIN)[number]>();
    for (const { file, lines } of files) {
      lines.forEach((line, i) => {
        if (isComment(line)) {
          return;
        }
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
    const offenders = files.flatMap(({ file, lines }) =>
      lines.flatMap((line, i) =>
        !isComment(line) && RAW_HOVER.test(line) ? [`${file}:${i + 1}`] : []
      )
    );
    expect(offenders).toEqual([]);
  });

  it("turns the tap flash off only where the same element draws a press", () => {
    const offenders = files.flatMap(({ file, lines }) =>
      flashOffWithoutPress(lines.join("\n")).map(
        (scope) => `${file} ${scope || "(no variant)"}`
      )
    );
    expect(offenders).toEqual([]);
  });

  it("stops a flick at the end of every vertical scroller", () => {
    const offenders = files.flatMap(({ file, lines }) =>
      lines.flatMap((line, i) =>
        !isComment(line) &&
        VERTICAL_SCROLL.test(line) &&
        !line.includes("overscroll-")
          ? [`${file}:${i + 1}`]
          : []
      )
    );
    expect(offenders).toEqual([]);
  });

  it("paints status text with the text tokens, not the fills", () => {
    const offenders = files.flatMap(({ file, lines }) =>
      lines.flatMap((line, i) =>
        STATUS_FILL_TEXT.test(line) ? [`${file}:${i + 1}`] : []
      )
    );
    expect(offenders).toEqual([]);
  });

  it("offers Delete filter exactly where the hover gate hides the X", () => {
    const gate = readFileSync(BASE_CSS, "utf-8").match(HOVER_GATE)?.[1];
    expect(gate).toBeTruthy();
    const pillShell = readFileSync(
      join(BLOCKS, "admin-01", "pill-shell.tsx"),
      "utf-8"
    );
    const hoverless = pillShell.match(HOVERLESS_CONST)?.[1];
    expect(hoverless).toBe(`not ${gate}`);
  });

  it("pads the sidebar kit's phone sheet clear of the status bar and home indicator", () => {
    const sidebar = readFileSync(
      join(BLOCKS, "admin-01", "sidebar.tsx"),
      "utf-8"
    );
    const sheet = sidebar.match(SHEET_CLASSES)?.[1];
    expect(sheet).toBeTruthy();
    for (const side of ["left", "right"]) {
      expect(sheet).toContain(
        `data-[swipe-direction=${side}]:pt-[env(safe-area-inset-top)]`
      );
      expect(sheet).toContain(
        `data-[swipe-direction=${side}]:pb-[env(safe-area-inset-bottom)]`
      );
    }
  });
});
