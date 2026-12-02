#!/usr/bin/env node
/**
 * `changeset publish`, onto the `latest` dist-tag, even in pre-release mode.
 *
 * In pre mode `changeset publish` picks the pre tag (`beta`) for
 * @keystoneui/react, because the empty 0.0.0 stub on npm means it has not
 * "only ever published prereleases", and `latest` for @keystoneui/mcp, which
 * has. It refuses `--tag` while `.changeset/pre.json` says `mode: "pre"`, and
 * a Trusted Publishing credential cannot move a tag afterwards (`E403 ...
 * This trusted publisher cannot manage dist-tags`). So a release used to leave
 * one tag behind per package, and someone levelled it by hand.
 *
 * Publish reads pre.json for nothing but that tag choice; the version numbers
 * (`1.0.0-beta.N`) were already written by `changeset version` in the Version
 * Packages PR. So this sets pre.json aside for the publish, passes
 * `--tag latest`, and always puts it back. Every release lands on `latest`,
 * which is what a bare `pnpm add @keystoneui/react` installs.
 */

import { spawnSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/**
 * Runs `fn` with `<root>/.changeset/pre.json` moved aside, restoring it
 * afterwards whether `fn` returns, throws, or the file never existed.
 */
export function withPreStateAside(root, fn) {
  const preJson = join(root, ".changeset", "pre.json");
  const aside = join(root, ".changeset", "pre.json.publishing");
  const hadPreState = existsSync(preJson);
  if (hadPreState) {
    renameSync(preJson, aside);
  }
  try {
    return fn();
  } finally {
    if (hadPreState) {
      renameSync(aside, preJson);
    }
  }
}

function main() {
  const status = withPreStateAside(ROOT, () => {
    const result = spawnSync(
      "pnpm",
      ["exec", "changeset", "publish", "--tag", "latest"],
      { cwd: ROOT, stdio: "inherit" }
    );
    if (result.error) {
      throw result.error;
    }
    return result.status ?? 1;
  });
  process.exit(status);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
