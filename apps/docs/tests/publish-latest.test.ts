/**
 * `pnpm release` publishes through scripts/publish-latest.mjs, which moves
 * `.changeset/pre.json` aside so `changeset publish --tag latest` is allowed
 * in pre mode. If the file failed to come back, the next `changeset version`
 * would leave pre mode and bump to a stable 1.0.0 without anyone deciding to.
 */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { withPreStateAside } from "../../../scripts/publish-latest.mjs";
import { REPO_ROOT } from "./registry-paths";

/** A bare `changeset publish`, which would pick the pre tag. */
const BARE_PUBLISH = /changeset publish(?!\S)/;
const PRE = '{ "mode": "pre", "tag": "beta" }\n';

function repoWithPreState(withFile = true) {
  const root = mkdtempSync(join(tmpdir(), "publish-latest-"));
  mkdirSync(join(root, ".changeset"));
  if (withFile) {
    writeFileSync(join(root, ".changeset", "pre.json"), PRE);
  }
  return root;
}

describe("withPreStateAside", () => {
  it("hides pre.json while publishing and restores it", () => {
    const root = repoWithPreState();
    const seen = withPreStateAside(root, () =>
      existsSync(join(root, ".changeset", "pre.json"))
    );
    expect(seen).toBe(false);
    expect(readFileSync(join(root, ".changeset", "pre.json"), "utf8")).toBe(
      PRE
    );
  });

  it("restores pre.json when the publish throws", () => {
    const root = repoWithPreState();
    expect(() =>
      withPreStateAside(root, () => {
        throw new Error("E403");
      })
    ).toThrow("E403");
    expect(readFileSync(join(root, ".changeset", "pre.json"), "utf8")).toBe(
      PRE
    );
  });

  it("does nothing outside pre mode", () => {
    const root = repoWithPreState(false);
    expect(withPreStateAside(root, () => "published")).toBe("published");
    expect(existsSync(join(root, ".changeset", "pre.json"))).toBe(false);
  });
});

describe("release script", () => {
  it("publishes through publish-latest.mjs", () => {
    const pkg = JSON.parse(
      readFileSync(join(REPO_ROOT, "package.json"), "utf8")
    );
    expect(pkg.scripts.release).toContain("node scripts/publish-latest.mjs");
    expect(pkg.scripts.release).not.toMatch(BARE_PUBLISH);
  });
});
