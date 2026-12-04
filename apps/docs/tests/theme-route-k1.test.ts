/**
 * Every k1 code anyone has shared must keep installing exactly what it did.
 * The fixture holds the route's response bodies for a spread of k1 codes,
 * captured from main before k2 codes existed; the route must reproduce them
 * byte for byte, for every `?only` that existed then. Never regenerate it:
 * a diff here is a k1 code changing meaning.
 */

import { describe, expect, it } from "vitest";
import { GET } from "@/app/r/theme/[code]/route";
import fixture from "./fixtures/theme-route-k1.json";

type Body = keyof (typeof fixture)[keyof typeof fixture];

/** Each `?only` a k1 code could be served with, and the body it gets. */
const QUERIES: [string, Body][] = [
  ["", "all"],
  ["?only=", "all"],
  ["?only=theme,font", "all"],
  ["?only=font,theme", "all"],
  // An unknown part falls back to everything.
  ["?only=colors", "all"],
  ["?only=theme", "theme"],
  ["?only=font", "font"],
  // `density` was an unknown part before k2 and was dropped; a k1 code still
  // has no density, so these keep serving just the other part.
  ["?only=theme,density", "theme"],
  ["?only=font,density", "font"],
];

function call(path: string): Promise<Response> {
  const url = new URL(`http://localhost/r/theme/${path}`);
  const code = url.pathname.split("/").pop() ?? "";
  return GET(new Request(url), { params: Promise.resolve({ code }) });
}

describe("k1 codes on /r/theme", () => {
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

  it("still answers 404 with the same body for a malformed k1 code", async () => {
    const code = "k1_purple_0.21_0.006_285.885_default_geist";
    const res = await call(`${code}.json`);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(
      `{"error":"Invalid theme code","code":"${code}"}`
    );
  });
});
