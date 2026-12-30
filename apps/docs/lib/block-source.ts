import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { formatAbsoluteUrl } from "./llms-utils";

const BLOCK = /<BlockPreview\s+name=["']block-([a-z0-9-]+)["'][^>]*\/>/g;
const EXPORTED =
  /^export (?:default )?(?:async )?(?:function|class|const|interface|type) (\w+)/gm;
interface BlockFile {
  content: string;
  path: string;
  type: string;
}

function responsibility(file: BlockFile) {
  if (file.type === "registry:page") {
    return "Page entry point";
  }
  const names = Array.from(
    file.content.matchAll(EXPORTED),
    (match) => match[1]
  );
  return names.length ? names.join(", ") : "Supporting module";
}

/** Use the exact installable files, including pages and helpers outside the preview. */
export async function expandBlockPreviews(text: string, inline: boolean) {
  const sources = await Promise.all(
    Array.from(text.matchAll(BLOCK), async ([, name]) => {
      const raw = await readFile(
        join(process.cwd(), "public/r", `${name}.json`),
        "utf8"
      );
      const { files }: { files: BlockFile[] } = JSON.parse(raw);
      if (!files.length || files.some((file) => !file.content?.trim())) {
        throw new Error(`Missing registry source for ${name}`);
      }
      const index = files.map(
        (file) => `- \`${basename(file.path)}\` — ${responsibility(file)}`
      );
      const url = formatAbsoluteUrl(`/r/${name}.json`);
      const heading = `## Source files for ${name}`;
      const body = [heading, `[Installable source](${url})`, index.join("\n")];
      if (inline) {
        for (const file of files) {
          const fence = file.content.includes("```") ? "````" : "```";
          body.push(
            `### ${file.path}`,
            fence +
              (file.path.endsWith(".tsx") ? "tsx" : "ts") +
              "\n" +
              file.content.trimEnd() +
              "\n" +
              fence
          );
        }
      }
      return body.join("\n\n");
    })
  );
  // Keep the docs and the kit sections ahead of long code samples.
  return [text.replace(BLOCK, "").trim(), ...sources].join("\n\n");
}
