"use client";

import { Button } from "@keystoneui/react/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import { RotateCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";

const code = `export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debounced;
}`;

/**
 * Code arriving from a model: each render tokenizes only the new lines. The
 * page opens on the finished code, so the block has its full height from the
 * first paint; Replay streams it again.
 */
export default function CodeBlockStreaming() {
  const [length, setLength] = useState(code.length);
  const streaming = length < code.length;

  useEffect(() => {
    if (!streaming) {
      return;
    }
    const timeout = setTimeout(() => setLength(length + 3), 16);
    return () => clearTimeout(timeout);
  }, [length, streaming]);

  const partial = code.slice(0, length);
  const lines = useHighlightedCode(partial, "ts");

  // Replay sits in the header, above the code: below it, every new line
  // would push the button down while it streams.
  return (
    <CodeBlock className="w-full max-w-lg" code={partial} lineNumbers>
      <CodeBlockHeader>
        <CodeBlockTitle>hooks/use-debounce.ts</CodeBlockTitle>
        <CodeBlockActions>
          <Button
            aria-label="Replay"
            className="text-muted-foreground"
            disabled={streaming}
            onClick={() => setLength(0)}
            size="icon-xs"
            variant="ghost"
          >
            <RotateCcwIcon aria-hidden="true" />
          </Button>
          <CodeBlockCopyButton disabled={streaming} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}
