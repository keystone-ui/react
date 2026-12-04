"use client";

// Adapted from shadcn/ui's Test Results recipe (MIT).

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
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
  CheckIcon,
  CircleDashedIcon,
  FileCodeIcon,
  FlaskConicalIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

interface Failure {
  /** The column the assertion failed at. */
  column: number;
  /** The line the assertion failed on, counted in the whole file. */
  line: number;
  /** What the assertion expected and what it received. */
  message: string;
  /** The test's source around the failing line. */
  source: string;
  /** The line number of the first line of `source`. */
  startLine: number;
}

interface Test {
  failure?: Failure;
  name: string;
  status: "passed" | "failed" | "skipped";
}

interface Suite {
  file: string;
  tests: Test[];
}

// The fixed run this block shows. In an app, these come from the test tool's
// output, such as Vitest's JSON reporter.
const COMMAND = "pnpm test checkout";
const DURATION = "1.4s";
const SUITES: Suite[] = [
  {
    file: "src/cart.test.ts",
    tests: [
      { name: "adds an item", status: "passed" },
      { name: "removes an item", status: "passed" },
      { name: "applies a discount code", status: "passed" },
    ],
  },
  {
    file: "src/payment.test.ts",
    tests: [
      { name: "charges the saved card", status: "passed" },
      {
        name: "retries a declined card",
        status: "failed",
        failure: {
          message: "AssertionError: expected 1 to be 2 // Object.is equality",
          line: 58,
          column: 30,
          startLine: 52,
          source: `  it("retries a declined card", async () => {
    const gateway = mockGateway({ declines: 1 });
    const client = createPaymentClient({ gateway });

    await client.charge(order);

    expect(gateway.attempts).toBe(2);
  });`,
        },
      },
      { name: "refunds a partial payment", status: "skipped" },
    ],
  },
  {
    file: "src/shipping.test.ts",
    tests: [
      { name: "quotes standard delivery", status: "passed" },
      { name: "quotes express delivery", status: "passed" },
    ],
  },
];

const REPLY =
  "One test failed. The payment client does not retry a declined card, so the second charge attempt never happens.";

/** How long the run takes while it plays. */
const RUN_MS = 1500;

function count(tests: Test[]) {
  return {
    total: tests.length,
    passed: tests.filter((test) => test.status === "passed").length,
    failed: tests.filter((test) => test.status === "failed").length,
    skipped: tests.filter((test) => test.status === "skipped").length,
  };
}

/** "6 passed, 1 failed, 1 skipped", leaving out the zeros. */
function formatCounts({ passed, failed, skipped }: ReturnType<typeof count>) {
  return [
    passed > 0 && `${passed} passed`,
    failed > 0 && `${failed} failed`,
    skipped > 0 && `${skipped} skipped`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** A failure: the assertion, then the test's source with the failing line. */
function FailureDetail({ failure, file }: { failure: Failure; file: string }) {
  const lines = useHighlightedCode(failure.source, "ts");

  return (
    <div className="flex flex-col gap-2">
      <p className="font-mono text-destructive text-xs">{failure.message}</p>
      <CodeBlock
        code={failure.source}
        highlightLines={[failure.line]}
        lineNumbers
        size="sm"
        startLine={failure.startLine}
      >
        <CodeBlockHeader>
          <CodeBlockTitle>
            {file}:{failure.line}:{failure.column}
          </CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockContent lines={lines} />
      </CodeBlock>
    </div>
  );
}

/** One test. A failed test expands to its failure and starts open. */
function TestRow({ file, test }: { file: string; test: Test }) {
  if (test.status === "failed" && test.failure) {
    return (
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status="error">
            <TraceIcon>
              <XIcon />
            </TraceIcon>
            <TraceTitle>Failed {test.name}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <FailureDetail failure={test.failure} file={file} />
        </TraceCollapsibleContent>
      </TraceCollapsible>
    );
  }

  const skipped = test.status === "skipped";
  return (
    <TraceLine>
      <TraceIcon
        className={skipped ? undefined : "text-(--success-text,var(--success))"}
      >
        {skipped ? <CircleDashedIcon /> : <CheckIcon />}
      </TraceIcon>
      <TraceTitle>
        {skipped ? "Skipped" : "Passed"} {test.name}
      </TraceTitle>
    </TraceLine>
  );
}

/**
 * A test run an agent started. The summary counts what passed and failed;
 * it opens on the suites, and the suites with a failure open on their tests.
 * The run loads finished. With `animate`, it shows the run in progress
 * first, or finishes at once under reduced motion.
 */
function TestResults({
  animate = false,
  command = COMMAND,
  duration = DURATION,
  suites = SUITES,
}: {
  animate?: boolean;
  /** The command the agent ran. */
  command?: string;
  /** How long the run took, formatted. */
  duration?: string;
  /** The test files and their tests, as your test tool reports them. */
  suites?: Suite[];
}) {
  const reducedMotion = useReducedMotion();
  const [running, setRunning] = useState(animate);

  useEffect(() => {
    if (!running) {
      return;
    }
    if (reducedMotion) {
      setRunning(false);
      return;
    }
    const timeout = setTimeout(() => setRunning(false), RUN_MS);
    return () => clearTimeout(timeout);
  }, [reducedMotion, running]);

  if (running) {
    return (
      <Trace>
        <TraceLine status="running">
          <TraceIcon>
            <FlaskConicalIcon />
          </TraceIcon>
          <TraceTitle>Running {command}</TraceTitle>
        </TraceLine>
      </Trace>
    );
  }

  const summary = count(suites.flatMap((suite) => suite.tests));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Trace>
        <TraceCollapsible defaultOpen={summary.failed > 0}>
          <TraceCollapsibleTrigger>
            <TraceLine status={summary.failed > 0 ? "error" : undefined}>
              <TraceIcon>
                <FlaskConicalIcon />
              </TraceIcon>
              <TraceTitle>
                Ran {summary.total} tests, {formatCounts(summary)}
              </TraceTitle>
              <TraceDescription>{duration}</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              {suites.map((suite) => {
                const counts = count(suite.tests);
                return (
                  <TraceCollapsible
                    defaultOpen={counts.failed > 0}
                    key={suite.file}
                  >
                    <TraceCollapsibleTrigger>
                      <TraceLine
                        status={counts.failed > 0 ? "error" : undefined}
                      >
                        <TraceIcon>
                          <FileCodeIcon />
                        </TraceIcon>
                        <TraceTitle>{suite.file}</TraceTitle>
                        <TraceDescription>
                          {formatCounts(counts)}
                        </TraceDescription>
                      </TraceLine>
                    </TraceCollapsibleTrigger>
                    <TraceCollapsibleContent>
                      <Trace>
                        {suite.tests.map((test) => (
                          <TestRow
                            file={suite.file}
                            key={test.name}
                            test={test}
                          />
                        ))}
                      </Trace>
                    </TraceCollapsibleContent>
                  </TraceCollapsible>
                );
              })}
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
      <p>{REPLY}</p>
    </div>
  );
}

export default function TestResults01() {
  // The preview puts the run in a chat turn; Replay plays it again.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Run the checkout tests.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <TestResults animate={run > 0} key={run} />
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
