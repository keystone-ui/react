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

/** Code arriving from a model: each render tokenizes only the new lines. */
export default function CodeBlockStreaming() {
  const [length, setLength] = useState(0);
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

  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-3">
      <CodeBlock className="w-full" code={partial} lineNumbers>
        <CodeBlockHeader>
          <CodeBlockTitle>hooks/use-debounce.ts</CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton disabled={streaming} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent lines={lines} />
      </CodeBlock>
      <Button
        disabled={streaming}
        onClick={() => setLength(0)}
        size="sm"
        variant="outline"
      >
        <RotateCcwIcon aria-hidden="true" />
        Replay
      </Button>
    </div>
  );
}
