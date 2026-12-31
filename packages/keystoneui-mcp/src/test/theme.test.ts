import { describe, expect, it } from "vitest";

import {
  parseThemeCode,
  parseThemeParts,
  themeBuilderUrl,
  themeInstallCommand,
} from "../theme.js";

const CODE = "k1_slate_0.55_0.2_262.5_large_dm-sans";
const K2 = "k2_slate_0.55_0.2_262.5_large_dm-sans_source-serif_compact";
const K3 =
  "k3_slate_0.55_0.2_262.5_large_dm-sans_source-serif_compact_soft_teal";
const SITE = "https://keystoneui.io";

describe("theme codes", () => {
  it("reads the fields of a code", () => {
    expect(parseThemeCode(CODE)).toEqual({
      base: "slate",
      chart: "default",
      density: "default",
      font: "dm-sans",
      heading: "dm-sans",
      primary: "oklch(0.55 0.2 262.5)",
      radius: "large",
      style: "default",
    });
  });

  it("reads a k2 code's heading font and density", () => {
    expect(parseThemeCode(K2)).toEqual({
      base: "slate",
      chart: "default",
      density: "compact",
      font: "dm-sans",
      heading: "source-serif",
      primary: "oklch(0.55 0.2 262.5)",
      radius: "large",
      style: "default",
    });
  });

  it("reads a k3 code's density, style and chart colours", () => {
    expect(parseThemeCode(K3)).toEqual({
      base: "slate",
      chart: "teal",
      density: "compact",
      font: "dm-sans",
      heading: "source-serif",
      primary: "oklch(0.55 0.2 262.5)",
      radius: "large",
      style: "soft",
    });
  });

  it("reads a k3 code's cozy density", () => {
    expect(
      parseThemeCode(
        "k3_slate_0.55_0.2_262.5_large_inter_inter_cozy_default_default"
      )?.density
    ).toBe("cozy");
  });

  it.each([K3, K3.replace("k3_", "k4_")])(
    "links every setting in %s",
    (code) => {
      const url = new URL(themeBuilderUrl(code, SITE) ?? "");
      expect(url.searchParams.get("style")).toBe("soft");
      expect(url.searchParams.get("chart")).toBe("teal");
      expect(url.searchParams.get("heading")).toBe("source-serif");
      expect(url.searchParams.get("density")).toBe("compact");
    }
  );

  it.each([
    "k4_slate_0.55_0.2_262.5_large_inter_inter_cozy_default_default",
    // A k2 prefix on k1's fields, and k1's prefix on k2's fields.
    "k2_slate_0.55_0.2_262.5_large_inter",
    "k1_slate_0.55_0.2_262.5_large_inter_inter_compact",
    "k2_slate_0.55_0.2_262.5_large_inter_inter",
    "k2_slate_0.55_0.2_262.5_large_inter_inter_compact_extra",
    "k2_slate_0.55_0.2_262.5_large_inter__compact",
    "k2_slate_0.55_0.2_262.5_large_inter_inter_Compact",
    "k3_slate_0.55_0.2_262.5_large_inter_inter_compact",
    // Cozy is a k3 density: k2 can't spell it.
    "k2_slate_0.55_0.2_262.5_large_inter_inter_cozy",
    // The 9-field k3 draft, which never shipped.
    "k3_slate_0.55_0.2_262.5_large_inter_inter_soft_teal",
    "k1_slate_0.55_0.2_large_inter",
    "k1_slate_abc_0.2_262.5_large_inter",
    "",
  ])("rejects %j", (code) => {
    expect(parseThemeCode(code)).toBeNull();
    expect(themeBuilderUrl(code, SITE)).toBeNull();
  });

  it("builds the shadcn install command, optionally partial", () => {
    expect(themeInstallCommand(CODE, SITE)).toBe(
      `npx shadcn@latest add ${SITE}/r/theme/${CODE}.json`
    );
    // A URL with a query is one quoted word.
    expect(themeInstallCommand(CODE, SITE, ["font"])).toBe(
      `npx shadcn@latest add '${SITE}/r/theme/${CODE}.json?only=font'`
    );
  });

  it("links back to the builder with its URL state keys", () => {
    const url = new URL(themeBuilderUrl(CODE, SITE) ?? "");
    expect(url.pathname).toBe("/theme-builder");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      base: "slate",
      font: "dm-sans",
      primaryC: "0.2",
      primaryH: "262.5",
      primaryL: "0.55",
      radius: "large",
    });
  });

  it("builds a k1 code's builder URL exactly as it always has", () => {
    expect(themeBuilderUrl(CODE, SITE)).toBe(
      `${SITE}/theme-builder?base=slate&primaryL=0.55&primaryC=0.2&primaryH=262.5&radius=large&font=dm-sans`
    );
  });

  it("adds a k2 code's heading font and density to the builder URL", () => {
    expect(themeBuilderUrl(K2, SITE)).toBe(
      `${SITE}/theme-builder?base=slate&primaryL=0.55&primaryC=0.2&primaryH=262.5&radius=large&font=dm-sans&heading=source-serif&density=compact`
    );
  });

  // Every k2 link names both settings, even one left at its default.
  it.each([
    [
      "k2_slate_0.55_0.2_262.5_large_dm-sans_dm-sans_compact",
      { density: "compact", heading: "dm-sans" },
    ],
    [
      "k2_slate_0.55_0.2_262.5_large_dm-sans_inter_default",
      { density: "default", heading: "inter" },
    ],
  ])("links %s with its heading font and density", (code, extra) => {
    const url = new URL(themeBuilderUrl(code, SITE) ?? "");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      base: "slate",
      font: "dm-sans",
      primaryC: "0.2",
      primaryH: "262.5",
      primaryL: "0.55",
      radius: "large",
      ...extra,
    });
  });

  it("installs only the density", () => {
    expect(themeInstallCommand(K2, SITE, parseThemeParts("density"))).toBe(
      `npx shadcn@latest add '${SITE}/r/theme/${K2}.json?only=density'`
    );
  });

  it("keeps only the parts it knows", () => {
    expect(parseThemeParts("theme, font,colors")).toEqual(["theme", "font"]);
    expect(parseThemeParts("density,font")).toEqual(["density", "font"]);
    expect(parseThemeParts(undefined)).toEqual([]);
  });
});
