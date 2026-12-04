/**
 * Font items install the theme builder's fonts the way shadcn's own font
 * items do: next/font/google in a Next.js app, a Fontsource package anywhere
 * else. Each builder font has two, one per role, and /r/theme depends on them
 * by name, so a font id added to the builder without its items would install
 * a theme whose font dependency 404s.
 */

import { registryItemSchema } from "shadcn/schema";
import { describe, expect, it } from "vitest";
import { fontIds, fontMap } from "@/app/(home)/theme-builder/constants";
import {
  FONT_ROLE_VARIABLE,
  type FontRole,
  fontItemName,
  fontsourceFamily,
} from "@/app/(home)/theme-builder/utils/font-items";
import { builtItemPath, readJson, readRegistry } from "./registry-paths";

interface FontItem {
  font: {
    dependency?: string;
    family: string;
    import: string;
    provider: string;
    selector?: string;
    subsets?: string[];
    variable: string;
    weight?: string[];
  };
  name: string;
  type: string;
}

const ROLES: FontRole[] = ["body", "heading"];
const FONTSOURCE_PACKAGE = /^@fontsource-variable\/[a-z0-9-]+$/;
const fontItems = readRegistry().items.filter(
  (i) => i.type === "registry:font"
) as unknown as FontItem[];

const cases = fontIds.flatMap((id) =>
  ROLES.map((role) => [fontItemName(id, role), id, role] as const)
);

describe("font items", () => {
  it("ships both roles for every builder font, and nothing else", () => {
    expect(fontItems.map((i) => i.name).sort()).toEqual(
      cases.map(([name]) => name).sort()
    );
  });

  it.each(cases)("%s parses against the shadcn schema", (name) => {
    const built = readJson<unknown>(builtItemPath(name));
    const parsed = registryItemSchema.safeParse(built);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    // `shadcn build` keeps the font field, which the install reads.
    expect((built as FontItem).font).toBeDefined();
  });

  it.each(cases)(
    "%s installs the builder's font in its role",
    (name, id, role) => {
      const config = fontMap[id];
      const { font, type } = readJson<FontItem>(builtItemPath(name));
      expect(type).toBe("registry:font");
      expect(font).toEqual({
        family: fontsourceFamily(config),
        provider: "google",
        import: config.nextFontImport,
        variable: FONT_ROLE_VARIABLE[role],
        subsets: ["latin"],
        // Always explicit: without it shadcn derives the package from the item
        // name, which gives @fontsource-variable/heading-inter for a heading
        // item and @fontsource-variable/source-serif for Source Serif 4.
        dependency: config.fontsource,
      });
      expect(font.dependency).toMatch(FONTSOURCE_PACKAGE);
    }
  );

  // No selector: the variable is all Keystone needs, since titles and
  // ks-typeset headings read var(--font-heading, inherit) themselves. A
  // selector would also apply the font to every matching element in the app.
  it.each(cases)("%s sets only its variable", (name) => {
    const { font } = readJson<FontItem>(builtItemPath(name));
    expect(font.selector).toBeUndefined();
  });
});
