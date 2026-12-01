/**
 * Every icon a generated block copy imports is one lucide-react exports.
 *
 * `sync-block-copies` turns a demo's `Download as DownloadIcon` into the
 * `DownloadIcon` lucide exports directly. It used to drop every alias, so a
 * demo's `Phone as CallIcon` became `CallIcon`, which lucide doesn't export,
 * and leads-01 installed with 73 type errors that only the registry install
 * smoke caught.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import * as lucide from "lucide-react";
import { describe, expect, it } from "vitest";

import { REPO_ROOT } from "./registry-paths";

const COPIES = join(REPO_ROOT, "registry/default/blocks");
const LUCIDE_IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']lucide-react["']/g;
const SOURCE = /\.tsx?$/;
const TYPE_PREFIX = /^type\s+/;
const AS = /\s+as\s+/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return SOURCE.test(name) ? [path] : [];
  });
}

/** The names a file imports from lucide-react, before any `as`. */
function importedIcons(source: string) {
  return [...source.matchAll(LUCIDE_IMPORT)].flatMap(([, specifiers]) =>
    (specifiers ?? "")
      .split(",")
      .map((specifier) => specifier.trim().replace(TYPE_PREFIX, ""))
      .filter(Boolean)
      .map((specifier) => specifier.split(AS)[0] ?? "")
  );
}

describe("generated block copies", () => {
  it("import only icons lucide-react exports", () => {
    const missing = sourceFiles(COPIES).flatMap((file) =>
      importedIcons(readFileSync(file, "utf8"))
        .filter((name) => name !== "LucideIcon" && !(name in lucide))
        .map((name) => `${file.slice(COPIES.length + 1)}: ${name}`)
    );
    expect(missing).toEqual([]);
  });
});
