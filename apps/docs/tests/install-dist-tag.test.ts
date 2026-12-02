import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { REPO_ROOT } from "./registry-paths";

/**
 * Install commands carry no dist-tag.
 *
 * Release CI publishes every version, beta or stable, to `latest` (see
 * scripts/publish-latest.mjs), so a bare `pnpm add @keystoneui/react` installs
 * the newest release. A command pinned to `@beta` would install whatever that
 * tag last pointed at: it stopped moving at 1.0.0-beta.20.
 *
 * The blog and changelogs are dated records and are left out on purpose.
 */

const SCANNED = [
  "README.md",
  "packages/ui/README.md",
  "apps/docs/app",
  "apps/docs/content/docs",
  "skills",
  "scripts/migrate-component-mdx.mjs",
];

const EXTENSIONS = new Set([".md", ".mdx", ".ts", ".tsx", ".mjs"]);

const INSTALL_RE =
  /(?:pnpm add|npm install|npm i|yarn add|bun add) @keystoneui\/react(@[\w.-]+)?(?![\w/-])/g;

function files(path: string): string[] {
  const abs = join(REPO_ROOT, path);
  if (!existsSync(abs)) {
    return [];
  }
  if (statSync(abs).isFile()) {
    return [abs];
  }
  return readdirSync(abs, { recursive: true, encoding: "utf8" })
    .map((entry) => join(abs, entry))
    .filter((file) => EXTENSIONS.has(extname(file)) && statSync(file).isFile());
}

function installCommands() {
  return SCANNED.flatMap(files).flatMap((file) =>
    [...readFileSync(file, "utf8").matchAll(INSTALL_RE)].map((match) => ({
      where: relative(REPO_ROOT, file),
      command: match[0],
      tag: match[1] ?? null,
    }))
  );
}

describe("install commands", () => {
  const commands = installCommands();

  it("finds the install commands it guards", () => {
    // A regex or path drift that matches nothing would pass vacuously.
    expect(commands.length).toBeGreaterThan(10);
  });

  it("name no dist-tag, since every release lands on latest", () => {
    const wrong = commands
      .filter((c) => c.tag !== null)
      .map((c) => `${c.where}: ${c.command}`);
    expect(wrong).toEqual([]);
  });
});
