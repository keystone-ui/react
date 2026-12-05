"use client";

// Adapted from shadcn/ui's Chain of Thought (MIT), an AI Elements recipe built
// on Trace. Keystone changes: no AI SDK and no network. A local timer plays
// the steps and shows the final state at once under reduced motion, and one
// polite status announces each step as it starts instead of every change.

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
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import {
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  FileText,
  Globe,
  Lightbulb,
  LoaderCircle,
  type LucideIcon,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";

/** What a step found: shown when the step's row is opened. */
export type StepResult =
  | { type: "log"; text: string }
  | { type: "links"; links: { href: string; title: string }[] }
  | { type: "files"; files: string[] }
  | { type: "note"; text: string };

export interface ChainOfThoughtStep {
  /** Start the row open once its result arrives. */
  defaultOpen?: boolean;
  /** Names the action: a search, a read, a decision. */
  icon: LucideIcon;
  /** A stable id, such as the tool call's. */
  id: string;
  result?: StepResult;
  status: "running" | "done" | "error";
  /**
   * One sentence in the tense of the status: "Searching the code for
   * cacheKey" while it runs, "Searched the code for cacheKey" once done.
   */
  title: string;
}

const QUESTION = "Why is the checkout deploy so slow?";

const ANSWER =
  "Image optimization takes almost four minutes because its cache key includes the commit hash, so every deploy misses the cache. Key it on a hash of the image directory instead.";

/** The run, in order, with each step's title while it runs and once done. */
const RUN: (Omit<ChainOfThoughtStep, "status" | "title"> & {
  done: string;
  running: string;
})[] = [
  {
    id: "log",
    icon: FileText,
    running: "Reading the build log for dpl_8Kx2",
    done: "Read the build log for dpl_8Kx2",
    defaultOpen: true,
    result: {
      type: "log",
      text: "install    41s\ncompile    38s\nimages   3m 52s",
    },
  },
  {
    id: "web",
    icon: Globe,
    running: "Searching the web for next.js image cache key",
    done: "Searched the web for next.js image cache key",
    result: {
      type: "links",
      links: [
        {
          href: "https://nextjs.org/docs/app/api-reference/components/image",
          title: "Image component | nextjs.org",
        },
        {
          href: "https://nextjs.org/docs/app/guides/ci-build-caching",
          title: "CI build caching | nextjs.org",
        },
      ],
    },
  },
  {
    id: "code",
    icon: Search,
    running: "Searching the code for cacheKey",
    done: "Searched the code for cacheKey",
    result: {
      type: "files",
      files: ["next.config.ts", "scripts/optimize-images.ts"],
    },
  },
  {
    id: "decide",
    icon: Lightbulb,
    running: "Deciding on a fix",
    done: "Decided to key the cache on the image directory",
    result: {
      type: "note",
      text: "The key changes on every commit, so the cache never hits. A hash of public/images changes only when an image does.",
    },
  },
];

/** One step every second. */
const STEP_INTERVAL = 1000;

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

const LINKABLE_PROTOCOLS = new Set(["http:", "https:"]);

/**
 * A result's URL comes from what the agent found, so it is untrusted: link it
 * only when it is http or https. React 19 neutralises `javascript:` URLs but
 * not `data:` or other schemes, which would otherwise render as live links.
 */
function linkableHref(url: string) {
  try {
    const parsed = new URL(url);
    return LINKABLE_PROTOCOLS.has(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

// The copy is English, so counts are too: "1,284 steps" everywhere.
const countFormat = new Intl.NumberFormat("en");

/** Each value once: a search often finds the same page or file twice. */
function unique<T>(items: T[], keyOf: (item: T) => string) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/** A path longer than this may not fit a phone's row, so it is cut. */
const LONG_PATH = 32;

/** How much of a long path's end stays in view: up to its file name. */
const PATH_TAIL = 16;

/**
 * A long path that gives way from its middle, keeping the end of its file
 * name in view, the part that tells two paths apart.
 */
function PathText({ path }: { path: string }) {
  const chars = Array.from(path);
  const slash = path.lastIndexOf("/");
  const name = slash >= 0 ? Array.from(path.slice(slash)).length : PATH_TAIL;
  const tail = Math.min(name, PATH_TAIL);
  if (chars.length <= LONG_PATH) {
    return <span className="min-w-0 truncate">{path}</span>;
  }
  // The start gives way first, down to room for its ellipsis (1em); the
  // file name is cut only when the row is narrower than the name itself.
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

function StepResultView({ result }: { result: StepResult }) {
  if (result.type === "log") {
    return (
      <CodeBlock code={result.text} size="sm" wrap>
        <CodeBlockContent className="max-h-64" />
      </CodeBlock>
    );
  }
  if (result.type === "links") {
    return (
      <Trace>
        {unique(result.links, (link) => link.href).map((link) => {
          const href = linkableHref(link.href);
          if (!href) {
            // Not a web URL: show what was found, without a link.
            return (
              <TraceLine key={link.href}>
                <TraceIcon>
                  <Globe />
                </TraceIcon>
                <TraceTitle>{link.title}</TraceTitle>
              </TraceLine>
            );
          }
          return (
            <a href={href} key={link.href} rel="noreferrer" target="_blank">
              <TraceLine>
                <TraceIcon>
                  <Globe />
                </TraceIcon>
                <TraceTitle>
                  {link.title}
                  <span className="sr-only"> (opens in a new tab)</span>
                </TraceTitle>
                <TraceIcon>
                  <ArrowUpRight className="rtl:-scale-x-100" />
                </TraceIcon>
              </TraceLine>
            </a>
          );
        })}
      </Trace>
    );
  }
  if (result.type === "files") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {unique(result.files, (file) => file).map((file) => (
          <Badge
            className="max-w-full font-mono"
            key={file}
            title={file}
            variant="secondary"
          >
            <PathText path={file} />
          </Badge>
        ))}
      </div>
    );
  }
  return <p>{result.text}</p>;
}

function StepRow({ step }: { step: ChainOfThoughtStep }) {
  const Icon = step.icon;
  const line = (
    <TraceLine status={step.status === "done" ? undefined : step.status}>
      <TraceIcon>
        <Icon />
      </TraceIcon>
      <TraceTitle>{step.title}</TraceTitle>
    </TraceLine>
  );

  if (!step.result) {
    return line;
  }

  return (
    <TraceCollapsible defaultOpen={step.defaultOpen}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <StepResultView result={step.result} />
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

export interface ChainOfThoughtProps {
  /** Whether the agent is still working through its steps. */
  running: boolean;
  steps: ChainOfThoughtStep[];
}

/**
 * A summary row, "Researching" while the agent works and "Researched in 4
 * steps" once it is done, that expands into the steps it took. Each step with
 * a result expands again. The summary opens while the agent works and closes
 * when it is done, unless the reader opened or closed it: their choice wins.
 */
export function ChainOfThought({ running, steps }: ChainOfThoughtProps) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const failed = steps.filter((step) => step.status === "error").length;
  let status: "running" | "error" | undefined;
  if (running) {
    status = "running";
  } else if (failed > 0) {
    status = "error";
  }

  let summary = "Researching";
  if (!running) {
    summary = `Researched in ${countFormat.format(steps.length)} ${steps.length === 1 ? "step" : "steps"}`;
    if (failed > 0) {
      summary += `, ${countFormat.format(failed)} failed`;
    }
  }

  let icon = <CircleCheck />;
  if (status === "running") {
    icon = <LoaderCircle className="animate-spin" />;
  } else if (status === "error") {
    icon = <CircleAlert />;
  }

  return (
    <Trace>
      <TraceCollapsible onOpenChange={setOpen} open={open ?? running}>
        <TraceCollapsibleTrigger>
          <TraceLine status={status}>
            <TraceIcon>{icon}</TraceIcon>
            <TraceTitle>{summary}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {steps.map((step) => (
              <StepRow key={step.id} step={step} />
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

/**
 * A question and the agent's reply: the steps it took under the summary, then
 * the answer. It loads finished; with `animate`, the steps appear one at a
 * time on a local timer. Drive `ChainOfThought` from your agent's tool calls
 * instead.
 */
function ChainOfThoughtTurn({ animate = false }: { animate?: boolean }) {
  const step = usePlayback(RUN.length, STEP_INTERVAL, animate);
  const running = step < RUN.length;
  const steps = RUN.slice(0, step + 1).map(
    ({ done, running: title, ...rest }, index): ChainOfThoughtStep =>
      index < step
        ? { ...rest, status: "done", title: done }
        : // The step in progress has no result yet.
          { ...rest, result: undefined, status: "running", title }
  );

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
          <ChainOfThought running={running} steps={steps} />
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when a step starts or the run
          ends, so a screen reader hears each step once. */}
      <p className="sr-only" role="status">
        {running ? RUN[step].running : `Researched in ${RUN.length} steps`}
      </p>
    </div>
  );
}

export default function ChainOfThought01() {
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
      <ChainOfThoughtTurn animate={run > 0} key={run} />
    </div>
  );
}
