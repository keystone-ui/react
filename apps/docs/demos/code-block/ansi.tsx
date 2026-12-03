"use client";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { stripAnsi } from "@keystoneui/react/code-highlight";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import { TerminalIcon } from "lucide-react";

const output = `$ pnpm test
\u001b[32m✓\u001b[39m src/format.test.ts \u001b[2m(4 tests)\u001b[22m
\u001b[32m✓\u001b[39m src/parse.test.ts \u001b[2m(7 tests)\u001b[22m
\u001b[31m✗\u001b[39m src/stream.test.ts \u001b[2m(3 tests | 1 failed)\u001b[22m

\u001b[31mAssertionError: expected 'hello' to be 'hello world'\u001b[39m

Tests  \u001b[31m1 failed\u001b[39m | \u001b[32m13 passed\u001b[39m (14)`;

/** The "ansi" language renders terminal colour codes; copying strips them. */
export default function CodeBlockAnsi() {
  const lines = useHighlightedCode(output, "ansi");

  return (
    <CodeBlock
      className="w-full max-w-lg"
      code={stripAnsi(output)}
      size="sm"
      wrap
    >
      <CodeBlockHeader>
        <CodeBlockTitle>
          <TerminalIcon aria-hidden="true" />
          Terminal
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}
