// @vitest-environment node

/**
 * Titles and `ks-typeset` headings take their family from `--font-heading`,
 * the token shadcn presets set, so a preset's or an app's heading font
 * reaches Keystone titles too.
 *
 * The contract: titles and typeset headings read
 * `var(--font-heading, inherit)`; with the token unset they keep whatever
 * font they inherit, exactly as before the token existed. Each title part
 * carries `font-(family-name:--font-heading,inherit)`, and Keystone declares
 * no default, so an app's `:root { --font-heading: … }` wins with nothing to
 * beat.
 *
 * Near misses this pins against:
 *  - `font-(--font-heading,…)` without the `family-name:` hint is read as a
 *    font *weight* by Tailwind, so the token would never reach the family;
 *  - a `var(--font-sans)` fallback moves every title of an app that sets its
 *    font with `font-family` alone (next/font's `className` does, and never
 *    sets `--font-sans`) onto Tailwind's default sans stack;
 *  - `font-(family-name:--font-heading)` with no fallback behaves the same in
 *    a browser (an unset variable makes an inherited property inherit), but
 *    one explicit spelling keeps the contract readable in the source.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { cn } from "./utils";

const SRC_DIR = import.meta.dirname;
const HEADING_FONT = "font-(family-name:--font-heading,inherit)";
const WHITESPACE = /\s+/;

/**
 * The title parts shadcn marks `cn-font-heading`, mapped to Keystone: Dialog
 * is Modal, and Sheet and Drawer are both Drawer. Popover, Alert, Item, Field,
 * Toast, Trace, Attachment and CodeBlock titles are labels inside a row or a
 * control, not the heading of a surface, and shadcn leaves them alone too.
 */
const TITLE_PARTS: [file: string, slot: string][] = [
  ["alert-dialog.tsx", "alert-dialog-title"],
  ["card.tsx", "card-title"],
  ["drawer.tsx", "drawer-title"],
  ["empty.tsx", "empty-title"],
  ["modal.tsx", "modal-title"],
  ["questionnaire.tsx", "questionnaire-title"],
];

/** Every class token in a part that mentions the heading token. */
function headingTokens(classes: string[]): string[] {
  return classes.filter((token) => token.includes("--font-heading"));
}

/**
 * The class tokens written in the `className` of the JSX element that
 * carries `data-slot="<slot>"`, from every string literal in the expression.
 */
function classesOfSlot(file: string, slot: string): string[] | null {
  const source = readFileSync(join(SRC_DIR, file), "utf-8");
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  let found: string[] | null = null;

  const literals = (node: ts.Node, into: string[]) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      into.push(...node.text.split(WHITESPACE).filter(Boolean));
    }
    ts.forEachChild(node, (child) => literals(child, into));
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
      const slotAttribute = attributes.find(
        (a) => a.name.getText(sf) === "data-slot"
      );
      if (
        slotAttribute?.initializer &&
        ts.isStringLiteral(slotAttribute.initializer) &&
        slotAttribute.initializer.text === slot
      ) {
        const classAttribute = attributes.find(
          (a) => a.name.getText(sf) === "className"
        );
        const classes: string[] = [];
        if (classAttribute?.initializer) {
          literals(classAttribute.initializer, classes);
        }
        found = classes;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;
const css = readFileSync(join(SRC_DIR, "base.css"), "utf-8").replace(
  CSS_COMMENT,
  ""
);
const TYPESET_HEADINGS =
  /@utility ks-typeset\s*\{[\s\S]*?&\s*:where\(h1, h2, h3, h4\)\s*\{([^}]*)\}/;
const FONT_HEADING_DECLARATION = /--font-heading\s*:/;
const FONT_FAMILY = /font-family\s*:\s*([^;]+);/;

describe("heading font", () => {
  it.each(TITLE_PARTS)(
    "%s gives %s the heading family with its fallback",
    (file, slot) => {
      const classes = classesOfSlot(file, slot);
      expect(classes, `no element with data-slot="${slot}"`).not.toBeNull();
      expect(headingTokens(classes ?? [])).toEqual([HEADING_FONT]);
    }
  );

  it("only accepts the hinted class with the inherit fallback", () => {
    // Guards the check itself: each near miss must fail the equality above.
    for (const nearMiss of [
      "font-(--font-heading,inherit)",
      "font-(family-name:--font-heading,var(--font-sans))",
      "font-(family-name:--font-heading)",
      "font-[family-name:var(--font-heading)]",
    ]) {
      expect(headingTokens([nearMiss])).not.toEqual([HEADING_FONT]);
    }
    expect(headingTokens(["font-medium", "font-heading"])).toEqual([]);
  });

  it("keeps the title's weight and lets a consumer's family win", () => {
    // tailwind-merge must read the class as a family, not a weight.
    expect(cn("font-medium", HEADING_FONT)).toBe(`font-medium ${HEADING_FONT}`);
    expect(cn(`font-medium ${HEADING_FONT}`, "font-bold")).toBe(
      `${HEADING_FONT} font-bold`
    );
    expect(cn(`font-medium ${HEADING_FONT}`, "font-serif")).toBe(
      "font-medium font-serif"
    );
  });

  it("gives ks-typeset headings the token, inheriting when it is unset", () => {
    const rule = TYPESET_HEADINGS.exec(css)?.[1];
    expect(rule, "ks-typeset h1-h4 rule").toBeDefined();
    expect(FONT_FAMILY.exec(rule ?? "")?.[1].trim()).toBe(
      "var(--font-heading, inherit)"
    );
  });

  it("declares no --font-heading, so an app's own value always wins", () => {
    // A default here would compete with the app's `:root`, and the shadcn
    // pattern `--font-heading: var(--font-heading)` in @theme is a cycle.
    expect(css).not.toMatch(FONT_HEADING_DECLARATION);
  });
});
