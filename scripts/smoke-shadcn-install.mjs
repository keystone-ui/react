#!/usr/bin/env node

/**
 * Install Keystone registry items into a project that `shadcn init` just
 * created, with real dependency installs, then typecheck it.
 *
 * Usage:
 *   node scripts/smoke-shadcn-install.mjs               the default item set
 *   node scripts/smoke-shadcn-install.mjs button table  only these items
 *   pnpm smoke:shadcn
 *
 * scripts/smoke-install.mjs already installs every item with the real CLI,
 * but into fixtures it writes itself: a clsx + tailwind-merge `lib/utils.ts`,
 * clsx and tailwind-merge always linked, package managers stubbed. A fresh
 * shadcn project looks different, and has since September 2026: `init`
 * installs the `cn` npm package instead of clsx and tailwind-merge and writes
 * `lib/utils.ts` as `export { cn } from "cn"`. Every Keystone item imports
 * `cn` from `@/lib/utils`, so this script checks the project a consumer
 * actually gets:
 *
 *   1. `shadcn init` a Vite app on the Base UI base (template from GitHub,
 *      style from ui.shadcn.com, dependencies from npm).
 *   2. Typecheck it before adding anything, so a failure later is Keystone's.
 *   3. `shadcn add` the items from this checkout's apps/docs/public/r, served
 *      locally with production URLs rewritten, so registry dependencies
 *      resolve here and never against keystoneui.io. Dependencies install for
 *      real: only what each item declares.
 *   4. Typecheck again with the template's own tsconfig.app.json (strict,
 *      noUnusedLocals, verbatimModuleSyntax, erasableSyntaxOnly), which is
 *      what the template's `build` script runs.
 *   5. `shadcn add` a theme code with a heading font, served from
 *      scripts/fixtures/theme/ (the route's body, kept equal to it by
 *      apps/docs/tests/smoke-theme-fixture.test.ts), so its font items
 *      resolve against this checkout. Check both Fontsource packages landed
 *      and the CSS imports them, then typecheck and build the app.
 *
 * Needs network (GitHub, ui.shadcn.com, npm). The shadcn version is pinned so
 * an upstream release cannot turn an unrelated PR red; bump SHADCN_VERSION
 * deliberately, or set SMOKE_SHADCN_VERSION=latest to try the newest.
 *
 * The temp project is removed on success and kept on failure for inspection
 * (or always, with SMOKE_KEEP=1).
 */

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { rewriteRegistryBody } from "./lib/smoke-install.mjs";

const SHADCN_VERSION = process.env.SMOKE_SHADCN_VERSION || "4.23.1";

/**
 * One of each shape that has its own way to break: a plain primitive
 * (button, which also replaces the button `init` wrote), a compound part with
 * its own inline mergeClassName (accordion), an item with registry
 * dependencies of its own (selection-bar), table, and a directory block that
 * pulls in about thirty items plus recharts (admin-01). shadcn writes a
 * registry:page only into a Next app, so admin-01's app/admin/page.tsx is
 * skipped here; its components, which the page only renders, are checked.
 * chat-01 and agent-01 pull in every chat and agent component, including
 * MessageScroller and Questionnaire, whose runtime dependency on
 * @shadcn/react must resolve in a project that never installed it.
 */
const DEFAULT_ITEMS = [
  "button",
  "accordion",
  "selection-bar",
  "table",
  "admin-01",
  "chat-01",
  "agent-01",
];

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const REGISTRY_DIR = join(ROOT, "apps/docs/public/r");
const THEME_FIXTURE_DIR = join(ROOT, "scripts/fixtures/theme");

/**
 * A k2 code whose body font (Inter) and heading font (Source Serif 4) are
 * both new to a fresh project, which `init` sets up with Geist. Its item
 * depends on font-inter and font-heading-source-serif.
 */
const THEME_CODE =
  "k2_zinc_0.21_0.006_285.885_default_inter_source-serif_default";
const THEME_FONTS = [
  {
    item: "font-inter",
    dependency: "@fontsource-variable/inter",
    variable: "--font-sans: 'Inter Variable', sans-serif;",
  },
  {
    item: "font-heading-source-serif",
    dependency: "@fontsource-variable/source-serif-4",
    variable: "--font-heading: 'Source Serif 4 Variable', serif;",
  },
];

/**
 * The child's environment. A `pnpm smoke:shadcn` run exports the workspace's
 * npm_config_* settings and a pnpm user agent; shadcn would pick pnpm from
 * the agent and npm would read the settings. Drop both so the project
 * installs the way `npx shadcn init` in an empty directory does.
 */
function cleanEnv() {
  const env = { ...process.env, CI: "1" };
  for (const key of Object.keys(env)) {
    if (key.toLowerCase().startsWith("npm_")) {
      delete env[key];
    }
  }
  return env;
}

function exec(command, args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env: cleanEnv(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("close", (code) => resolve({ code, output }));
  });
}

/** Every path the local registry served, so a step can prove what it fetched. */
const served = new Set();

/**
 * `/theme/<code>.json` is a route on the docs site, not a file in public/r:
 * serve the fixture copy of its body. Everything else is a built item.
 */
function localPath(pathname) {
  if (pathname.startsWith("/theme/")) {
    const path = join(THEME_FIXTURE_DIR, pathname.slice("/theme/".length));
    return path.startsWith(THEME_FIXTURE_DIR) ? path : null;
  }
  const path = join(REGISTRY_DIR, pathname);
  return path.startsWith(REGISTRY_DIR) ? path : null;
}

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const { pathname } = new URL(req.url ?? "/", "http://localhost");
      const path = localPath(decodeURIComponent(pathname));
      if (!(path && existsSync(path))) {
        res.writeHead(404).end();
        return;
      }
      served.add(pathname);
      const { port } = server.address();
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        rewriteRegistryBody(
          readFileSync(path, "utf-8"),
          `http://127.0.0.1:${port}/`
        )
      );
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

