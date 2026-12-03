"use client";

import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import { Terminal } from "lucide-react";

const output = `$ pnpm --version
10.18.0
$ node --version
v24.18.0`;

const failure = `ERR_PNPM_OUTDATED_LOCKFILE  Cannot install with "frozen-lockfile"
because pnpm-lock.yaml is not up to date with package.json`;

export default function TraceToolCall() {
  return (
    <Trace className="max-w-md">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Terminal />
            </TraceIcon>
            <TraceTitle>Ran pnpm --version and node --version</TraceTitle>
            <TraceDescription>1.2s</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock code={output} size="sm" wrap>
            <CodeBlockContent className="max-h-64" />
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine status="error">
            <TraceIcon>
              <Terminal />
            </TraceIcon>
            <TraceTitle>
              Failed to run pnpm install --frozen-lockfile
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <CodeBlock code={failure} size="sm" wrap>
            <CodeBlockContent className="max-h-64" />
          </CodeBlock>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
