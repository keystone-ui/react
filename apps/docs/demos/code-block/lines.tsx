"use client";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";

const change = [
  { text: "export function Search() {", variant: "default" },
  { text: '  const [query, setQuery] = useState("");', variant: "default" },
  { text: "  const results = useSearch(query);", variant: "removed" },
  { text: "  const debounced = useDebounce(query, 300);", variant: "added" },
  { text: "  const results = useSearch(debounced);", variant: "added" },
  { text: "", variant: "default" },
  {
    text: "  return <SearchResults results={results} />;",
    variant: "highlighted",
  },
  { text: "}", variant: "default" },
] as const;

/** Build the lines yourself: the + and − markers and the numbers are never copied. */
export default function CodeBlockLines() {
  return (
    <CodeBlock
      className="w-full max-w-lg"
      code={change
        .filter((line) => line.variant !== "removed")
        .map((line) => line.text)
        .join("\n")}
      lineNumbers
    >
      <CodeBlockHeader>
        <CodeBlockTitle>components/search.tsx</CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent>
        {change.map((line, index) => (
          // Lines are positional and never reorder.
          // biome-ignore lint/suspicious/noArrayIndexKey: a line's index is its identity
          <CodeBlockLine key={index} variant={line.variant}>
            {line.text}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  );
}
