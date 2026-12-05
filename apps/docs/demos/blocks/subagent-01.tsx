"use client";

// Adapted from shadcn/ui's Subagent (MIT), an AI Elements recipe built on
// Trace. Keystone changes: no AI SDK and no network. A local timer plays the
// run and shows the final state at once under reduced motion, and one polite
// status announces each step of the agent and its subagent as it starts.

import { Badge } from "@keystoneui/react/badge";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import { useReducedMotion } from "@keystoneui/react/hooks";
import { Message, MessageContent } from "@keystoneui/react/message";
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
import { Bot, FilePen, FileText, RotateCcw, Terminal } from "lucide-react";
import { useEffect, useState } from "react";

export interface SubagentCall {
  /** The command or tool call, as the subagent ran it. */
  command: string;
  /** A stable id, such as the tool call's. */
  id: string;
  /** What the call printed or returned, once it is done. */
  output?: string;
  status: "running" | "done" | "error";
}

const QUESTION = "Why does image optimization rerun on every deploy?";

const ANSWER =
  "Image optimization reruns because its cache is keyed on the commit SHA, which changes on every deploy. I keyed it on a hash of public/images instead, so unchanged images are skipped.";

const SUBAGENT = {
  name: "research agent",
  model: "Small model",
  tools: ["runCommand"],
  task: "Find out why image optimization reruns on every deploy.",
  result:
    "The cache is keyed on the commit SHA, so every deploy misses it and optimizes all 1,240 images again.",
  /** How long it ran, as your server measures it. */
  seconds: 48,
};

const CALLS = [
  {
    id: "grep",
    command: "grep -rn cacheKey scripts",
    output:
      "scripts/optimize-images.ts:14:  const cacheKey = process.env.COMMIT_SHA",
  },
  {
    id: "sed",
    command: "sed -n 13,15p scripts/optimize-images.ts",
    output:
      'const cacheDir = ".next/cache/images"\nconst cacheKey = process.env.COMMIT_SHA\nconst cached = await restoreCache(cacheDir, cacheKey)',
  },
  {
    id: "count",
    command: "ls public/images | wc -l",
    output: "1240",
  },
];

/**
 * The run, one tick at a time: the agent reads the log, hands the question to
 * its subagent (which starts, makes three calls and reports back), then edits
 * the file. Each tick has what the status says when it starts.
 */
const TICKS = {
  read: 0,
  subagent: 1,
  firstCall: 2,
  report: 2 + CALLS.length,
  edit: 3 + CALLS.length,
  done: 4 + CALLS.length,
};

const ANNOUNCEMENTS = [
  "Reading the deploy log for dpl_8Kx2",
  "Running the research agent",
  ...CALLS.map((call) => `Research agent: running ${call.command}`),
  "Ran the research agent",
  "Editing scripts/optimize-images.ts",
];

/** One tick every 0.9 seconds. */
const TICK_INTERVAL = 900;

/**
 * Plays a fixed run one step at a time, from 0 up to `length`, on a local
 * timer, when `play` is set. Otherwise, and under reduced motion, it returns
 * `length`: the run loads finished, so the server and the first browser
 * render agree and nothing grows on load. Replace it with your agent's stream.
 */
function usePlayback(length: number, interval: number, play: boolean): number {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(play ? 0 : length);

  useEffect(() => {
    if (reduceMotion || step >= length) {
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), interval);
    return () => clearTimeout(timer);
  }, [interval, length, reduceMotion, step]);

  return reduceMotion ? length : step;
}

/**
 * A duration as it shows and as it is read aloud: 48 is "48s" and "48
 * seconds", 1340 is "22m 20s" and "22 minutes 20 seconds", 3720 is "1h 2m"
 * and "1 hour 2 minutes". A measured float rounds to whole seconds.
 */
function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const units: [number, string, string][] = [
    [hours, "h", "hour"],
    [minutes, "m", "minute"],
    [total % 60, "s", "second"],
  ];
  // The largest unit that is not zero, and the next one when it is not
  // zero either: "1h 2m", "22m 20s", "48s".
  const first = units.findIndex(([value]) => value > 0);
  const shown = units
    .slice(first === -1 ? 2 : first, first === -1 ? 3 : first + 2)
    .filter(([value], index) => index === 0 || value > 0);
  return {
    long: shown
      .map(([value, , word]) => `${value} ${word}${value === 1 ? "" : "s"}`)
      .join(" "),
    short: shown.map(([value, unit]) => `${value}${unit}`).join(" "),
  };
}

/** "22m 20s" on screen, "22 minutes 20 seconds" to assistive tech. */
function Seconds({ seconds }: { seconds: number }) {
  const duration = formatDuration(seconds);
  return (
    <TraceDescription title={duration.short}>
      <span aria-hidden="true">{duration.short}</span>
      <span className="sr-only">{duration.long}</span>
    </TraceDescription>
  );
}

/**
 * A model or tool name that gives way from its middle, keeping its end in
 * view: MCP tool names share a long prefix and differ at the end.
 */
function NameText({ name }: { name: string }) {
  const chars = Array.from(name);
  const tail = 12;
  if (chars.length <= tail + 2) {
    return <span className="min-w-0 truncate">{name}</span>;
  }
  // The start gives way first, down to room for its ellipsis (1em).
  return (
    <span className="flex min-w-0" dir="auto">
      <span className="min-w-[min(1em,100%)] truncate whitespace-pre">
        {chars.slice(0, -tail).join("")}
      </span>
      <span className="max-w-[max(0px,calc(100%-1em))] shrink-0 truncate whitespace-pre">
        {chars.slice(-tail).join("")}
      </span>
    </span>
  );
}

