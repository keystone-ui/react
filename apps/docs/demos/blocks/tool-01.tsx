"use client";

// Adapted from shadcn/ui's Tool and Confirmation recipes (MIT).

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import { useReducedMotion } from "@keystoneui/react/hooks";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@keystoneui/react/item";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  type TraceStatus,
  TraceTitle,
} from "@keystoneui/react/trace";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import { RotateCcwIcon, TerminalIcon } from "lucide-react";
import { type Ref, useEffect, useId, useRef, useState } from "react";

/**
 * A call that waits for approval is not a line: it renders as a
 * `Confirmation` until it is answered, then as an approved or denied call.
 */
type ToolState = "running" | "done" | "error" | "denied";

interface ToolCall {
  command: string;
  id: string;
  /** What the command printed once it is done, or its error once it failed. */
  output?: string;
  state: ToolState;
}

type Decision = "approved" | "denied";

// The fixed run this block plays. Swap it for your agent's tool parts: map
// each part's state to a `ToolState`, as in the docs' states table.
const STATUS = {
  id: "status",
  command: "git status --short",
  output: ` M next.config.ts
 M app/layout.tsx
?? app/(marketing)/pricing/page.tsx`,
};

const BUILD = {
  id: "build",
  command: "pnpm build",
  output: `> acme-web@0.1.0 build
> next build

Error: Cannot find module '.next/server/app/layout.js'
    at Module._resolveFilename (node:internal/modules/cjs/loader:1145:15)

Build failed: a stale cache in .next points at a file that no longer exists.`,
};

const CLEAN = {
  id: "clean",
  command: "rm -rf .next",
  question: "Run rm -rf .next?",
  description:
    "Deletes the build cache in this project. The next build creates it again.",
};

const REBUILD = {
  id: "rebuild",
  command: "pnpm build",
  output: `> acme-web@0.1.0 build
> next build

 ✓ Compiled successfully in 6.1s
 ✓ Generating static pages (14/14)`,
};

const INTRO =
  "The build fails on a stale cache. I need to delete .next and build again.";

const REPLIES: Record<Decision, string> = {
  approved: "Cleared the cache and rebuilt. The build passes now.",
  denied:
    "Okay, I left .next in place. The build keeps failing until that cache is cleared.",
};

/** The step the run waits at for an answer, and the last step of each ending. */
const WAITING = 3;
const LAST: Record<Decision, number> = { approved: 6, denied: 4 };

/** How long each step of the run takes while it plays. */
const STEP_MS = 900;

/** The calls before the question, at `step`. */
function callsBefore(step: number): ToolCall[] {
  const calls: ToolCall[] = [
    { ...STATUS, state: step < 1 ? "running" : "done" },
  ];
  if (step >= 1) {
    calls.push({ ...BUILD, state: step < 2 ? "running" : "error" });
  }
  return calls;
}

/** The calls after the answer, at `step`. */
function callsAfter(step: number, decision: Decision): ToolCall[] {
  if (decision === "denied") {
    return [{ ...CLEAN, state: "denied" }];
  }
  const calls: ToolCall[] = [
    { ...CLEAN, state: step < 5 ? "running" : "done" },
  ];
  if (step >= 5) {
    calls.push({ ...REBUILD, state: step < 6 ? "running" : "done" });
  }
  return calls;
}

const STATUS_OF: Record<ToolState, TraceStatus | undefined> = {
  running: "running",
  done: undefined,
  error: "error",
  denied: undefined,
};

const TITLE_VERB: Record<ToolState, string> = {
  running: "Running",
  done: "Ran",
  error: "Failed to run",
  denied: "Denied",
};

/**
 * One tool call. A call with output expands to show it; a failed call starts
 * open. The line keeps the same element from running to done, so focus on it
 * survives the change.
 */
