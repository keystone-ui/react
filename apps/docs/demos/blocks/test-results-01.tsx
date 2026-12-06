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

// The copy is English, so counts are too: "1,284 passed" everywhere.
const countFormat = new Intl.NumberFormat("en");

/** "6 passed, 1 failed, 1 skipped", leaving out the zeros. */
function formatCounts({ passed, failed, skipped }: ReturnType<typeof count>) {
  return (
    [
      passed > 0 && `${countFormat.format(passed)} passed`,
      failed > 0 && `${countFormat.format(failed)} failed`,
      skipped > 0 && `${countFormat.format(skipped)} skipped`,
    ]
      .filter(Boolean)
      .join(", ") || "No tests"
  );
}

/** "Ran 8 tests, 6 passed, 1 failed, 1 skipped", or "Ran no tests". */
function formatSummary(summary: ReturnType<typeof count>) {
  if (summary.total === 0) {
    return "Ran no tests";
  }
  const tests = summary.total === 1 ? "test" : "tests";
  return `Ran ${countFormat.format(summary.total)} ${tests}, ${formatCounts(summary)}`;
}

/**
 * A key for each item that stays unique when two share a name, as the same
 * test file run by two projects, or a test name used in two describe blocks.
 */
function uniqueKeys(names: string[]) {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const times = seen.get(name) ?? 0;
    seen.set(name, times + 1);
    return times === 0 ? name : `${name} (${times + 1})`;
  });
}

/** A path longer than this may not fit a row, so it is cut in the middle. */
const LONG_PATH = 32;

/** How much of a long path's end stays in view: up to its file name. */
const PATH_TAIL = 16;

/**
 * A test file's path. A long one gives way from its middle, keeping the end
 * of its file name in view, the part that tells two files apart.
 */
function SuiteTitle({ file }: { file: string }) {
  const chars = Array.from(file);
  if (chars.length <= LONG_PATH) {
    return <TraceTitle>{file}</TraceTitle>;
  }
  const slash = file.lastIndexOf("/");
  const name = slash >= 0 ? Array.from(file.slice(slash)).length : PATH_TAIL;
  const tail = Math.min(name, PATH_TAIL);
  // The start gives way first, down to room for its ellipsis (1em).
  return (
    <TraceTitle className="flex" title={file}>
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

/**
 * A failure: the assertion, every line of it, then the test's source with the
 * failing line. Without source, the failure still names where it failed.
 */
function FailureDetail({ failure, file }: { failure: Failure; file: string }) {
  const lines = useHighlightedCode(failure.source, "ts");
  const location = `${file}:${failure.line}:${failure.column}`;

  return (
    <div className="flex flex-col gap-2">
      <p className="wrap-anywhere whitespace-pre-wrap font-mono text-destructive text-xs">
        {failure.message}
      </p>
      {failure.source ? null : (
        <p className="wrap-anywhere font-mono text-muted-foreground text-xs">
          {location}
        </p>
      )}
      {failure.source ? (
        <CodeBlock
          code={failure.source}
          highlightLines={[failure.line]}
          lineNumbers
          size="sm"
          startLine={failure.startLine}
        >
          <CodeBlockHeader>
            <CodeBlockTitle>{location}</CodeBlockTitle>
          </CodeBlockHeader>
          <CodeBlockContent lines={lines} />
        </CodeBlock>
      ) : null}
    </div>
  );
}

/**
 * One test. A failed test expands to its failure and starts open; one the
 * reporter gave no detail for still reads as failed.
 */
function TestRow({ file, test }: { file: string; test: Test }) {
  if (test.status === "failed" && !test.failure) {
    return (
      <TraceLine status="error">
        <TraceIcon>
          <XIcon />
        </TraceIcon>
        <TraceTitle>Failed {test.name}</TraceTitle>
      </TraceLine>
    );
  }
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
  const suiteKeys = uniqueKeys(suites.map((suite) => suite.file));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Trace>
        <TraceCollapsible defaultOpen={summary.failed > 0}>
          <TraceCollapsibleTrigger>
            <TraceLine status={summary.failed > 0 ? "error" : undefined}>
              <TraceIcon>
                <FlaskConicalIcon />
              </TraceIcon>
              <TraceTitle>{formatSummary(summary)}</TraceTitle>
              <TraceDescription>{duration}</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              {suites.map((suite, index) => {
                const counts = count(suite.tests);
                const testKeys = uniqueKeys(
                  suite.tests.map((test) => test.name)
                );
                return (
                  <TraceCollapsible
                    defaultOpen={counts.failed > 0}
                    key={suiteKeys[index]}
                  >
                    <TraceCollapsibleTrigger>
                      <TraceLine
                        status={counts.failed > 0 ? "error" : undefined}
                      >
                        <TraceIcon>
                          <FileCodeIcon />
                        </TraceIcon>
                        <SuiteTitle file={suite.file} />
                        {/* The file names the row, so the counts give way
                            first, past half the row. */}
                        <TraceDescription className="max-w-1/2 shrink">
                          {formatCounts(counts)}
                        </TraceDescription>
                      </TraceLine>
                    </TraceCollapsibleTrigger>
                    <TraceCollapsibleContent>
                      <Trace>
                        {suite.tests.map((test, testIndex) => (
                          <TestRow
                            file={suite.file}
                            key={testKeys[testIndex]}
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

export default function TestResults01({
  command,
  duration,
  suites,
}: {
  command?: string;
  duration?: string;
  suites?: Suite[];
} = {}) {
  // The preview puts the run in a chat turn; Replay plays it again. Replay
  // sits above the turn, so the run growing below never moves it.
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
            <BubbleContent>Run the checkout tests.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <TestResults
            animate={run > 0}
            command={command}
            duration={duration}
            key={run}
            suites={suites}
          />
        </MessageContent>
      </Message>
    </div>
  );
}
