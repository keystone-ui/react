/**
 * Every k2 code anyone has shared must keep installing exactly what it does
 * now. k2 codes went live in #207 with font variables; #208 changed their
 * bodies once, on purpose, to depend on font items instead. The fixture holds
 * the bodies #208 ships, captured from its head, for a spread of k2 codes:
 * a heading font with default density, compact density with the body font
 * for headings, both settings, and a base colour from #206. The route must
 * reproduce them byte for byte, for every `?only`. Never regenerate it: a
 * diff here is a k2 code changing meaning.
 */

import { describe, expect, it } from "vitest";
import { baseColorIds } from "@/app/(home)/theme-builder/theme-data";
import { decodeThemeCode } from "@/app/(home)/theme-builder/utils/theme-code";
import { GET } from "@/app/r/theme/[code]/route";
import fixture from "./fixtures/theme-route-k2.json";

type Body = keyof (typeof fixture)[keyof typeof fixture];

/** Each `?only` a k2 code can be served with, and the body it gets. */
const QUERIES: [string, Body][] = [
  ["", "all"],
  ["?only=", "all"],
  // An unknown part falls back to everything.
  ["?only=colors", "all"],
  ["?only=theme,font,density", "all"],
  ["?only=density,font,theme", "all"],
  ["?only=theme", "theme"],
  ["?only=font", "font"],
  ["?only=density", "density"],
  ["?only=theme,font", "theme,font"],
  ["?only=font,theme", "theme,font"],
  ["?only=theme,density", "theme,density"],
  ["?only=density,theme", "theme,density"],
  ["?only=font,density", "font,density"],
  ["?only=density,font", "font,density"],
  // An unknown part beside a known one is dropped.
  ["?only=theme,colors", "theme"],
];

/** The base colours #206 added after k1 codes existed. */
const NEW_BASES: readonly string[] = baseColorIds.slice(
  baseColorIds.indexOf("mauve")
);

function call(path: string): Promise<Response> {
  const url = new URL(`http://localhost/r/theme/${path}`);
  const code = url.pathname.split("/").pop() ?? "";
  return GET(new Request(url), { params: Promise.resolve({ code }) });
}

describe("k2 codes on /r/theme", () => {
  const cases = Object.entries(fixture).flatMap(([code, bodies]) =>
    QUERIES.map(([query, body]) => [code, query, bodies[body]] as const)
  );

  it.each(cases)("%s%s is byte-identical", async (code, query, expected) => {
    const res = await call(`${code}.json${query}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json");
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable"
    );
    expect(await res.text()).toBe(expected);
  });

  it("pins a code for each k2 setting and a new base colour", () => {
    const settings = Object.keys(fixture).map((code) => decodeThemeCode(code));
    expect(settings.every((s) => s !== null)).toBe(true);
    const pinned = settings.filter((s) => s !== null);
    expect(
      pinned.some((s) => s.heading !== s.font && s.density === "default")
    ).toBe(true);
    expect(
      pinned.some((s) => s.heading === s.font && s.density === "compact")
    ).toBe(true);
    expect(
      pinned.some((s) => s.heading !== s.font && s.density === "compact")
    ).toBe(true);
    expect(pinned.some((s) => NEW_BASES.includes(s.base))).toBe(true);
    expect(NEW_BASES).toEqual(["mauve", "olive", "mist", "taupe"]);
  });
});
