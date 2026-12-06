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

// "at name (file:line:column)", or "at file:line:column" for an anonymous
// function, either one after "async ". A runtime frame such as
// "at async Promise.all (index 0)" has no location and matches neither.
const FRAME = /^at (?:async )?(?:(.+) \((.+):(\d+):(\d+)\)|(.+):(\d+):(\d+))$/;

// The error's class before its colon, as in "TypeError: …" or Node's
// "Error [ERR_MODULE_NOT_FOUND]: …". A bare message has none.
const ERROR_NAME = /^([A-Za-z_$][\w$]*)(?: \[\w+\])?:/;

interface Frame {
  column?: number;
  file?: string;
  /**
   * A frame from a dependency or the runtime, or one with no location: not
   * your own code.
   */
  internal: boolean;
  line?: number;
  /** The function's name. An anonymous function has none. */
  name?: string;
  text: string;
}

function parseFrame(text: string): Frame {
  const match = FRAME.exec(text);
  const file = match?.[2] ?? match?.[5];
  return {
    text,
    name: match?.[1],
    file,
    line: match ? Number(match[3] ?? match[6]) : undefined,
    column: match ? Number(match[4] ?? match[7]) : undefined,
    internal:
      !file || file.includes("node_modules") || file.startsWith("node:"),
  };
}

/**
 * The error message and the frames under it. The message runs until the
 * first "at" line, so a message that spans lines stays whole.
 */
function parseStack(stack: string) {
  const lines = stack.split("\n");
  const first = lines.findIndex((line) => line.trim().startsWith("at "));
  const end = first === -1 ? lines.length : first;
  return {
    message: lines.slice(0, end).join("\n").trim(),
    frames: lines
      .slice(end)
      .map((line) => line.trim())
      .filter(Boolean)
      .map(parseFrame),
  };
}

/**
 * A key for each frame that stays unique when recursion repeats a frame
 * word for word.
 */
function frameKeys(frames: Frame[]) {
  const seen = new Map<string, number>();
  return frames.map((frame) => {
    const count = seen.get(frame.text) ?? 0;
    seen.set(frame.text, count + 1);
    return count === 0 ? frame.text : `${frame.text} (${count + 1})`;
  });
}

/** A location longer than this may not fit a row, so it is cut in the middle. */
const LONG_PATH = 32;

/** How much of a long location's end stays in view: its file, line, column. */
const PATH_TAIL = 16;

/**
 * Where a frame is. A long path gives way from its middle, keeping the end
 * of its file name, the line and the column in view; the row's description
 * carries the whole location as its title.
 */
function LocationText({ location }: { location: string }) {
  const chars = Array.from(location);
  if (chars.length <= LONG_PATH) {
    return location;
  }
  // The start gives way first, down to room for its ellipsis (1em).
  return (
    <span className="flex min-w-0" dir="auto">
      <span className="min-w-[min(1em,100%)] truncate whitespace-pre">
        {chars.slice(0, -PATH_TAIL).join("")}
      </span>
      <span className="max-w-[max(0px,calc(100%-1em))] shrink-0 truncate whitespace-pre">
        {chars.slice(-PATH_TAIL).join("")}
      </span>
    </span>
  );
}

/**
 * A frame in your own code. It opens on the source around the line, with the
 * line highlighted. The top frame of your own code starts open; when it is
 * also the top of the stack, it threw, and reads as the error.
 */
function FrameRow({
  frame,
  open,
  threw,
}: {
  frame: Frame;
  open: boolean;
  threw: boolean;
}) {
  const location = `${frame.file}:${frame.line}`;
  const full = `${location}:${frame.column}`;
  const snippet = SOURCES[location];
  const lines = useHighlightedCode(snippet?.source ?? "", "ts");
  const name = frame.name ?? "an anonymous function";
  const title = threw ? `Threw in ${name}` : `Called from ${name}`;
  const line = (
    <TraceLine status={threw ? "error" : undefined}>
      <TraceIcon>
        <FileCodeIcon />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
      <TraceDescription
        className={Array.from(full).length > LONG_PATH ? "flex" : undefined}
        title={full}
      >
        <LocationText location={full} />
      </TraceDescription>
    </TraceLine>
  );

  if (!(snippet && frame.line)) {
    return line;
  }

  return (
    <TraceCollapsible defaultOpen={open}>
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
  const { message, frames } = parseStack(stack);
  const keys = frameKeys(frames);
  const own = frames.flatMap((frame, index) =>
    frame.internal ? [] : [{ frame, key: keys[index] }]
  );
  const internalFrames = frames.filter((frame) => frame.internal);
  const errorName = ERROR_NAME.exec(message)?.[1];

  return (
    <TraceCollapsible defaultOpen>
      <TraceCollapsibleTrigger>
        <TraceLine status="error">
          <TraceIcon>
            <TerminalIcon />
          </TraceIcon>
          <TraceTitle>Failed to run {command}</TraceTitle>
          {errorName ? <TraceDescription>{errorName}</TraceDescription> : null}
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="flex flex-col gap-2">
        {/* The title truncates, so the full error leads the detail, every
            line of it, with a long path or URL broken to fit. */}
        <div className="flex items-start gap-2">
          <p className="wrap-anywhere min-w-0 flex-1 whitespace-pre-wrap py-0.5 font-mono text-destructive text-xs">
            {message}
          </p>
          <CopyButton
            aria-label="Copy stack trace"
            size="icon-xs"
            value={stack}
            variant="ghost"
          />
        </div>
        <Trace>
          {own.map(({ frame, key }, index) => (
            <FrameRow
              frame={frame}
              key={key}
              open={index === 0}
              threw={frame === frames[0]}
            />
          ))}
          {internalFrames.length > 0 && (
            <TraceCollapsible>
              <TraceCollapsibleTrigger>
                <TraceLine>
                  <TraceIcon>
                    <LayersIcon />
                  </TraceIcon>
                  <TraceTitle>
                    {internalFrames.length === 1
                      ? "1 framework frame"
                      : `${internalFrames.length} framework frames`}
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
            <BubbleContent>Reset the database and seed it.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <StackTrace animate={run > 0} key={run} />
        </MessageContent>
      </Message>
    </div>
  );
}
