"use client";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { CircleXIcon } from "lucide-react";

const error = `Error: ENOENT: no such file or directory, open 'src/config.json'
    at Object.openSync (node:fs:573:18)
    at readConfig (src/load.ts:12:20)`;

/** A failed tool call: the destructive variant tints the whole block. */
export default function CodeBlockDestructive() {
  return (
    <CodeBlock
      className="w-full max-w-lg"
      code={error}
      size="sm"
      variant="destructive"
      wrap
    >
      <CodeBlockHeader>
        <CodeBlockTitle>
          <CircleXIcon aria-hidden="true" />
          readFile failed
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton aria-label="Copy error" />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent />
    </CodeBlock>
  );
}
