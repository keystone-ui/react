"use client";

// Adapted from shadcn/ui's Stack Trace recipe (MIT).

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import { CopyButton } from "@keystoneui/react/copy-button";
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
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import {
  FileCodeIcon,
  LayersIcon,
  RotateCcwIcon,
  TerminalIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

// The fixed run this block plays. In an app, a tool that throws ends as
// `output-error`, and its error text carries the stack when the server sends
// `error.stack` (only do that in development: it shows your file paths).
const MIGRATE = {
  command: "pnpm prisma migrate reset --skip-seed",
  output: `Database reset successful

The following migrations have been applied:

migrations/
  └─ 20261112_init/
  └─ 20261120_add_profiles/`,
};

const SEED = {
  command: "pnpm prisma db seed",
  stack: `TypeError: Cannot read properties of undefined (reading 'email')
    at seedUsers (prisma/seed.ts:27:31)
    at main (prisma/seed.ts:51:9)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)
    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)
    at Module.load (node:internal/modules/cjs/loader:1289:32)
    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)`,
};

/**
 * Source around the frames in your own code, keyed by `file:line`. In an app,
 * read it from your editor integration or a source map; frames without
 * source still show their location.
 */
const SOURCES: Record<string, { source: string; startLine: number }> = {
  "prisma/seed.ts:27": {
    startLine: 22,
    source: `async function seedUsers(fixtures: UserFixture[]) {
  for (const fixture of fixtures) {
    await prisma.user.create({
      data: {
        name: fixture.name,
        email: fixture.profile.email,
      },
    });
  }
}`,
  },
  "prisma/seed.ts:51": {
    startLine: 48,
    source: `async function main() {
  const fixtures = await loadFixtures("prisma/fixtures/users.json");

  await seedUsers(fixtures);
  await seedProjects(fixtures);
}`,
  },
};

const REPLY =
  "The migrations ran, but the seed failed in seedUsers. One fixture has no profile, so profile.email is undefined.";

/** How long each step of the run takes while it plays. */
const STEP_MS = 900;
const LAST = 2;

const FRAME = /^at (.+) \((.+):(\d+):(\d+)\)$/;

interface Frame {
  column?: string;
  file?: string;
  /** A frame from a dependency or the runtime, not your own code. */
  internal: boolean;
  line?: number;
  name?: string;
  text: string;
}

function parseFrame(text: string): Frame {
  const match = FRAME.exec(text);
  return {
    text,
    name: match?.[1],
    file: match?.[2],
    line: match ? Number(match[3]) : undefined,
    column: match?.[4],
    internal: text.includes("node_modules") || text.includes("node:"),
  };
}

/**
 * A frame in your own code. It opens on the source around the line, with the
 * line highlighted. The frame that threw comes first, starts open and reads
 * as the error.
 */
function FrameRow({ frame, threw }: { frame: Frame; threw: boolean }) {
  const location = `${frame.file}:${frame.line}`;
  const snippet = SOURCES[location];
  const lines = useHighlightedCode(snippet?.source ?? "", "ts");
  const title = threw ? `Threw in ${frame.name}` : `Called from ${frame.name}`;
  const line = (
    <TraceLine status={threw ? "error" : undefined}>
      <TraceIcon>
        <FileCodeIcon />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
      <TraceDescription>
        {location}:{frame.column}
      </TraceDescription>
    </TraceLine>
  );

  if (!(snippet && frame.line)) {
    return line;
  }

  return (
    <TraceCollapsible defaultOpen={threw}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <CodeBlock
          code={snippet.source}
          highlightLines={[frame.line]}
          lineNumbers
          size="sm"
          startLine={snippet.startLine}
        >
          <CodeBlockContent lines={lines} />
        </CodeBlock>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A failed call: the full error, your own frames as rows that open on their
 * source, and the framework frames folded into one row.
 */
export function FailedCall({
  command,
  stack,
}: {
  command: string;
  stack: string;
}) {
  const [error, ...rest] = stack.split("\n").map((line) => line.trim());
  const frames = rest.map(parseFrame);
  const ownFrames = frames.filter((frame) => !frame.internal);
  const internalFrames = frames.filter((frame) => frame.internal);
  const [errorName] = error.split(":");

  return (
    <TraceCollapsible defaultOpen>
      <TraceCollapsibleTrigger>
        <TraceLine status="error">
          <TraceIcon>
            <TerminalIcon />
          </TraceIcon>
          <TraceTitle>Failed to run {command}</TraceTitle>
          <TraceDescription>{errorName}</TraceDescription>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="flex flex-col gap-2">
        {/* The title truncates, so the full error leads the detail. */}
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 py-0.5 font-mono text-destructive text-xs">
            {error}
          </p>
          <CopyButton
            aria-label="Copy stack trace"
            size="icon-xs"
            value={stack}
            variant="ghost"
          />
        </div>
        <Trace>
          {ownFrames.map((frame, index) => (
            <FrameRow frame={frame} key={frame.text} threw={index === 0} />
          ))}
          {internalFrames.length > 0 && (
            <TraceCollapsible>
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceIcon>
                    <LayersIcon />
                  </TraceIcon>
                  <TraceTitle>
                    {internalFrames.length} framework frames
                  </TraceTitle>
                </TraceLine>
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent>
                <CodeBlock
                  code={internalFrames.map((frame) => frame.text).join("\n")}
                  size="sm"
                >
                  <CodeBlockContent />
                </CodeBlock>
              </TraceCollapsibleContent>
            </TraceCollapsible>
          )}
        </Trace>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A failed tool call with its stack trace, after a call that ran. The run
 * loads finished. With `animate`, it plays from the first call instead, or
 * shows the finished run at once under reduced motion.
 */
function StackTrace({ animate = false }: { animate?: boolean }) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(animate ? 0 : LAST);

  useEffect(() => {
    if (step >= LAST) {
      return;
    }
    if (reducedMotion) {
      setStep(LAST);
      return;
    }
    const timeout = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(timeout);
  }, [reducedMotion, step]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Trace>
        {step < 1 ? (
          <TraceLine status="running">
            <TraceIcon>
              <TerminalIcon />
            </TraceIcon>
            <TraceTitle>Running {MIGRATE.command}</TraceTitle>
          </TraceLine>
        ) : (
          <TraceCollapsible>
            <TraceCollapsibleTrigger>
              <TraceLine>
                <TraceIcon>
                  <TerminalIcon />
                </TraceIcon>
                <TraceTitle>Ran {MIGRATE.command}</TraceTitle>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>
              <CodeBlock code={MIGRATE.output} size="sm" wrap>
                <CodeBlockContent className="max-h-64" />
              </CodeBlock>
            </TraceCollapsibleContent>
          </TraceCollapsible>
        )}
        {step === 1 && (
          <TraceLine status="running">
            <TraceIcon>
              <TerminalIcon />
            </TraceIcon>
            <TraceTitle>Running {SEED.command}</TraceTitle>
          </TraceLine>
        )}
        {step >= LAST && (
          <FailedCall command={SEED.command} stack={SEED.stack} />
        )}
      </Trace>
      {step >= LAST && <p>{REPLY}</p>}
    </div>
  );
}

export default function StackTrace01() {
  // The preview puts the calls in a chat turn; Replay plays the run again.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Reset the database and seed it.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <StackTrace animate={run > 0} key={run} />
        </MessageContent>
      </Message>
      <Button
        className="self-start"
        onClick={() => setRun(run + 1)}
        size="sm"
        variant="outline"
      >
        <RotateCcwIcon aria-hidden="true" />
        Replay
      </Button>
    </div>
  );
}
