/**
 * scripts/smoke-shadcn-install.mjs installs theme codes into a fresh shadcn
 * project, but the CI job that runs it has no workspace install and the
 * route is a Next handler, so the script serves the route's bodies from
 * scripts/fixtures/theme/. This keeps those copies equal to what the route
 * serves today. After a deliberate change to the route, rerun with `-u`.
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/r/theme/[code]/route";

/** The codes in the script's THEMES: none of their fonts is in a fresh project. */
const SMOKE_CODES = [
  // Body Inter, Source Serif 4 headings.
  "k2_zinc_0.21_0.006_285.885_default_inter_source-serif_default",
  // Body Figtree, headings on the body font.
  "k1_mauve_0.55_0.2_262.5_small_figtree",
];

const FIXTURE_DIR = join(
  import.meta.dirname,
  "../../../scripts/fixtures/theme"
);

describe("smoke theme fixtures", () => {
  it.each(SMOKE_CODES)("is the route's body for %s", async (code) => {
    const url = new URL(`http://localhost/r/theme/${code}.json`);
    const res = await GET(new Request(url), {
      params: Promise.resolve({ code: `${code}.json` }),
    });
    expect(res.status).toBe(200);
    await expect(await res.text()).toMatchFileSnapshot(
      join(FIXTURE_DIR, `${code}.json`)
    );
  });

  it("holds no fixture the script doesn't install", () => {
    expect(readdirSync(FIXTURE_DIR).sort()).toEqual(
      SMOKE_CODES.map((code) => `${code}.json`).sort()
    );
  });
});
