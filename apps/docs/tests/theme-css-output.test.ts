/**
 * The builder's copy-paste CSS carries a heading font and compact density
 * under the same conditions as /r/theme: only when they differ from the
 * default. The density ladder goes in `:root`; the fonts come from the font
 * items (or next/font, or a stylesheet link) the header names.
 */

import { describe, expect, it } from "vitest";
import { compactDensityVars } from "@/app/(home)/theme-builder/constants";
import { generateCssOutput } from "@/app/(home)/theme-builder/utils/generate-css-output";
import type { ThemeSettings } from "@/app/(home)/theme-builder/utils/theme-code";

const DEFAULT: ThemeSettings = {
  base: "zinc",
  chart: "default",
  density: "default",
  style: "default",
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
    expect(header).not.toContain("headings");
    expect(header).not.toContain("--font-heading");
    expect(header).not.toContain("Density");
  });

  // A `:root` font variable would override the one a font item or next/font
  // sets on <html>, so the file leaves both to whatever loads the fonts.
  it("declares no font variable", () => {
    for (const heading of ["geist", "source-serif"] as const) {
      const { dark, root } = blocks(generateCssOutput({ ...DEFAULT, heading }));
      expect(root).not.toContain("--font-sans");
      expect(root).not.toContain("--font-heading");
      expect(dark).not.toContain("--font-");
    }
  });

  it("names the font items to install, with the heading item only for a heading font", () => {
    const { header } = blocks(generateCssOutput(DEFAULT));
    expect(header).toContain(
      "npx shadcn@latest add https://keystoneui.io/r/font-geist.json\n"
    );
    expect(header).not.toContain("font-heading-");

    const heading = blocks(
      generateCssOutput({ ...DEFAULT, heading: "source-serif" })
    ).header;
    expect(heading).toContain(
      "npx shadcn@latest add https://keystoneui.io/r/font-geist.json https://keystoneui.io/r/font-heading-source-serif.json\n"
    );
  });

  it("says how to load the fonts by hand on the variables the items set", () => {
    const { header } = blocks(
      generateCssOutput({ ...DEFAULT, heading: "source-serif" })
    );
    expect(header).toContain(
      'import { Geist, Source_Serif_4 } from "next/font/google";'
    );
    expect(header).toContain(
      'const font = Geist({ subsets: ["latin"], variable: "--font-sans" });'
    );
    expect(header).toContain(
      'const heading = Source_Serif_4({ subsets: ["latin"], variable: "--font-heading" });'
    );
    expect(header).toContain(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the comment shows a JSX template literal
      "<html className={`${font.variable} ${heading.variable}`}>"
    );
    expect(header).toContain(
      '<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4'
    );
    expect(header).toContain('--font-heading: "Source Serif 4", serif;');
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