export function ToolLine({
  call,
  lineRef,
}: {
  call: ToolCall;
  lineRef?: Ref<HTMLSpanElement>;
}) {
  const { state } = call;
  const line = (
    <TraceLine
      className={
        lineRef
          ? "rounded-sm focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
          : undefined
      }
      ref={lineRef}
      status={STATUS_OF[state]}
      tabIndex={lineRef ? -1 : undefined}
    >
      <TraceIcon>
        <TerminalIcon />
      </TraceIcon>
      <TraceTitle>
        {TITLE_VERB[state]} {call.command}
      </TraceTitle>
    </TraceLine>
  );

  if (!(call.output && (state === "done" || state === "error"))) {
    return line;
  }

  return (
    <TraceCollapsible defaultOpen={state === "error"}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock
          code={call.output}
          size="sm"
          variant={state === "error" ? "destructive" : "default"}
          wrap
        >
          <CodeBlockContent className="max-h-64" />
        </CodeBlock>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A pending approval. It is a question for the reader, not a step the agent
 * took, so it sits outside the Trace. It says what will run, then offers Deny
 * and Approve, with the primary action last.
 */
export function Confirmation({
  onAnswer,
  request = CLEAN,
}: {
  onAnswer: (decision: Decision) => void;
  /** The command waiting for approval, the question and what it does. */
  request?: { command: string; description: string; question: string };
}) {
  const titleId = useId();
  const descriptionId = useId();
  const lines = useHighlightedCode(request.command, "bash");

  return (
    <Item
      aria-describedby={descriptionId}
      aria-labelledby={titleId}
      role="group"
      size="sm"
      variant="outline"
    >
      <ItemMedia variant="icon">
        <TerminalIcon />
      </ItemMedia>
      <ItemContent>
        <ItemTitle id={titleId}>{request.question}</ItemTitle>
        <ItemDescription id={descriptionId}>
          {request.description}
        </ItemDescription>
      </ItemContent>
      {/* The command wraps, so all of it is in view before the reader
          approves: nothing runs past the edge of a scroll. */}
      <CodeBlock className="basis-full" code={request.command} size="sm" wrap>
        <CodeBlockContent lines={lines} />
      </CodeBlock>
      <ItemActions className="basis-full flex-wrap justify-end">
        <Button onClick={() => onAnswer("denied")} size="sm" variant="outline">
          Deny
        </Button>
        <Button onClick={() => onAnswer("approved")} size="sm">
          Approve
        </Button>
      </ItemActions>
    </Item>
  );
}

/**
 * An agent's tool calls, from input to output: a call that ran, one that
 * failed, and one that waits for approval before it runs. The run loads at
 * the question. With `animate`, it plays from the first call instead, one
 * step at a time, or shows the question at once under reduced motion.
 */
function ToolCalls({ animate = false }: { animate?: boolean }) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(animate ? 0 : WAITING);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const outcomeRef = useRef<HTMLSpanElement>(null);
  const last = decision ? LAST[decision] : WAITING;

  useEffect(() => {
    if (step >= last) {
      return;
    }
    // Under reduced motion the run skips to where it next stops.
    if (reducedMotion) {
      setStep(last);
      return;
    }
    const timeout = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timeout);
  }, [last, reducedMotion, step]);

  // The buttons unmount with the question, so focus moves to the call's line.
  useEffect(() => {
    if (decision) {
      outcomeRef.current?.focus();
    }
  }, [decision]);

  const answer = (next: Decision) => {
    setDecision(next);
    setStep(WAITING + 1);
    setAnnouncement(
      next === "approved"
        ? `Approved. Running ${CLEAN.command}.`
        : `Denied. ${CLEAN.command} did not run.`
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Trace>
        {callsBefore(step).map((call) => (
          <ToolLine call={call} key={call.id} />
        ))}
      </Trace>
      {step >= WAITING && <p>{INTRO}</p>}
      {step >= WAITING && !decision && <Confirmation onAnswer={answer} />}
      {decision !== null && (
        <Trace>
          {callsAfter(step, decision).map((call) => (
            <ToolLine
              call={call}
              key={call.id}
              lineRef={call.id === CLEAN.id ? outcomeRef : undefined}
            />
          ))}
        </Trace>
      )}
      {decision !== null && step >= LAST[decision] && (
        <p>{REPLIES[decision]}</p>
      )}
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}

export default function Tool01() {
  // The preview puts the calls in a chat turn; Replay plays the run again.
  // Replay sits above the turn, so the run growing below never moves it.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-4 sm:p-6">
      <Button
        className="self-start"
        onClick={() => setRun(run + 1)}
        size="sm"
        variant="outline"
      >
        <RotateCcwIcon aria-hidden="true" />
        Replay
      </Button>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>The build is broken. Can you fix it?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <ToolCalls animate={run > 0} key={run} />
        </MessageContent>
      </Message>
    </div>
  );
}
