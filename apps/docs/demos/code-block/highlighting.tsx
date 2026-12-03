"use client";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";

const code = `import { Button } from "@/components/ui/button";

export function SaveButton({ pending }: { pending: boolean }) {
  // Keep the label while the request runs.
  return <Button loading={pending}>Save changes</Button>;
}`;

/** Shiki colours, drawn from the theme's tokens in light and dark. */
export default function CodeBlockHighlighting() {
  const lines = useHighlightedCode(code, "tsx");

  return (
    <CodeBlock
      className="w-full max-w-lg"
      code={code}
      highlightLines={[4, 5]}
      lineNumbers
    >
      <CodeBlockHeader>
        <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}
