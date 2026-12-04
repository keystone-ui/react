"use client";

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
import {
  ArrowUpRight,
  Bot,
  FileText,
  Globe,
  Search,
  Terminal,
} from "lucide-react";

const sources = [
  {
    href: "https://pnpm.io/cli/install",
    title: "pnpm install | pnpm.io",
  },
  {
    href: "https://pnpm.io/continuous-integration",
    title: "Continuous integration | pnpm.io",
  },
];

export default function TraceNested() {
  return (
    <Trace className="max-w-md">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Bot />
            </TraceIcon>
            <TraceTitle>Explored the CI failure with a subagent</TraceTitle>
            <TraceDescription>3 steps</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            <TraceLine>
              <TraceIcon>
                <Search />
              </TraceIcon>
              <TraceTitle>Searched for frozen-lockfile</TraceTitle>
            </TraceLine>
            <TraceLine>
              <TraceIcon>
                <FileText />
              </TraceIcon>
              <TraceTitle>Read .github/workflows/ci.yml</TraceTitle>
            </TraceLine>
            <TraceCollapsible>
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceIcon>
                    <Terminal />
                  </TraceIcon>
                  <TraceTitle>Ran git diff --stat HEAD~1</TraceTitle>
                </TraceLine>
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent className="font-mono text-xs">
                package.json | 2 +-
              </TraceCollapsibleContent>
            </TraceCollapsible>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Globe />
            </TraceIcon>
            <TraceTitle>
              Used {sources.length}{" "}
              {sources.length === 1 ? "source" : "sources"}
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {sources.map((source) => (
              <a
                href={source.href}
                key={source.href}
                rel="noreferrer"
                target="_blank"
              >
                <TraceLine>
                  <TraceIcon>
                    <Globe />
                  </TraceIcon>
                  <TraceTitle>
                    {source.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </TraceTitle>
                  <TraceIcon>
                    <ArrowUpRight className="rtl:-scale-x-100" />
                  </TraceIcon>
                </TraceLine>
              </a>
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
