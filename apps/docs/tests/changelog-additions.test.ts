/**
 * What each release added (`apps/docs/lib/changelog-additions.json`), shown
 * at the top of each release on `/changelog`. The release scripts write the
 * file; this holds it to the repo, so a new export or block that skipped
 * `pnpm sync-unreleased` fails here instead of missing from the page.
 */

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  additionsBetween,
  kitDocsOf,
  readAdditions,
  readSources,
  surfaceOf,
  syncAdditions,
  unannounced,
} from "../../../scripts/changelog-additions.mjs";

const ROOT = join(import.meta.dirname, "../../..");
const CHANGELOG = join(ROOT, "apps/docs/content/changelog");
const VERSION_RE = /^version: "([^"]+)"$/m;
const DOCS_URL_RE = /^\/docs\//;

function releasedVersions(): string[] {
  return readdirSync(CHANGELOG)
    .filter((name) => name.endsWith(".mdx") && name !== "unreleased.mdx")
    .sort()
    .map(
      (name) =>
        readFileSync(join(CHANGELOG, name), "utf8").match(VERSION_RE)?.[1]
    )
    .filter((version): version is string => version !== undefined);
}

describe("surfaceOf", () => {
  it("lists components from the exports, blocks and kits from the registry", () => {
    const surface = surfaceOf(
      {
        exports: {
          "./base.css": "./dist/base.css",
          "./code-highlight": "./dist/code-highlight.js",
          "./hooks": "./dist/hooks.js",
          "./utils": "./dist/utils.js",
          "./use-highlighted-code": "./dist/use-highlighted-code.js",
          "./timeline": "./dist/timeline.js",
          "./button": "./dist/button.js",
        },
      },
      {
        items: [
          { name: "settings-02", type: "registry:block" },
          { name: "npm/users-01", type: "registry:block" },
          { name: "admin-01", type: "registry:block" },
          { name: "sidebar", type: "registry:component" },
          { name: "npm/sidebar", type: "registry:component" },
          { name: "button", type: "registry:ui" },
        ],
      }
    );

    expect(surface).toEqual({
      components: ["button", "timeline"],
      blocks: ["admin-01", "settings-02"],
      kits: ["sidebar"],
    });
  });

  it("reads a missing manifest or registry as empty", () => {
    expect(surfaceOf(null, null)).toEqual({
      components: [],
      blocks: [],
      kits: [],
    });
  });
});

describe("additionsBetween", () => {
  it("keeps what is new and drops what was removed", () => {
    expect(
      additionsBetween(
        { components: ["a", "b"], blocks: ["x"], kits: [] },
        { components: ["a", "c"], blocks: [], kits: ["k"] }
      )
    ).toEqual({ components: ["c"], blocks: [], kits: ["k"] });
  });
});

describe("unannounced", () => {
  const added = {
    components: ["color-picker", "timeline"],
    blocks: ["settings-02"],
    kits: ["recipient-field"],
  };

  it("matches a name however the note spells it", () => {
    expect(
      unannounced(added, [
        "Add ColorPicker, a swatch grid.",
        "New block: Settings 02.",
        "The **timeline** component lists events.",
        "Adds the Recipient field kit.",
      ])
    ).toEqual({ components: [], blocks: [], kits: [] });
  });

  it("lists what no note names", () => {
    expect(unannounced(added, ["Add ColorPicker."])).toEqual({
      components: ["timeline"],
      blocks: ["settings-02"],
      kits: ["recipient-field"],
    });
  });
});

/** The queued changesets and block notes, without their READMEs. */
function queuedNotes(): string[] {
  return [".changeset", ".changelog"].flatMap((dir) =>
    readdirSync(join(ROOT, dir))
      .filter((name) => name.endsWith(".md") && name !== "README.md")
      .map((name) => readFileSync(join(ROOT, dir, name), "utf8"))
  );
}

describe("the committed additions file", () => {
  const data = readAdditions(ROOT);
  const sources = readSources(ROOT);

  it("lists what the repo added since the last release", () => {
    expect(
      syncAdditions(data, sources),
      "run `pnpm sync-unreleased` and commit apps/docs/lib/changelog-additions.json"
    ).toEqual(data);
  });

  // The summary on /changelog comes from the code, but the entry that says
  // what a new component or block does comes from a changeset or a
  // `.changelog/` note. One without the other ships a name with no
  // description.
  it("has a queued note for everything it will announce", () => {
    expect(
      unannounced(data.unreleased, queuedNotes()),
      "add a changeset (component) or a .changelog/<name>.md note (block or kit) that names each of these"
    ).toEqual({ components: [], blocks: [], kits: [] });
  });

  it("has a snapshot of the latest release", () => {
    expect(data.released.version).toBe(releasedVersions().at(-1));
  });

  it("has an entry for every release on the page", () => {
    expect(Object.keys(data.releases).sort()).toEqual(
      [...releasedVersions()].sort()
    );
  });

  it("links every kit it lists", () => {
    const docs = kitDocsOf(sources.registry);
    for (const added of Object.values(data.releases) as {
      kits: string[];
    }[]) {
      for (const kit of added.kits) {
        expect(docs[kit], kit).toMatch(DOCS_URL_RE);
      }
    }
  });
});
