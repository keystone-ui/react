"use client";

// Adapted from shadcn/ui's Terminal recipe (MIT).

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { CodeBlock, CodeBlockContent } from "@keystoneui/react/code-block";
import { stripAnsi } from "@keystoneui/react/code-highlight";
import { useReducedMotion } from "@keystoneui/react/hooks";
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
import { useEffect, useState } from "react";

// Terminal colors. Each line opens and resets its own, because the "ansi"
// highlighter colors every line on its own.
const green = (text: string) => `\u001b[32m${text}\u001b[39m`;
const red = (text: string) => `\u001b[31m${text}\u001b[39m`;
const yellow = (text: string) => `\u001b[33m${text}\u001b[39m`;
const bold = (text: string) => `\u001b[1m${text}\u001b[22m`;
// Gray (90), not dim (2): dim text renders at half opacity, below the 4.5:1
// contrast that body text needs.
const gray = (text: string) => `\u001b[90m${text}\u001b[39m`;
const underline = (text: string) => `\u001b[4m${text}\u001b[24m`;

interface Command {
  command: string;
  /** The code the command exits with. Anything but 0 is a failure. */
  exitCode: number;
  id: string;
  /** What the command prints, one line at a time, with its color codes. */
  output: string[];
}

// The fixed run this block plays. In an app, the output streams from the tool
// as it runs; see the docs for streaming it with the AI SDK.
const COMMANDS: Command[] = [
  {
    id: "test",
    command: "pnpm test",
    exitCode: 0,
    output: [
      gray("> acme-web@0.1.0 test"),
      gray("> vitest run"),
      "",
      ` ${green("✓")} src/cart.test.ts ${gray("(6 tests) 41ms")}`,
      ` ${green("✓")} src/checkout.test.ts ${gray("(9 tests) 212ms")}`,
      ` ${green("✓")} src/format-price.test.ts ${gray("(4 tests) 8ms")}`,
      "",
      ` ${gray("Test Files")}  ${green(bold("3 passed"))} ${gray("(3)")}`,
      `      ${gray("Tests")}  ${green(bold("19 passed"))} ${gray("(19)")}`,
      `   ${gray("Duration")}  1.32s`,
    ],
  },
  {
    id: "lint",
    command: "pnpm lint",
    exitCode: 1,
    output: [
      gray("> acme-web@0.1.0 lint"),
      gray("> eslint ."),
      "",
      underline("app/api/chat/route.ts"),
      `  ${gray("14:7")}  ${red("error")}    'model' is assigned a value but never used  ${gray("no-unused-vars")}`,
      "",
      underline("components/chat.tsx"),
      `  ${gray("42:5")}  ${yellow("warning")}  React Hook useEffect has a missing dependency: 'messages'  ${gray("react-hooks/exhaustive-deps")}`,
      "",
      red(bold("✖ 2 problems (1 error, 1 warning)")),
      "",
      `${red("ELIFECYCLE")} Command failed with exit code 1.`,
    ],
  },
];

const REPLY =
  "Tests pass. Lint found an unused variable in route.ts and a missing dependency in chat.tsx. Do you want me to fix both?";

/**
 * The steps the commands take, in order. A command takes one step to start
 * and one per line of output, and exits on the step the next one starts.
 */
const stepsFor = (commands: Command[]) =>
  commands.reduce((steps, command) => steps + command.output.length + 1, 0);

/** The step each command starts at. */
const STARTS = COMMANDS.map((_, index) => stepsFor(COMMANDS.slice(0, index)));
/** The step the run ends at. */
const LAST = stepsFor(COMMANDS);

/** How long each line of output takes to arrive while the run plays. */
const STEP_MS = 140;

/**
 * One command. A running command is a collapsible row from its first frame,
 * and it opens when the first output arrives, so the output is visible while
 * it streams and the row itself never changes under the reader. A command
 * that failed stays open. Once the reader opens or closes the row, their
 * choice wins.
 */
export function CommandRow({
  command,
  revealed,
  running,
}: {
  command: Command;
  /** How many lines of output have arrived. */
  revealed: number;
  running: boolean;
}) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const failed = !running && command.exitCode !== 0;
  const output = command.output.slice(0, revealed).join("\n");
  // Until Shiki loads, the hook returns the plain lines, escape codes and all.
  const lines = useHighlightedCode(output, "ansi").map((line) =>
    typeof line === "string" ? stripAnsi(line) : line
  );

  let title = `Ran ${command.command}`;
  let status: TraceStatus | undefined;
  if (running) {
    title = `Running ${command.command}`;
    status = "running";
  } else if (failed) {
    title = `${command.command} exited with code ${command.exitCode}`;
    status = "error";
  }

  const row = (
    <TraceLine status={status}>
      <TraceIcon>
        <TerminalIcon />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
    </TraceLine>
  );

  // A command that finished without printing anything has nothing to open
  // on. One still running may print yet, so it keeps the collapsible row it
  // will need: turning a plain line into one when the first line arrives
  // would move the title under the reader.
  if (!(output || running)) {
    return row;
  }

  return (
    <TraceCollapsible
      onOpenChange={setOpen}
      open={open ?? (running ? revealed > 0 : failed)}
    >
      <TraceCollapsibleTrigger>{row}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        {/* `code` is what a copy would take, so it drops the color codes. */}
        {output ? (
          <CodeBlock code={stripAnsi(output)} size="sm" wrap>
            <CodeBlockContent className="max-h-64" lines={lines} />
          </CodeBlock>
        ) : null}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * Commands an agent runs, with their output streaming in as it arrives. The
 * run loads finished. With `animate`, it plays from the first command
 * instead, a line at a time, or shows the finished run at once under reduced
 * motion.
 */
function TerminalCommands({ animate = false }: { animate?: boolean }) {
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
        {COMMANDS.map((command, index) => {
          const elapsed = step - STARTS[index];
          if (elapsed < 0) {
            return null;
          }
          return (
            <CommandRow
              command={command}
              key={command.id}
              revealed={Math.min(elapsed, command.output.length)}
              running={elapsed <= command.output.length}
            />
          );
        })}
      </Trace>
      {step >= LAST && <p>{REPLY}</p>}
    </div>
  );
}

export default function Terminal01() {
  // The preview puts the commands in a chat turn; Replay plays the run again.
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
            <BubbleContent>Run the tests and the linter.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <TerminalCommands animate={run > 0} key={run} />
        </MessageContent>
      </Message>
    </div>
  );
}
