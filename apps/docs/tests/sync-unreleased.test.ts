/**
 * Unreleased sync (`scripts/sync-unreleased.mjs`) and the release path it
 * feeds: `pnpm version-packages` runs sync, then `changeset version`, then
 * `scripts/rotate-changelog.mjs`.
 *
 * Every test copies both scripts into a throwaway tree under the OS temp dir
 * (removed afterwards), shaped like the repo, and runs them as subprocesses
 * from there. No test reads or writes the committed changelog or
 * `.changeset/`, runs `changeset version`, or depends on today's date.
 */

import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parse } from "yaml";

const REPO_ROOT = join(import.meta.dirname, "../../..");
const SCRIPTS = [
  "sync-unreleased.mjs",
  "rotate-changelog.mjs",
  "changelog-additions.mjs",
];
const VERSION = "0.0.0-sync-test.0";
const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n/;
const RULE_LINE_RE = /^---$/m;

const temps: string[] = [];

afterEach(() => {
  for (const dir of temps.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

/**
 * A throwaway tree shaped like the repo, in a folder named `repoName`: both
 * scripts, a minimal UI manifest, an empty changelog folder and a
 * `.changeset/` holding the given changesets.
 */
function scratchRepo(
  changesets: Record<string, string>,
  repoName = "repo",
  notes: Record<string, string> = {}
) {
  const base = mkdtempSync(join(tmpdir(), "ks-sync-unreleased-"));
  temps.push(base);
  const repo = join(base, repoName);
  const changelog = join(repo, "apps/docs/content/changelog");
  mkdirSync(join(repo, "scripts"), { recursive: true });
  mkdirSync(join(repo, "packages/ui"), { recursive: true });
  mkdirSync(join(repo, ".changeset"), { recursive: true });
  mkdirSync(changelog, { recursive: true });
  for (const script of SCRIPTS) {
    writeFileSync(
      join(repo, "scripts", script),
      readFileSync(join(REPO_ROOT, "scripts", script))
    );
  }
  writeFileSync(
    join(repo, "packages/ui/package.json"),
    JSON.stringify({ name: "@keystoneui/react", version: VERSION })
  );
  for (const [name, source] of Object.entries(changesets)) {
    writeFileSync(join(repo, ".changeset", name), source);
  }
  if (Object.keys(notes).length > 0) {
    mkdirSync(join(repo, ".changelog"), { recursive: true });
    for (const [name, source] of Object.entries(notes)) {
      writeFileSync(join(repo, ".changelog", name), source);
    }
  }
  return { repo, changelog };
}

function run(repo: string, script: string) {
  return spawnSync(process.execPath, [join(repo, "scripts", script)], {
    encoding: "utf8",
    timeout: 30_000,
  });
}

function header(source: string): Record<string, unknown> {
  const match = source.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error("missing frontmatter");
  }
  return parse(match[1]);
}

const PATCH = `---
"@keystoneui/react": patch
---

Restore keyboard focus after a menu closes.
`;

describe("sync-unreleased CLI", () => {
  // A checkout folder whose name a file URL percent-encodes: the script must
  // find its files under the real name, not under `my%20checkout`.
  it.each([
    ["a space", "my checkout"],
    ["a percent sign and a hash", "100% #1"],
  ])("syncs from a checkout path holding %s", (_label, repoName) => {
    const { repo, changelog } = scratchRepo({ "patch.md": PATCH }, repoName);

    const result = run(repo, "sync-unreleased.mjs");

    expect(result.status, result.stderr).toBe(0);
    const page = readFileSync(join(changelog, "unreleased.mdx"), "utf8");
    expect(header(page)).toMatchObject({
      excerpt: "1 change queued for the next release.",
    });
    expect(page).toContain(
      "\n#### Restore keyboard focus after a menu closes."
    );
  });
});

describe("sync then rotate", () => {
  // The sentinel is the header's excerpt alone: a released change whose
  // notes quote the empty stub's excerpt line is still a release.
  it("rotates a release whose changeset quotes the empty stub's excerpt line", () => {
    const { repo, changelog } = scratchRepo({
      "quote.md": `---
"@keystoneui/react": patch
---

Skip rotation for an empty stub.

A stub's header reads:

    excerpt: "No changes since the last release."

and quoted at the start of a line:

excerpt: "No changes since the last release."
`,
    });

    const sync = run(repo, "sync-unreleased.mjs");
    expect(sync.status, sync.stderr).toBe(0);
    const rotate = run(repo, "rotate-changelog.mjs");

    expect(rotate.status, rotate.stderr).toBe(0);
    expect(rotate.stdout).not.toContain("skipping");
    const names = readdirSync(changelog);
    expect(names).toHaveLength(2);
    const dated = names.find((n) => n.endsWith(`-v${VERSION}.mdx`));
    expect(dated).toBeDefined();
    const page = readFileSync(join(changelog, dated as string), "utf8");
    expect(header(page)).toMatchObject({
      version: VERSION,
      excerpt: "1 change in this release.",
    });
    expect(page).toContain(
      '    excerpt: "No changes since the last release."\n'
    );
    expect(page).toContain('\nexcerpt: "No changes since the last release."\n');
    expect(
      header(readFileSync(join(changelog, "unreleased.mdx"), "utf8"))
    ).toMatchObject({ excerpt: "No changes since the last release." });
  });

  it("skips rotation when no @keystoneui/react change is queued", () => {
    const { repo, changelog } = scratchRepo({
      "mcp.md": `---
"@keystoneui/mcp": patch
---

An MCP-only fix.
`,
    });

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    const before = readFileSync(join(changelog, "unreleased.mdx"), "utf8");
    const rotate = run(repo, "rotate-changelog.mjs");

    expect(rotate.status, rotate.stderr).toBe(0);
    expect(rotate.stdout).toContain("skipping");
    expect(readdirSync(changelog)).toEqual(["unreleased.mdx"]);
    expect(readFileSync(join(changelog, "unreleased.mdx"), "utf8")).toBe(
      before
    );
  });
});

const MCP_ONLY = `---
"@keystoneui/mcp": patch
---

Filter components by font.
`;

const NOTE = `**admin-01: Copy IDs says when the copy fails**

The button shows "Copy failed" when the browser refuses the clipboard.
`;

describe("MCP-only changesets and block notes", () => {
  it("lists them after the package sections without counting them", () => {
    const { repo, changelog } = scratchRepo(
      { "mcp.md": MCP_ONLY, "patch.md": PATCH },
      "repo",
      { "admin-copy.md": NOTE, "README.md": "# Not a note\n" }
    );

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    const page = readFileSync(join(changelog, "unreleased.mdx"), "utf8");

    expect(header(page)).toMatchObject({
      excerpt: "1 change queued for the next release.",
    });
    const order = [
      "## Patch changes",
      "### Restore keyboard focus after a menu closes.",
      "## MCP server",
      "### Filter components by font.",
      "## Blocks and registry",
      "Blocks and registry items are copied into your app",
      "### admin-01: Copy IDs says when the copy fails",
    ].map((text) => page.indexOf(text));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page).not.toContain("Not a note");
  });

  it("keeps them queued, unrotated, until a @keystoneui/react release", () => {
    const { repo, changelog } = scratchRepo({ "mcp.md": MCP_ONLY }, "repo", {
      "admin-copy.md": NOTE,
    });

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    const page = readFileSync(join(changelog, "unreleased.mdx"), "utf8");
    expect(header(page)).toMatchObject({
      excerpt: "No changes since the last release.",
    });
    expect(page).toContain(
      `No \`@keystoneui/react\` changes merged since v${VERSION}.`
    );
    expect(page).toContain(
      "\n#### admin-01: Copy IDs says when the copy fails"
    );

    const rotate = run(repo, "rotate-changelog.mjs");
    expect(rotate.stdout).toContain("skipping");
    expect(readdirSync(changelog)).toEqual(["unreleased.mdx"]);
    expect(readdirSync(join(repo, ".changelog"))).toEqual(["admin-copy.md"]);
  });

  it("ships notes with the release and moves them to released/", () => {
    const { repo, changelog } = scratchRepo({ "patch.md": PATCH }, "repo", {
      "admin-copy.md": NOTE,
    });

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    // changeset version consumes the changeset.
    rmSync(join(repo, ".changeset", "patch.md"));
    const rotate = run(repo, "rotate-changelog.mjs");
    expect(rotate.status, rotate.stderr).toBe(0);

    const dated = readdirSync(changelog).find((n) =>
      n.endsWith(`-v${VERSION}.mdx`)
    );
    expect(readFileSync(join(changelog, dated as string), "utf8")).toContain(
      "\n#### admin-01: Copy IDs says when the copy fails"
    );
    expect(readdirSync(join(repo, ".changelog"))).toEqual(["released"]);
    expect(readdirSync(join(repo, ".changelog", "released"))).toEqual([
      "admin-copy.md",
    ]);

    // version-packages syncs once more after rotating.
    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    expect(
      readFileSync(join(changelog, "unreleased.mdx"), "utf8")
    ).not.toContain("admin-01");
  });
});

describe("entry layout", () => {
  // The page titles each release with an h2: sections are h3, entries h4,
  // and a heading inside a changeset body sits under its entry.
  it("nests sections and entries under the release title, with no rules", () => {
    const { repo, changelog } = scratchRepo({
      "a.md": PATCH,
      "b.md": `---
"@keystoneui/react": patch
---

Drawer footers stack the primary action on top

## Migrate

Swap the two buttons.

### Footers you wrote

Check them too.

\`\`\`md
## Not a heading
\`\`\`
`,
    });

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    const page = readFileSync(join(changelog, "unreleased.mdx"), "utf8");
    const body = page.replace(FRONTMATTER_RE, "");

    expect(body).toContain("### Patch changes\n");
    expect(body).toContain(
      "\n#### Drawer footers stack the primary action on top\n"
    );
    expect(body).toContain("\n##### Migrate\n");
    expect(body).toContain("\n###### Footers you wrote\n");
    expect(body).toContain("\n## Not a heading\n");
    expect(body).not.toMatch(RULE_LINE_RE);
  });
});

describe("what a release added", () => {
  const ADDITIONS = "apps/docs/lib/changelog-additions.json";

  /** A repo with two components and a kit at the last release. */
  function repoWithAdditions() {
    const scratch = scratchRepo({ "patch.md": PATCH });
    const { repo } = scratch;
    writeFileSync(
      join(repo, "packages/ui/package.json"),
      JSON.stringify({
        name: "@keystoneui/react",
        version: VERSION,
        exports: {
          "./base.css": "./dist/base.css",
          "./button": "./dist/button.js",
          "./card": "./dist/card.js",
          "./color-picker": "./dist/color-picker.js",
          "./hooks": "./dist/hooks.js",
          "./use-highlighted-code": "./dist/use-highlighted-code.js",
        },
      })
    );
    writeFileSync(
      join(repo, "registry.json"),
      JSON.stringify({
        items: [
          { name: "admin-01", type: "registry:block" },
          { name: "settings-02", type: "registry:block" },
          { name: "npm/settings-02", type: "registry:block" },
          {
            name: "sidebar",
            type: "registry:component",
            meta: { keystoneui: { docs: "/docs/reference/shadcn-sidebar" } },
          },
          { name: "button", type: "registry:ui" },
        ],
      })
    );
    mkdirSync(join(repo, "apps/docs/lib"), { recursive: true });
    const empty = { components: [], blocks: [], kits: [] };
    writeFileSync(
      join(repo, ADDITIONS),
      JSON.stringify({
        released: {
          version: "0.0.0-sync-test.prev",
          surface: {
            components: ["button", "card"],
            blocks: ["admin-01"],
            kits: ["sidebar"],
          },
        },
        unreleased: empty,
        releases: { "0.0.0-sync-test.prev": empty },
        kitDocs: {},
      })
    );
    return scratch;
  }

  function additions(repo: string) {
    return JSON.parse(readFileSync(join(repo, ADDITIONS), "utf8"));
  }

  it("lists what the repo has that the last release did not", () => {
    const { repo } = repoWithAdditions();

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);

    expect(additions(repo)).toMatchObject({
      unreleased: {
        components: ["color-picker"],
        blocks: ["settings-02"],
        kits: [],
      },
      kitDocs: { sidebar: "/docs/reference/shadcn-sidebar" },
    });
  });

  it("records them under the version on release, then starts over", () => {
    const { repo } = repoWithAdditions();

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    rmSync(join(repo, ".changeset", "patch.md"));
    const rotate = run(repo, "rotate-changelog.mjs");
    expect(rotate.status, rotate.stderr).toBe(0);
    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);

    const data = additions(repo);
    expect(data.releases[VERSION]).toEqual({
      components: ["color-picker"],
      blocks: ["settings-02"],
      kits: [],
    });
    expect(Object.keys(data.releases)).toEqual([
      VERSION,
      "0.0.0-sync-test.prev",
    ]);
    expect(data.released.version).toBe(VERSION);
    expect(data.released.surface.components).toEqual([
      "button",
      "card",
      "color-picker",
    ]);
    expect(data.unreleased).toEqual({ components: [], blocks: [], kits: [] });
  });

  // The pre-commit hook runs the module by itself when a commit stages the
  // UI manifest or the registry with no changeset, so a block added on its
  // own still reaches the page instead of failing the drift test in CI.
  it("refreshes them when run by itself", () => {
    const { repo } = repoWithAdditions();
    const unreleased = join(repo, "apps/docs/content/changelog/unreleased.mdx");

    const result = run(repo, "changelog-additions.mjs");

    expect(result.status, result.stderr).toBe(0);
    expect(additions(repo).unreleased).toEqual({
      components: ["color-picker"],
      blocks: ["settings-02"],
      kits: [],
    });
    expect(existsSync(unreleased)).toBe(false);
  });

  it("leaves them alone when the rotation is skipped", () => {
    const { repo } = repoWithAdditions();
    rmSync(join(repo, ".changeset", "patch.md"));

    expect(run(repo, "sync-unreleased.mjs").status).toBe(0);
    const before = additions(repo);
    expect(run(repo, "rotate-changelog.mjs").stdout).toContain("skipping");

    expect(additions(repo)).toEqual(before);
  });
});
