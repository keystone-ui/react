#!/usr/bin/env node

/**
 * Auto-syncs `apps/docs/content/changelog/unreleased.mdx` from
 * unconsumed `.changeset/*.md` files so the docs `/changelog` page
 * always reflects what's queued for the next release without manual
 * editing.
 *
 * Releases follow `@keystoneui/react`: the excerpt counts its changesets
 * only, and `rotate-changelog.mjs` skips rotation when there are none. The
 * page also lists, after the package sections:
 *
 * - "MCP server": changesets that bump `@keystoneui/mcp` and not
 *   `@keystoneui/react` (one that bumps both is listed once, above).
 * - "Blocks and registry": notes in `.changelog/*.md`, one per change to a
 *   block or a registry item. Blocks are copied into apps, so this is how
 *   someone learns to add one again. Same shape as a changeset body, with
 *   no frontmatter. Rotation moves them to `.changelog/released/`.
 *
 * Neither counts in the excerpt, so a queue of only these keeps the empty
 * stub's excerpt and waits for the next `@keystoneui/react` release.
 *
 * Pairs with `scripts/rotate-changelog.mjs`:
 *   1. `pnpm version-packages` runs this BEFORE `changeset version` so
 *      the rotated dated mdx inherits real auto-generated content.
 *   2. After `changeset version` consumes/marks the changesets, the
 *      rotate script renames unreleased.mdx → dated.mdx and writes a
 *      fresh empty stub. Re-running this script in that state would
 *      produce an identical empty stub (idempotent).
 *
 * Pre-release mode: Changesets v3 moves changesets already rolled into a
 * prior prerelease bump into `.changeset/pre/`. Only the top level of
 * `.changeset/` is read, so they don't resurrect in Unreleased.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  readAdditions,
  readSources,
  syncAdditions,
  writeAdditions,
} from "./changelog-additions.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const CHANGESET_DIR = join(ROOT, ".changeset");
const NOTES_DIR = join(ROOT, ".changelog");
const UI_PKG = join(ROOT, "packages/ui/package.json");
const UNRELEASED = join(ROOT, "apps/docs/content/changelog/unreleased.mdx");

const IGNORED_FILES = new Set(["README.md"]);
const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/;
const BUMP_RE = /^"?([@a-zA-Z0-9/_-]+)"?\s*:\s*(major|minor|patch)\s*$/gm;
const TRACKED_PACKAGE = "@keystoneui/react";
const MCP_PACKAGE = "@keystoneui/mcp";

function fail(msg) {
  console.error(`sync-unreleased: ${msg}`);
  process.exit(1);
}

const pkgVersion = JSON.parse(readFileSync(UI_PKG, "utf8")).version;
if (!pkgVersion) {
  fail(`could not read version from ${UI_PKG}`);
}

const today = new Date().toISOString().slice(0, 10);

const unconsumed = readdirSync(CHANGESET_DIR).filter(
  (f) => f.endsWith(".md") && !IGNORED_FILES.has(f)
);

const buckets = { major: [], minor: [], patch: [] };
const mcpOnly = [];

for (const file of unconsumed) {
  const raw = readFileSync(join(CHANGESET_DIR, file), "utf8");
  const fmMatch = raw.match(FRONTMATTER_RE);
  if (!fmMatch) {
    continue;
  }
  const [, fm, body] = fmMatch;

  // Only the bump that targets @keystoneui/react drives the docs changelog.
  // Other packages (e.g. @keystoneui/mcp) ship via their own CHANGELOG.md.
  let trackedBump = null;
  let bumpsMcp = false;
  for (const [, pkg, bump] of fm.matchAll(BUMP_RE)) {
    if (pkg === MCP_PACKAGE) {
      bumpsMcp = true;
    }
    if (pkg !== TRACKED_PACKAGE) {
      continue;
    }
    if (bump === "major") {
      trackedBump = "major";
    } else if (bump === "minor" && trackedBump !== "major") {
      trackedBump = "minor";
    } else if (bump === "patch" && trackedBump === null) {
      trackedBump = "patch";
    }
  }

  const trimmed = body.trim();
  if (!trimmed) {
    continue;
  }

  if (trackedBump !== null) {
    buckets[trackedBump].push(trimmed);
  } else if (bumpsMcp) {
    mcpOnly.push(trimmed);
  }
}

// `.changelog/` may not exist; `released/` and README.md are not notes.
const notes = existsSync(NOTES_DIR)
  ? readdirSync(NOTES_DIR)
      .filter((f) => f.endsWith(".md") && !IGNORED_FILES.has(f))
      .sort()
      .map((f) => readFileSync(join(NOTES_DIR, f), "utf8").trim())
      .filter(Boolean)
  : [];

const total =
  buckets.major.length + buckets.minor.length + buckets.patch.length;

// The page titles each release with an `h2`, so a section is an `h3` and
// an entry an `h4`. Headings inside a changeset body move down together,
// the top one to an `h5`, so they sit under their entry. Entries are
// separated by their headings alone: no `---` rule.
const FENCE_RE = /^\s*(?:```|~~~)/;
const HEADING_RE = /^(#{1,6}) /;

function demote(markdown) {
  const lines = markdown.split("\n");
  let inFence = false;
  const isHeading = lines.map((line) => {
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      return false;
    }
    return !inFence && HEADING_RE.test(line);
  });
  const levels = lines
    .filter((_, i) => isHeading[i])
    .map((line) => line.match(HEADING_RE)[1].length);
  const shift = levels.length > 0 ? Math.max(0, 5 - Math.min(...levels)) : 0;
  return lines
    .map((line, i) =>
      isHeading[i]
        ? line.replace(HEADING_RE, (_, hashes) =>
            "#".repeat(Math.min(6, hashes.length + shift)).concat(" ")
          )
        : line
    )
    .join("\n");
}

function renderEntry(rawBody) {
  const lines = rawBody.split("\n");
  const firstLine = lines[0].trim().replace(/^\*\*/, "").replace(/\*\*$/, "");
  const rest = demote(lines.slice(1).join("\n").trim());
  return rest ? `#### ${firstLine}\n\n${rest}` : `#### ${firstLine}`;
}

