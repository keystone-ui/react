"use client";

// Adapted from shadcn/ui's Reasoning, Tool, Sources and Confirmation recipes
// (MIT). Keystone links a source only when its URL is http: or https:.

import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@keystoneui/react/item";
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
  ArrowUpRight as ArrowUpRightIcon,
  Ban as BanIcon,
  Brain as BrainIcon,
  CircleStop as CircleStopIcon,
  FilePen as FilePenIcon,
  Globe as GlobeIcon,
  LoaderCircle as LoaderCircleIcon,
  ShieldAlert as ShieldAlertIcon,
  Terminal as TerminalIcon,
} from "lucide-react";
import { useId, useState } from "react";

import {
  type AgentPart,
  agentCount,
  agentDuration,
} from "./agent-session-data";

type ReasoningPart = Extract<AgentPart, { kind: "reasoning" }>;
type ToolPart = Extract<AgentPart, { kind: "tool" }>;
type SourcesPart = Extract<AgentPart, { kind: "sources" }>;
type ApprovalPart = Extract<AgentPart, { kind: "approval" }>;

/**
 * The agent's thinking. Open while it thinks, then it folds to "Thought for
 * 8s"; once the reader opens or closes it, their choice wins.
 */
export function AgentReasoningStep({ part }: { part: ReasoningPart }) {
  // Undefined until the reader opens or closes it.
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const duration = agentDuration(part.seconds);
  const shown = part.running ? "Thinking" : `Thought for ${duration.short}`;

  return (
    <TraceCollapsible
      onOpenChange={(next) => setOpen(next)}
      open={open ?? part.running}
    >
      <TraceCollapsibleTrigger>
        <TraceLine status={part.running ? "running" : undefined}>
          <TraceIcon>
            {part.running ? (
              <LoaderCircleIcon className="animate-spin" />
            ) : (
              <BrainIcon />
            )}
          </TraceIcon>
          {/* "12m 34s" shows; "12 minutes 34 seconds" is read aloud. */}
          <TraceTitle title={shown}>
            {part.running ? (
              shown
            ) : (
              <>
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">Thought for {duration.long}</span>
              </>
            )}
          </TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {part.text}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

function toolTitle(part: ToolPart) {
  const edit = part.action === "edit";
  switch (part.state) {
    case "running":
      return `${edit ? "Editing" : "Running"} ${part.target}`;
    case "denied":
      return `Denied ${part.target}`;
    case "stopped":
      return `Stopped ${part.target}`;
    case "error":
      return `Failed to ${edit ? "edit" : "run"} ${part.target}`;
    default:
      return `${edit ? "Edited" : "Ran"} ${part.target}`;
  }
}

/**
 * A step's sentence. An edit of a long path gives way from the path's
 * middle, keeping the file name in view, the part that tells two edits
 * apart; the full sentence is its title.
 */
function AgentToolTitle({ part }: { part: ToolPart }) {
  const title = toolTitle(part);
  const chars = Array.from(part.target);
  const slash = part.target.lastIndexOf("/");
  // A path past 24 characters may not fit a phone's row.
  if (part.action !== "edit" || slash <= 0 || chars.length <= 24) {
    return <TraceTitle>{title}</TraceTitle>;
  }
  const lead = title.slice(0, -part.target.length);
  // Up to 16 characters of the end stay in view: the file name.
  const tail = Math.min(Array.from(part.target.slice(slash)).length, 16);
  return (
    <TraceTitle className="flex" title={title}>
      <span className="shrink-0 whitespace-pre">{lead}</span>
      <span className="flex min-w-0" dir="auto">
        <span className="min-w-[min(1em,100%)] truncate whitespace-pre">
          {chars.slice(0, -tail).join("")}
        </span>
        <span className="max-w-[max(0px,calc(100%-1em))] shrink-0 truncate whitespace-pre">
          {chars.slice(-tail).join("")}
        </span>
      </span>
    </TraceTitle>
  );
}

function AgentToolIcon({ part }: { part: ToolPart }) {
  if (part.state === "denied") {
    return <BanIcon />;
  }
  if (part.state === "stopped") {
    return <CircleStopIcon />;
  }
  return part.action === "edit" ? <FilePenIcon /> : <TerminalIcon />;
}

/**
 * A command or an edit. While it runs, and once it is denied or stopped, it
 * is one line; when it has finished it opens to show its output.
 */
export function AgentToolStep({ part }: { part: ToolPart }) {
  let status: "running" | "error" | undefined;
  if (part.state === "running" || part.state === "error") {
    status = part.state;
  }
  // "2.4s" for a quick command, "22m 20s" for a long one.
  const time = agentDuration(part.seconds, 1);
  const line = (
    <TraceLine status={status}>
      <TraceIcon>
        <AgentToolIcon part={part} />
      </TraceIcon>
      <AgentToolTitle part={part} />
      {part.state === "done" ? (
        <TraceDescription title={time.short}>
          <span aria-hidden="true">{time.short}</span>
          <span className="sr-only">{time.long}</span>
        </TraceDescription>
      ) : null}
    </TraceLine>
  );

  if (part.state !== "done" && part.state !== "error") {
    return line;
  }

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock code={part.output} diff={part.diff} size="sm" wrap>
          <CodeBlockContent className="max-h-64" />
        </CodeBlock>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A source's URL as a link target, for http: and https: only. Source URLs
 * come from the model, and React renders a `data:` URL, or any scheme other
 * than `javascript:`, as a live link, so anything else gets no link.
 */
export function agentSourceHref(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.href
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The pages the agent read, folded to "Used 3 sources". A source with an
 * unsafe or unreadable URL shows its title as plain text.
 */
export function AgentSourcesStep({ part }: { part: SourcesPart }) {
  // A page cited twice shows, and counts, once.
  const sources = part.sources.filter(
    (source, index, all) =>
      all.findIndex((other) => other.url === source.url) === index
  );
  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>
        <TraceLine>
          <TraceIcon>
            <GlobeIcon />
          </TraceIcon>
          <TraceTitle>
            Used {agentCount.format(sources.length)}{" "}
            {sources.length === 1 ? "source" : "sources"}
          </TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <Trace>
          {sources.map((source) => {
            const href = agentSourceHref(source.url);
            if (!href) {
              return (
                <div key={source.url}>
                  <TraceLine>
                    <TraceTitle>{source.title}</TraceTitle>
                  </TraceLine>
                </div>
              );
            }
            return (
              <a href={href} key={source.url} rel="noreferrer" target="_blank">
                <TraceLine>
                  <TraceTitle>
                    {source.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </TraceTitle>
                  <TraceIcon>
                    <ArrowUpRightIcon />
                  </TraceIcon>
                </TraceLine>
              </a>
            );
          })}
        </Trace>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

interface AgentApprovalRequestProps {
  onApprove: () => void;
  onDeny: () => void;
  part: ApprovalPart;
}

/**
 * Asks before a risky command runs. A question, not activity, so it sits
 * outside the trace. Deny comes first and Approve, the primary action, last.
 */
export function AgentApprovalRequest({
  onApprove,
  onDeny,
  part,
}: AgentApprovalRequestProps) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Item
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      role="group"
      size="sm"
      variant="outline"
    >
      <ItemMedia variant="icon">
        <ShieldAlertIcon aria-hidden="true" />
      </ItemMedia>
      {/* 12rem, or the whole row when large text makes 12rem wider. */}
      <ItemContent className="min-w-[min(12rem,100%)]">
        {/* One inline run, so the title reads "Run pnpm … staging?" with no
            gap before the question mark. */}
        <ItemTitle>
          <span id={titleId}>
            Run <code className="font-mono text-xs">{part.command}</code>?
          </span>
        </ItemTitle>
        <ItemDescription id={descriptionId}>{part.description}</ItemDescription>
      </ItemContent>
      <ItemActions className="ms-auto flex-wrap">
        <Button onClick={onDeny} size="sm" variant="outline">
          Deny
        </Button>
        <Button onClick={onApprove} size="sm">
          Approve
        </Button>
      </ItemActions>
    </Item>
  );
}
