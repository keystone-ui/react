import { defineConfig, devices } from "@playwright/test";

// Said once so `baseURL`, both server commands and the readiness `url`
// cannot drift apart.
const PORT = 3410;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Browser tests for the block previews.
 *
 * Separate from the `vitest` suite in `tests/`, which is node-only and asserts
 * on files, and from the jsdom component tests, which have no layout and no
 * hit-testing. What lands here is what only a real browser can decide: a grid
 * or flex child pushing its track open and handing the document a horizontal
 * scrollbar (`overflow.spec.ts`), and whether a click actually reaches the
 * element under the pointer (`menu-dismissal.spec.ts`).
 *
 * Runs against a production build. `next dev` serves the same markup but with
 * different timing, and a flaky layout test is worse than none.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: BASE_URL,
    // Charts animate SVG attributes from JS, which moves geometry while a
    // measurement is being taken. The blocks honour this setting through
    // `useReducedMotion`, so the tests exercise a real code path rather than a
    // test-only flag. It also puts base.css's reduced-motion rule under test:
    // `leads-01-keyboard.spec.ts` fails if a keyboard step starts any CSS
    // transition, as every element did when the rule gave them a 0.01ms
    // duration instead of 0s.
    reducedMotion: "reduce",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // CI builds once (with EXPOSE_TESTING_API=1, see below) and runs the
    // built-output tests before Playwright; PLAYWRIGHT_SKIP_BUILD=1 reuses
    // that build instead of compiling again.
    //
    // EXPOSE_TESTING_API=1 is a build-time switch: it keeps Next's testing
    // API in the production build so `instant()` (@next/playwright) can hold
    // back un-prefetched content in e2e/instant-navigation.spec.ts. Deploy
    // builds never set it.
    command: process.env.PLAYWRIGHT_SKIP_BUILD
      ? `pnpm start --port ${PORT}`
      : `EXPOSE_TESTING_API=1 pnpm build && pnpm start --port ${PORT}`,
    url: BASE_URL,
    // Reusing a dev server here would hand the tests differently-timed markup
    // and they would pass while testing something else.
    reuseExistingServer: false,
    stdout: "ignore",
    timeout: 300_000,
  },
});
