// @vitest-environment node

/**
 * Every package a component imports is in its registry entry.
 *
 * `npx shadcn add` installs a component's `dependencies` and nothing else, so
 * an import missing from the list resolves in this repo, where the package is
 * already installed, and fails in an app that adds the component on its own.
 * Timeline shipped importing `@base-ui/react` with an empty list; Checkbox,
 * Radio Group, Input OTP and Copy Button left out `lucide-react`.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { ui } from "./_registry";

const SRC = import.meta.dirname;
const IMPORT = /from "([^"]+)"/g;
/** Provided by every React app the registry installs into. */
const PROVIDED = new Set(["react", "react-dom"]);

/** `@scope/name/sub` → `@scope/name`, `name/sub` → `name`. */
function packageOf(specifier: string) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function importedPackages(file: string) {
  const code = readFileSync(file, "utf8");
  const found = new Set<string>();
  for (const [, specifier] of code.matchAll(IMPORT)) {
    if (specifier && !specifier.startsWith(".")) {
      const name = packageOf(specifier);
      if (name && !PROVIDED.has(name)) {
        found.add(name);
      }
    }
  }
  return [...found].sort();
}

describe("registry dependencies", () => {
  const components = ui.filter((item) =>
    existsSync(join(SRC, `${item.name}.tsx`))
  );

  it("covers the components", () => {
    expect(components.length).toBeGreaterThan(50);
  });

  it.each(components.map((item) => [item.name, item] as const))(
    "%s lists every package it imports",
    (name, item) => {
      const imported = importedPackages(join(SRC, `${name}.tsx`));
      const missing = imported.filter(
        (pkg) => !(item.dependencies ?? []).includes(pkg)
      );
      expect(missing).toEqual([]);
    }
  );
});
