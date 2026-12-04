/**
 * scripts/smoke-shadcn-install.mjs installs a theme code into a fresh shadcn
 * project, but the CI job that runs it has no workspace install and the
 * route is a Next handler, so the script serves the route's body from
 * scripts/fixtures/theme/. This keeps that copy equal to what the route
 * serves today. After a deliberate change to the route, rerun with `-u`.
 */

import { describe, expect, it } from "vitest";
import { GET } from "@/app/r/theme/[code]/route";

/** Body Inter and Source Serif 4 headings: neither is in a fresh project. */
const SMOKE_CODE =
  "k2_zinc_0.21_0.006_285.885_default_inter_source-serif_default";

describe("smoke theme fixture", () => {
  it(`is the route's body for ${SMOKE_CODE}`, async () => {
    const url = new URL(`http://localhost/r/theme/${SMOKE_CODE}.json`);
    const res = await GET(new Request(url), {
      params: Promise.resolve({ code: `${SMOKE_CODE}.json` }),
    });
    expect(res.status).toBe(200);
    await expect(await res.text()).toMatchFileSnapshot(
      `../../../scripts/fixtures/theme/${SMOKE_CODE}.json`
    );
  });
});