function renderSection(label, entries) {
  if (entries.length === 0) {
    return null;
  }
  const rendered = entries.map(renderEntry).join("\n\n");
  return `### ${label}\n\n${rendered}`;
}

const BLOCKS_INTRO =
  "Blocks and registry items are copied into your app, so a change reaches one you installed only when you add it again.";

const sections = [
  renderSection("Major changes", buckets.major),
  renderSection("Minor changes", buckets.minor),
  renderSection("Patch changes", buckets.patch),
].filter(Boolean);
const extraSections = [
  renderSection("MCP server", mcpOnly),
  notes.length > 0
    ? renderSection("Blocks and registry", notes).replace(
        "\n\n",
        `\n\n${BLOCKS_INTRO}\n\n`
      )
    : null,
].filter(Boolean);

const empty = total === 0;
const excerpt = empty
  ? "No changes since the last release."
  : `${total} change${total === 1 ? "" : "s"} queued for the next release.`;

let body;
if (!empty) {
  body = `${[...sections, ...extraSections].join("\n\n")}\n`;
} else if (extraSections.length > 0) {
  body = `No \`@keystoneui/react\` changes merged since v${pkgVersion}.\n\n${extraSections.join("\n\n")}\n`;
} else {
  body = `No changes merged since v${pkgVersion}.\n`;
}

const output = `---
date: "${today}"
description: "What's coming in the next release"
excerpt: "${excerpt}"
---

${body}`;

writeFileSync(UNRELEASED, output);

// What the repo added since the last release, for the summary at the top of
// the Unreleased entry. A tree with no additions file (the script tests'
// throwaway repos) has nothing to keep in step.
const additions = readAdditions(ROOT);
if (additions) {
  writeAdditions(ROOT, syncAdditions(additions, readSources(ROOT)));
}

if (empty && extraSections.length > 0) {
  console.log(
    `✓ synced unreleased.mdx (no @keystoneui/react changes; ${mcpOnly.length} MCP, ${notes.length} block/registry)`
  );
} else if (empty) {
  console.log(
    "✓ synced unreleased.mdx (empty stub — no unconsumed changesets)"
  );
} else {
  console.log(
    `✓ synced unreleased.mdx (${total} change${total === 1 ? "" : "s"} from ${unconsumed.length} changeset${unconsumed.length === 1 ? "" : "s"})`
  );
}
