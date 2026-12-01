/**
 * The Blocks tab opens on its overview, not on the first block.
 *
 * A Fumadocs tab with no index page opens its folder's first page, so the
 * Blocks tab landed on Sign in 01. The overview is the folder's first page,
 * and it links every block, so a new block cannot be left off it.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { REPO_ROOT } from "./registry-paths";

const BLOCKS = join(REPO_ROOT, "apps/docs/content/docs/blocks");
const meta = JSON.parse(readFileSync(join(BLOCKS, "meta.json"), "utf8")) as {
  pages: string[];
};
const index = readFileSync(join(BLOCKS, "index.mdx"), "utf8");
const MDX = /\.mdx$/;

describe("blocks overview", () => {
  it("is the first page of the Blocks tab", () => {
    expect(meta.pages[0]).toBe("index");
  });

  it("links every block page", () => {
    const pages = readdirSync(BLOCKS)
      .filter((file) => MDX.test(file) && !file.startsWith("_"))
      .map((file) => file.replace(MDX, ""))
      .filter((name) => name !== "index");
    const missing = pages.filter(
      (name) => !index.includes(`](/docs/blocks/${name})`)
    );
    expect(missing).toEqual([]);
  });
});
