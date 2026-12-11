/**
 * What each release added: the components, blocks and kits that were not
 * there at the release before. The docs `/changelog` page shows them at the
 * top of each release, so a reader sees what is new without reading every
 * entry.
 *
 * The lists come from the repo itself, never from changeset prose:
 *
 * - **Components**: the subpath exports of `packages/ui/package.json`
 *   (`./button` → `button`), minus the stylesheet, hooks and helpers.
 * - **Blocks**: the `registry:block` items in `registry.json`.
 * - **Kits**: the `registry:component` items in `registry.json`.
 *
 * Package flavours (`npm/users-01`) are left out: they install a block or a
 * kit that is already listed.
 *
 * `apps/docs/lib/changelog-additions.json` holds the result. Never edit it
 * by hand:
 *
 * - `released`: the version and the full lists at the last release.
 * - `unreleased`: what the repo has now that `released` does not.
 *   `sync-unreleased.mjs` rewrites it.
 * - `releases`: what each release added, by version. `rotate-changelog.mjs`
 *   moves `unreleased` here and records a new `released` snapshot.
 * - `kitDocs`: the docs page of each kit, from `meta.keystoneui.docs`.
 *
 * A component that is renamed shows as added under its new name.
 *
 * Run by itself (`node scripts/changelog-additions.mjs`), it refreshes
 * `unreleased` and `kitDocs` and touches nothing else. The pre-commit hook
 * does this when a commit stages `packages/ui/package.json` or
 * `registry.json`, so a block added without a changeset still reaches the
 * page.
 */

import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ADDITIONS_PATH = "apps/docs/lib/changelog-additions.json";

/**
 * Subpath exports that are not components: the stylesheet, the shared hooks
 * and helpers, and the highlighter Code Block is built on. A `use-*` export
 * is a hook and is left out too.
 */
export const NON_COMPONENT_EXPORTS = new Set([
  "base.css",
  "code-highlight",
  "hooks",
  "utils",
]);

const COMPONENT_EXPORT_RE = /^\.\/([a-z0-9-]+)$/;
const KINDS = ["components", "blocks", "kits"];

function registryNames(registry, type) {
  return (registry?.items ?? [])
    .filter((item) => item.type === type && !item.name.includes("/"))
    .map((item) => item.name)
    .sort();
}

/**
 * The components, blocks and kits in a `packages/ui/package.json` and a
 * `registry.json`, each sorted. Either may be `null`.
 */
export function surfaceOf(pkg, registry) {
  const components = Object.keys(pkg?.exports ?? {})
    .map((key) => key.match(COMPONENT_EXPORT_RE)?.[1])
    .filter(
      (name) =>
        name && !NON_COMPONENT_EXPORTS.has(name) && !name.startsWith("use-")
    )
    .sort();
  return {
    components,
    blocks: registryNames(registry, "registry:block"),
    kits: registryNames(registry, "registry:component"),
  };
}

/** What `after` has that `before` does not, each list sorted. */
export function additionsBetween(before, after) {
  return Object.fromEntries(
    KINDS.map((kind) => {
      const had = new Set(before?.[kind] ?? []);
      return [kind, (after?.[kind] ?? []).filter((name) => !had.has(name))];
    })
  );
}

/** The docs page of each kit, by name, from `meta.keystoneui.docs`. */
export function kitDocsOf(registry) {
  return Object.fromEntries(
    (registry?.items ?? [])
      .filter(
        (item) =>
          item.type === "registry:component" &&
          !item.name.includes("/") &&
          typeof item.meta?.keystoneui?.docs === "string"
      )
      .map((item) => [item.name, item.meta.keystoneui.docs])
      .sort(([a], [b]) => a.localeCompare(b))
  );
}

function readJson(file) {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

/** The package manifest and registry under `root`; either may be `null`. */
export function readSources(root) {
  return {
    pkg: readJson(join(root, "packages/ui/package.json")),
    registry: readJson(join(root, "registry.json")),
  };
}

/** The additions file under `root`, or `null` when there is none. */
export function readAdditions(root) {
  return readJson(join(root, ADDITIONS_PATH));
}

export function writeAdditions(root, data) {
  writeFileSync(
    join(root, ADDITIONS_PATH),
    `${JSON.stringify(data, null, 2)}\n`
  );
}

/** `data` with `unreleased` and `kitDocs` read from the repo as it is now. */
export function syncAdditions(data, { pkg, registry }) {
  return {
    ...data,
    unreleased: additionsBetween(
      data.released.surface,
      surfaceOf(pkg, registry)
    ),
    kitDocs: kitDocsOf(registry),
  };
}

/**
 * `data` after releasing `version`: what the repo added since the last
 * release is recorded under `releases[version]`, the repo as it is now
 * becomes the new snapshot, and `unreleased` empties.
 */
export function releaseAdditions(data, version, { pkg, registry }) {
  const surface = surfaceOf(pkg, registry);
  return {
    ...data,
    released: { version, surface },
    unreleased: additionsBetween(surface, surface),
    releases: {
      [version]: additionsBetween(data.released.surface, surface),
      ...data.releases,
    },
    kitDocs: kitDocsOf(registry),
  };
}

const NOT_ALPHANUMERIC_RE = /[^a-z0-9]/g;

/** `text` lowercased with everything but letters and digits removed. */
function squash(text) {
  return text.toLowerCase().replace(NOT_ALPHANUMERIC_RE, "");
}

/**
 * The names in `added` that none of `notes` mentions. Spelling is loose:
 * `color-picker` matches "ColorPicker", "color-picker" and "Color picker".
 * The summary on /changelog comes from the code, so a name with no note
 * would ship with nothing that says what it does.
 */
export function unannounced(added, notes) {
  const text = squash(notes.join("\n"));
  const missing = (names) =>
    names.filter((name) => !text.includes(squash(name)));
  return {
    components: missing(added.components),
    blocks: missing(added.blocks),
    kits: missing(added.kits),
  };
}

/**
 * Whether this file is the one node was asked to run, by real path: on
 * macOS a checkout under /var is /private/var to `import.meta.url`. A caller
 * with no file path (`node -e`, a module read from stdin) is not this file.
 * Same check as `rotate-changelog.mjs`.
 */
function isEntryPoint() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      return false;
    }
    throw error;
  }
}

if (isEntryPoint()) {
  const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
  const data = readAdditions(root);
  if (data) {
    writeAdditions(root, syncAdditions(data, readSources(root)));
    console.log(`✓ synced ${ADDITIONS_PATH}`);
  }
}