function CallRow({ call }: { call: SubagentCall }) {
  let verb = "Ran";
  if (call.status === "running") {
    verb = "Running";
  } else if (call.status === "error") {
    verb = "Failed to run";
  }

  const line = (
    <TraceLine status={call.status === "done" ? undefined : call.status}>
      <TraceIcon>
        <Terminal />
      </TraceIcon>
      <TraceTitle>
        {verb} {call.command}
      </TraceTitle>
    </TraceLine>
  );

  if (call.output === undefined) {
    return line;
  }

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock code={call.output} size="sm" wrap>
          <CodeBlockContent className="max-h-64" />
        </CodeBlock>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

export interface SubagentProps {
  /** The calls the subagent has made so far. */
  calls: SubagentCall[];
  /** The model the subagent runs on. */
  model?: string;
  /** What the subagent is called in a sentence: "research agent". */
  name: string;
  /** What the subagent found, once it reports back. */
  result?: string;
  /** How long it ran, once it is done. */
  seconds?: number;
  status: "running" | "done" | "error";
  /** The task the agent handed it. */
  task: string;
  /** The tools it may call. */
  tools?: string[];
}

/**
 * Work the agent hands to a subagent, as one row in the agent's own Trace:
 * "Running the research agent", then "Ran the research agent". It expands to
 * the task, the subagent's model and tools, its own calls (each expanding to
 * its output) and what it found. It opens while the subagent runs and closes
 * when it is done, unless the reader opened or closed it: their choice wins.
 */
export function Subagent({
  calls,
  model,
  name,
  result,
  seconds,
  status,
  task,
  tools = [],
}: SubagentProps) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const running = status === "running";

  let verb = "Ran";
  if (running) {
    verb = "Running";
  } else if (status === "error") {
    verb = "Failed to run";
  }

  return (
    <TraceCollapsible onOpenChange={setOpen} open={open ?? running}>
      <TraceCollapsibleTrigger>
        <TraceLine status={status === "done" ? undefined : status}>
          <TraceIcon>
            <Bot />
          </TraceIcon>
          <TraceTitle>
            {verb} the {name}
          </TraceTitle>
          {seconds === undefined || running ? null : (
            <Seconds seconds={seconds} />
          )}
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="flex flex-col gap-3">
        {model || tools.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {model ? (
              <Badge className="max-w-full" title={model} variant="secondary">
                <NameText name={model} />
              </Badge>
            ) : null}
            {tools.map((tool) => (
              <Badge
                className="max-w-full font-mono"
                key={tool}
                title={tool}
                variant="outline"
              >
                <NameText name={tool} />
              </Badge>
            ))}
          </div>
        ) : null}
        <p>{task}</p>
        {calls.length > 0 ? (
          <Trace>
            {calls.map((call) => (
              <CallRow call={call} key={call.id} />
            ))}
          </Trace>
        ) : null}
        {result ? <p className="text-foreground">{result}</p> : null}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A question and the agent's reply: a step of its own, a subagent run nested
 * in its Trace, another step, then the answer. It loads finished; with
 * `animate`, the run plays on a local timer. Drive `Subagent` from your
 * subagent tool's stream instead.
 */
function SubagentTurn({ animate = false }: { animate?: boolean }) {
  const tick = usePlayback(TICKS.done, TICK_INTERVAL, animate);
  const running = tick < TICKS.done;

  const calls = CALLS.slice(
    0,
    Math.max(0, Math.min(tick - TICKS.firstCall + 1, CALLS.length))
  ).map(
    (call, index): SubagentCall =>
      TICKS.firstCall + index < tick
        ? { ...call, status: "done" }
        : { ...call, output: undefined, status: "running" }
  );
  const reported = tick >= TICKS.report;

  return (
    <div className="flex w-full flex-col gap-4">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>{QUESTION}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-4">
          <Trace>
            <TraceLine status={tick === TICKS.read ? "running" : undefined}>
              <TraceIcon>
                <FileText />
              </TraceIcon>
              <TraceTitle>
                {tick === TICKS.read ? "Reading" : "Read"} the deploy log for
                dpl_8Kx2
              </TraceTitle>
            </TraceLine>
            {tick >= TICKS.subagent ? (
              <Subagent
                calls={calls}
                model={SUBAGENT.model}
                name={SUBAGENT.name}
                result={reported ? SUBAGENT.result : undefined}
                seconds={SUBAGENT.seconds}
                status={reported ? "done" : "running"}
                task={SUBAGENT.task}
                tools={SUBAGENT.tools}
              />
            ) : null}
            {tick >= TICKS.edit ? (
              <TraceLine status={tick === TICKS.edit ? "running" : undefined}>
                <TraceIcon>
                  <FilePen />
                </TraceIcon>
                <TraceTitle>
                  {tick === TICKS.edit ? "Editing" : "Edited"}{" "}
                  scripts/optimize-images.ts
                </TraceTitle>
              </TraceLine>
            ) : null}
          </Trace>
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when a step starts or the run
          ends, so a screen reader hears each step once. */}
      <p className="sr-only" role="status">
        {running
          ? ANNOUNCEMENTS[tick]
          : "Done: ran the research agent and edited 1 file"}
      </p>
    </div>
  );
}

export default function Subagent01() {
  // The turn loads finished; Replay remounts it playing, which resets its
  // timer and open state. Replay sits above the turn, so the reply growing
  // below never moves it. Under reduced motion the final state shows at once,
  // so there is nothing to replay: CSS hides it before the first paint, where
  // removing it after hydration would pull the turn up.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8">
      <Button
        className="self-start motion-reduce:hidden"
        onClick={() => setRun((count) => count + 1)}
        size="sm"
        variant="outline"
      >
        <RotateCcw />
        Replay
      </Button>
      <SubagentTurn animate={run > 0} key={run} />
    </div>
  );
}