/** Run a step; on failure print its output and throw. */
async function step(label, command, args, cwd) {
  const started = Date.now();
  process.stdout.write(`• ${label} ... `);
  const { code, output } = await exec(command, args, cwd);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (code !== 0) {
    console.log(`failed (${seconds}s)\n`);
    console.error(output.trim());
    throw new Error(`${label} exited with code ${code}`);
  }
  console.log(`ok (${seconds}s)`);
  return output;
}

function dependenciesOf(app) {
  const pkg = JSON.parse(readFileSync(join(app, "package.json"), "utf-8"));
  return { ...pkg.dependencies, ...pkg.devDependencies };
}

/**
 * Install THEME_CODE and check its font items did their part: each one's
 * Fontsource package is a dependency (and was not before), the CSS imports it
 * and sets the item's variable, and the item came from this checkout.
 */
async function installTheme(app, port, shadcn) {
  const before = dependenciesOf(app);
  for (const { dependency } of THEME_FONTS) {
    if (before[dependency]) {
      throw new Error(
        `${dependency} is already in the fresh project, so the theme step would prove nothing: pick fonts init does not add`
      );
    }
  }

  await step(
    `shadcn add theme ${THEME_CODE}`,
    "npx",
    [
      ...shadcn,
      "add",
      "--yes",
      "--overwrite",
      `http://127.0.0.1:${port}/theme/${THEME_CODE}.json`,
    ],
    app
  );

  const after = dependenciesOf(app);
  const css = readFileSync(join(app, "src/index.css"), "utf-8");
  const problems = THEME_FONTS.flatMap(({ item, dependency, variable }) => [
    ...(served.has(`/${item}.json`)
      ? []
      : [`${item} was not fetched from the local registry`]),
    ...(after[dependency] ? [] : [`${dependency} is not a dependency`]),
    ...(css.includes(`@import "${dependency}";`)
      ? []
      : [`src/index.css does not import ${dependency}`]),
    ...(css.includes(variable)
      ? []
      : [`src/index.css does not set ${variable}`]),
  ]);
  if (problems.length > 0) {
    throw new Error(`theme ${THEME_CODE}:\n  - ${problems.join("\n  - ")}`);
  }
  console.log(
    `  fonts: ${THEME_FONTS.map(({ dependency }) => `${dependency}@${after[dependency]}`).join(", ")}`
  );
}

async function main() {
  const requested = process.argv.slice(2);
  const items = requested.length > 0 ? requested : DEFAULT_ITEMS;
  for (const item of items) {
    if (!existsSync(join(REGISTRY_DIR, `${item}.json`))) {
      throw new Error(
        `No registry item ${item}: apps/docs/public/r/${item}.json does not exist`
      );
    }
  }

  const dir = mkdtempSync(join(tmpdir(), "ks-shadcn-smoke-"));
  const app = join(dir, "app");
  const shadcn = ["-y", `shadcn@${SHADCN_VERSION}`];
  console.log(`shadcn@${SHADCN_VERSION}, project in ${app}\n`);

  let server;
  let passed = false;
  try {
    await step(
      "shadcn init (vite, base)",
      "npx",
      [
        ...shadcn,
        "init",
        "--template",
        "vite",
        "--base",
        "base",
        "--defaults",
        "--name",
        "app",
        "--yes",
        "--no-monorepo",
      ],
      dir
    );

    const utils = readFileSync(join(app, "src/lib/utils.ts"), "utf-8").trim();
    console.log(`  src/lib/utils.ts: ${utils}`);

    // The root tsconfig.json is `"files": []` plus references, so a bare
    // `tsc --noEmit` there checks nothing. tsconfig.app.json covers src/.
    const tsc = join(app, "node_modules/.bin/tsc");
    const tscArgs = ["--noEmit", "-p", "tsconfig.app.json"];
    await step("typecheck the fresh project", tsc, tscArgs, app);

    server = await startServer();
    const { port } = server.address();
    await step(
      `shadcn add ${items.join(" ")}`,
      "npx",
      [
        ...shadcn,
        "add",
        "--yes",
        "--overwrite",
        ...items.map((item) => `http://127.0.0.1:${port}/${item}.json`),
      ],
      app
    );

    // `init` wrote shadcn's own button; --overwrite must have replaced it,
    // or the typecheck below would pass against the wrong file.
    if (items.includes("button")) {
      const button = readFileSync(
        join(app, "src/components/ui/button.tsx"),
        "utf-8"
      );
      if (!button.includes("function mergeClassName")) {
        throw new Error(
          "src/components/ui/button.tsx is still shadcn's button: add did not overwrite it"
        );
      }
    }

    await step("typecheck with Keystone items", tsc, tscArgs, app);

    await installTheme(app, port, shadcn);
    await step("typecheck with the theme", tsc, tscArgs, app);
    await step(
      "build with the theme",
      join(app, "node_modules/.bin/vite"),
      ["build"],
      app
    );

    passed = true;
    console.log(
      `\n✔ ${items.length} item(s) and theme ${THEME_CODE} install, typecheck and build in a fresh shadcn project`
    );
  } finally {
    server?.close();
    if (passed && !process.env.SMOKE_KEEP) {
      rmSync(dir, { recursive: true, force: true });
    } else {
      console.log(`\nProject kept at ${app}`);
    }
  }
}

main().catch((error) => {
  console.error(`\n✖ ${error.message}`);
  process.exitCode = 1;
});
