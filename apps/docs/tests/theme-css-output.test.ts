/**
 * The builder's copy-paste CSS carries a heading font and compact density
 * under the same conditions as /r/theme: only when they differ from the
 * default, and only in `:root`.
 */

import { describe, expect, it } from "vitest";
import { compactDensityVars } from "@/app/(home)/theme-builder/constants";
import { generateCssOutput } from "@/app/(home)/theme-builder/utils/generate-css-output";
import type { ThemeSettings } from "@/app/(home)/theme-builder/utils/theme-code";

const DEFAULT: ThemeSettings = {
  base: "zinc",
  density: "default",
  font: "geist",
  heading: "geist",
  primaryC: 0.006,
  primaryH: 285.885,
  primaryL: 0.21,
  radius: "default",
};

const ROOT_BLOCK = /\n:root \{\n([\s\S]*?)\n\}/;
const DARK_BLOCK = /\n\.dark \{\n([\s\S]*?)\n\}/;
const HEADER = /^\/\*[\s\S]*?\*\//;

function blocks(css: string) {
  return {
    dark: DARK_BLOCK.exec(css)?.[1] ?? "",
    header: HEADER.exec(css)?.[0] ?? "",
    root: ROOT_BLOCK.exec(css)?.[1] ?? "",
  };
}

describe("copy-paste CSS", () => {
  it("adds neither setting for the default heading font and density", () => {
    const { header, root } = blocks(generateCssOutput(DEFAULT));
    expect(root).not.toContain("--font-heading");
    expect(root).not.toContain("--ks-control-");
    expect(header).not.toContain("Heading font");
    expect(header).not.toContain("Density");
  });

  it("sets --font-heading in :root and says how to load it", () => {
    const css = generateCssOutput({ ...DEFAULT, heading: "source-serif" });
    const { dark, header, root } = blocks(css);
    expect(root).toContain('  --font-heading: "Source Serif 4", serif;');
    expect(dark).not.toContain("--font-heading");
    // Both ways the header already explains for the body font.
    expect(header).toContain("Heading font: Source Serif 4");
    expect(header).toContain(
      'const heading = Source_Serif_4({ subsets: ["latin"], variable: "--font-source-serif" });'
    );
    expect(header).toContain(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the comment shows a JSX template literal
      "<html className={`${font.variable} ${heading.variable}`}>"
    );
    expect(header).toContain(
      '<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4'
    );
  });

  it("sets the density/compact ladder in :root for compact density", () => {
    const { dark, header, root } = blocks(
      generateCssOutput({ ...DEFAULT, density: "compact" })
    );
    for (const [name, value] of Object.entries(compactDensityVars)) {
      expect(root).toContain(`  ${name}: ${value};`);
    }
    expect(dark).not.toContain("--ks-control-");
    expect(header).toContain("density/compact");
  });
});
