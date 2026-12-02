"use client";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";

const excerpt = `  const result = streamText({
    model,
    messages,
  });

  return result.toUIMessageStreamResponse();`;

/** Number a snippet from the middle of a file; the gutter widens for 100. */
export default function CodeBlockStartLine() {
  return (
    <CodeBlock
      className="w-full max-w-lg"
      code={excerpt}
      highlightLines={[100]}
      lineNumbers
      startLine={96}
    >
      <CodeBlockHeader>
        <CodeBlockTitle>app/api/chat/route.ts</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent />
    </CodeBlock>
  );
}
