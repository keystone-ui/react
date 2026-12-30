import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import { getDemoFile } from "@/demos/files";
import { expandBlockPreviews } from "@/lib/block-source";
import { formatLLMHeader } from "@/lib/llms-utils";
import { readMdxSource } from "@/lib/read-mdx-source";
import { source } from "@/lib/source";

const DEMOS_DIR = "demos";

function normalizePagePath(pagePath: string): string {
  return pagePath.endsWith(".mdx") ? pagePath : `${pagePath}.mdx`;
}

// --- ComponentPreview replacement ---

const COMPONENT_PREVIEW_REGEX =
  /<ComponentPreview\s+name\s*=\s*["']([^"']+)["'][^/>]*\/>/g;

async function replaceComponentPreviews(content: string): Promise<string> {
  const matches = Array.from(content.matchAll(COMPONENT_PREVIEW_REGEX));

  if (matches.length === 0) {
    return content;
  }

  const replacements = await Promise.all(
    matches.map(async (match) => {
      const fullMatch = match[0];
      const demoName = match[1];

      if (!demoName) {
        return { match: fullMatch, replacement: fullMatch };
      }

      const file = getDemoFile(demoName);

      if (!file) {
        return { match: fullMatch, replacement: fullMatch };
      }

      try {
        const filePath = join(process.cwd(), DEMOS_DIR, file);
        const code = await readFile(filePath, "utf-8");

        return {
          match: fullMatch,
          replacement: `\`\`\`tsx\n${code.trimEnd()}\n\`\`\``,
        };
      } catch {
        return { match: fullMatch, replacement: fullMatch };
      }
    })
  );

  let result = content;
  const processed = new Set<string>();

  for (const { match, replacement } of replacements) {
    if (processed.has(match)) {
      continue;
    }
    processed.add(match);

    const escaped = match.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    result = result.replace(new RegExp(escaped, "g"), replacement);
  }

  return result;
}

// --- Content cleanup ---

const CUSTOM_COMPONENT_TAGS =
  /<(ComponentPreview|ComponentPreviewContainer|ComponentSource)[^>]*\/?>/g;
const FRONTMATTER = /^---\s*\n[\s\S]*?\n---\s*\n/m;
const EXCESSIVE_NEWLINES = /\n{3,}/g;

function cleanContentForLLM(content: string): string {
  return content
    .replace(CUSTOM_COMPONENT_TAGS, "")
    .replace(FRONTMATTER, "")
    .replace(EXCESSIVE_NEWLINES, "\n\n")
    .trim();
}

// --- Main export ---

/**
 * Takes the page's slugs rather than the page object so the result can be
 * cached: Cache Components keys `use cache` functions by their serialisable
 * arguments, and a fumadocs page object is not one.
 */
export async function getLLMText(
  slugs: readonly string[],
  inlineBlocks = false
): Promise<string> {
  "use cache";
  cacheLife("static");

  const page = source.getPage([...slugs]);
  if (!page) {
    throw new Error(`no docs page for slugs ${JSON.stringify(slugs)}`);
  }
  const title = page.data.title || "Untitled";
  const description = page.data.description || "";
  const url = page.url || "";
  const normalizedPath = normalizePagePath(page.path);

  const header = formatLLMHeader(title, url, normalizedPath, description);

  // Throws on a missing file: these routes prerender, so the build fails
  // instead of shipping a placeholder body.
  const rawContent = await readMdxSource(page.path);

  const withDemos = await replaceComponentPreviews(rawContent);

  const cleaned = await expandBlockPreviews(
    cleanContentForLLM(withDemos),
    inlineBlocks
  );

  return `<page url="${url}">\n${header}\n${cleaned}\n</page>`;
}
