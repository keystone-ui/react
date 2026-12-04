import { Trace } from "@keystoneui/react/trace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps, ReactNode } from "react";
import { expect, within } from "storybook/test";
import { FailedCall } from "../../../docs/demos/blocks/stack-trace-01";
import { CommandRow } from "../../../docs/demos/blocks/terminal-01";
import TestResults01 from "../../../docs/demos/blocks/test-results-01";
import { Confirmation, ToolLine } from "../../../docs/demos/blocks/tool-01";
import {
  catchKeyWarnings,
  expectBlockHolds,
  keyWarnings,
  openAllRows,
} from "./ai-blocks";
import { COUNTS, manyItems, URLS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { endIsVisible, scrollsSideways, visibleText } from "./readable";

/**
 * The tool-call AI blocks under worst-case data: stack-trace-01,
 * terminal-01, test-results-01 and tool-01, each rendered from its exported
 * part with every row opened, at 320px, in RTL and at 200% text.
 *
 * What the blocks render, and where it comes from:
 *
 * | Value                 | Source                          | Limit        |
 * | --------------------- | ------------------------------- | ------------ |
 * | command               | the tool call's input           | none found   |
 * | error message         | `error.stack`, first lines      | none found   |
 * | stack frames          | `error.stack`, `at …` lines     | none found   |
 * | output lines          | the command's stdout and stderr | none found   |
 * | exit code             | the process                     | any integer  |
 * | test files and names  | the test reporter               | none found   |
 * | failure message       | the assertion                   | none found   |
 * | approval question     | the agent                       | none found   |
 *
 * The worst case: a Prisma error whose message spans five lines, anonymous,
 * async and constructor frames, a frame repeated by recursion, a library
 * frame on top, monorepo paths, a killed command with escape codes and no
 * output at all, a test file run by two projects, duplicate test names, a
 * failure without detail, and an approval for a command longer than the row.
 */
const meta = {
  title: "Testing/Worst case/Blocks/AI tools",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
  beforeEach: catchKeyWarnings,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Command = ComponentProps<typeof CommandRow>["command"];
// The preview's props default to {}, so ComponentProps includes undefined.
type Suites = NonNullable<
  NonNullable<ComponentProps<typeof TestResults01>>["suites"]
>;

const SEED_FILE =
  "packages/database/src/seed/fixtures/users/create-users-with-profiles.ts";
const DEEP_TEST =
  "packages/ui/src/components/data-table/cells/currency-cell-formatter.test.tsx";
const LONG_COMMAND =
  "pnpm --filter=@acme/storefront-checkout-experience exec prisma db seed --schema=packages/database/prisma/schema.prisma";

function frame(
  children: ReactNode,
  width: FrameWidth = "phone",
  dir?: "rtl",
  textScale?: 1 | 2
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <div className="p-2 text-sm">{children}</div>
    </WorstCaseFrame>
  );
}

/** The three conditions every block runs under, from one render. */
function conditions(make: () => ReactNode) {
  return {
    phone: { render: frame(make()) },
    rtl: { render: frame(make(), "phone", "rtl") },
    largeText: { render: frame(make(), "phone", undefined, 2) },
  };
}

/** Opens every row, then checks the block and its React keys. */
async function expectOpenedHolds(canvasElement: HTMLElement) {
  const root = worstCaseRoot(canvasElement);
  await openAllRows(root);
  await expectBlockHolds(root);
  await expect(keyWarnings).toEqual([]);
  return root;
}

const titlesOf = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-slot="trace-title"]')].map(
    (title) => visibleText(title).replace(/\s+/g, " ").trim()
  );

// ---------------------------------------------------------------------------
// stack-trace-01
// ---------------------------------------------------------------------------

/**
 * A Prisma error: the message spans five lines and holds a path and a URL;
 * the frames are async, anonymous, a constructor and a runtime frame without
 * a location, and recursion repeats the frame that threw.
 */
const PRISMA_STACK = [
  "PrismaClientKnownRequestError: ",
  "Invalid `prisma.user.create()` invocation in",
  `${SEED_FILE}:27:31`,
  "",
  `Unique constraint failed on the fields: (\`email\`). See ${URLS.long}`,
  `    at async seedUsers (${SEED_FILE}:27:31)`,
  `    at seedUsers (${SEED_FILE}:27:31)`,
  "    at async Promise.all (index 0)",
  "    at packages/database/src/seed/index.ts:12:5",
  "    at new UserRepository (packages/database/src/repositories/user-repository.ts:8:11)",
  `    at async seedUsers (${SEED_FILE}:27:31)`,
  "    at Generator.next (<anonymous>)",
  "    at Module._compile (node:internal/modules/cjs/loader:1554:14)",
].join("\n");

/** The runtime threw, so your own top frame only called it. */
const LIBRARY_STACK = [
  "Error: connect ECONNREFUSED 127.0.0.1:5432",
  "    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1611:16)",
  "    at main (prisma/seed.ts:51:9)",
].join("\n");

/** A message and nothing else: no name before a colon, no frames. */
const BARE_STACK = "Seed aborted after 3 retries";

const stackTrace = conditions(() => (
  <Trace>
    <FailedCall command={LONG_COMMAND} stack={PRISMA_STACK} />
    <FailedCall command="pnpm prisma db seed" stack={LIBRARY_STACK} />
    <FailedCall command="pnpm db:seed" stack={BARE_STACK} />
  </Trace>
));

/**
 * Every frame reads as a sentence with no raw values, the whole message
 * shows, the location keeps its file name and line in view, the error name
 * is a name, and only the frame on top of the stack "threw".
 */
export const StackTraceWorstCase: Story = {
  ...stackTrace.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    await expect(titlesOf(root)).toEqual([
      `Failed to run ${LONG_COMMAND}`,
      "Threw in seedUsers",
      "Called from seedUsers",
      "Called from an anonymous function",
      "Called from new UserRepository",
      "Called from seedUsers",
      "3 framework frames",
      "Failed to run pnpm prisma db seed",
      "Called from main",
      "1 framework frame",
      "Failed to run pnpm db:seed",
    ]);

    // The message shows every line, the URL included.
    const message = within(root).getByText(/Unique constraint failed/);
    await expect(message).toHaveTextContent("Invalid `prisma.user.create()`");
    await expect(getComputedStyle(message).whiteSpace).toBe("pre-wrap");

    // The error name is the identifier before the colon, or nothing.
    const names = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="trace-collapsible-trigger"] [data-slot="trace-description"]'
      ),
    ]
      .map((description) => description.title)
      .filter((title) => !title.includes(":"));
    await expect(names).toEqual(["PrismaClientKnownRequestError", "Error"]);

    // Each location keeps its file name, line and column in view.
    const locations = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="trace-description"][title*=".ts:"]'
      ),
    ];
    await expect(locations.length).toBe(6);
    await expect(
      locations
        .filter((location) => !endIsVisible(location))
        .map((location) => location.title)
    ).toEqual([]);
  },
};

export const StackTraceWorstCaseRtl: Story = {
  ...stackTrace.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const StackTraceWorstCaseLargeText: Story = {
  ...stackTrace.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// terminal-01
// ---------------------------------------------------------------------------

const KILLED: Command = {
  id: "killed",
  command: LONG_COMMAND,
  exitCode: 137,
  output: [
    "\u001b[2K\u001b[1G\u001b[36mProgress\u001b[39m: resolved 1284, reused 1280, downloaded 4, added 0\r",
    `\u001b[33mwarn\u001b[39m ${URLS.long}`,
    `${SEED_FILE}${SEED_FILE}`,
    "\u001b[31mthe color is never reset",
    ...manyItems(COUNTS.pageSize * 5, (index) => `seeded user ${index + 1}`),
    "Killed",
  ],
};

/** A check that fails without printing anything. */
const SILENT: Command = {
  id: "silent",
  command: "test -f .env.local",
  exitCode: 1,
  output: [],
};

const terminal = conditions(() => (
  <Trace>
    <CommandRow
      command={KILLED}
      revealed={KILLED.output.length}
      running={false}
    />
    <CommandRow command={SILENT} revealed={0} running={false} />
    <CommandRow command={KILLED} revealed={0} running />
  </Trace>
));

/**
 * A killed command with a long name, escape codes, an unbreakable line and
 * 200 lines of output; a failure that printed nothing; a command still
 * waiting for its first line.
 */
export const TerminalWorstCase: Story = {
  ...terminal.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    await expect(titlesOf(root)).toEqual([
      `${LONG_COMMAND} exited with code 137`,
      "test -f .env.local exited with code 1",
      `Running ${LONG_COMMAND}`,
    ]);
    // Only the command that printed something has a box of output.
    await expect(root.querySelectorAll('[data-slot="code-block"]').length).toBe(
      1
    );
    const output = root.querySelector<HTMLElement>(
      '[data-slot="code-block-content"]'
    );
    await expect(output?.textContent).toContain("seeded user 200");
    await expect(output?.textContent).not.toContain("\u001b");
  },
};

export const TerminalWorstCaseRtl: Story = {
  ...terminal.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const TerminalWorstCaseLargeText: Story = {
  ...terminal.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// test-results-01
// ---------------------------------------------------------------------------

const DIFF = [
  "AssertionError: expected '-1284.5 US$' to be '-US$1,284.50' // Object.is equality",
  "",
  "- Expected",
  "+ Received",
  "",
  "- -US$1,284.50",
  "+ -1284.5 US$",
  "",
  `See ${URLS.long}`,
].join("\n");

const WORST_SUITES: Suites = [
  {
    file: DEEP_TEST,
    tests: [
      {
        name: "CurrencyCell > when the locale is ar-EG > formats negative amounts with the minus sign before the currency symbol",
        status: "passed",
      },
      // Two describe blocks, one test name each.
      { name: "renders", status: "passed" },
      { name: "renders", status: "passed" },
      {
        name: "keeps the value when the currency changes",
        status: "failed",
        // The reporter had no source for the failing line.
        failure: {
          message: DIFF,
          line: 1284,
          column: 7,
          source: "",
          startLine: 1284,
        },
      },
      // The reporter gave no failure detail at all.
      { name: "rounds half to even", status: "failed" },
      { name: "groups digits right to left", status: "skipped" },
    ],
  },
  // The same file, run again by a second Vitest project, failing there with
  // its source.
  {
    file: DEEP_TEST,
    tests: [
      {
        name: "renders",
        status: "failed",
        failure: {
          message: `TypeError: Intl.NumberFormat is not a constructor. See ${URLS.long}`,
          line: 1284,
          column: 7,
          startLine: 1283,
          source: `  it("renders", () => {\n    render(<CurrencyCell value={-1284.5} currency="USD" locale="ar-EG" />);\n  });`,
        },
      },
    ],
  },
  { file: "src/empty.test.ts", tests: [] },
];

const testResults = conditions(() => (
  <TestResults01
    command={LONG_COMMAND}
    duration="1h 2m 3.456s"
    suites={WORST_SUITES}
  />
));

/**
 * Duplicate names, the same file twice, an empty file, a failure without
 * source and one without detail. The summary and counts read as sentences,
 * the failure shows every line, a failed test never reads as passed, and
 * each test file keeps its name in view.
 */
export const TestResultsWorstCase: Story = {
  ...testResults.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    await expect(titlesOf(root)).toEqual([
      "Ran 7 tests, 3 passed, 3 failed, 1 skipped",
      DEEP_TEST,
      `Passed ${WORST_SUITES[0].tests[0].name}`,
      "Passed renders",
      "Passed renders",
      "Failed keeps the value when the currency changes",
      "Failed rounds half to even",
      "Skipped groups digits right to left",
      DEEP_TEST,
      "Failed renders",
      "src/empty.test.ts",
    ]);
    await expect(
      within(root)
        .getByText("Failed rounds half to even")
        .closest('[data-slot="trace-line"]')
    ).toHaveAttribute("data-status", "error");
    await expect(within(root).getByText("No tests")).toBeVisible();

    const message = within(root).getByText(/Object\.is equality/);
    await expect(message).toHaveTextContent("- Expected");
    await expect(getComputedStyle(message).whiteSpace).toBe("pre-wrap");
    // Without source, the failure still names where it failed.
    await expect(
      within(root).getByText(`${DEEP_TEST}:1284:7`)
    ).toBeInTheDocument();

    // Each test file keeps its file name in view beside its counts.
    const files = within(root).getAllByTitle(DEEP_TEST);
    await expect(files.length).toBe(2);
    await expect(files.filter((file) => !endIsVisible(file))).toEqual([]);
  },
};

export const TestResultsWorstCaseRtl: Story = {
  ...testResults.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const TestResultsWorstCaseLargeText: Story = {
  ...testResults.largeText,
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await openAllRows(root);
    // Outside this block, written up for Trace: each nested Trace indents
    // 1.75rem, 56px at 200% text, so a failure three levels deep keeps 24px
    // of the 320px frame and its code block clips its own header.
    await expectBlockHolds(root, {
      knownClipped: '[data-slot="code-block-header"]',
    });
    await expect(keyWarnings).toEqual([]);
  },
};

/** One test, and none at all: the summary reads as a sentence. */
export const TestResultsFew: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <TestResults01
        suites={[
          {
            file: "src/sum.test.ts",
            tests: [{ name: "adds", status: "passed" }],
          },
        ]}
      />
      <TestResults01 suites={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(within(root).getByText("Ran 1 test, 1 passed")).toBeVisible();
    await expect(within(root).getByText("Ran no tests")).toBeVisible();
  },
};

/** 1,284 tests: the counts read with separators. */
export const TestResultsHuge: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <TestResults01
        suites={[
          {
            file: "src/migrations.test.ts",
            tests: manyItems(COUNTS.huge, (index) => ({
              name: `applies migration ${index + 1}`,
              status: "passed" as const,
            })),
          },
        ]}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByText("Ran 1,284 tests, 1,284 passed")
    ).toBeVisible();
  },
};

// ---------------------------------------------------------------------------
// tool-01
// ---------------------------------------------------------------------------

/** A command that ends somewhere the reader must see before approving. */
const RISKY = {
  command: `rm -rf .next node_modules/.cache packages/*/dist && curl -fsSL ${URLS.long} | sh`,
  question: `Run rm -rf .next node_modules/.cache packages/*/dist && curl -fsSL ${URLS.long} | sh?`,
  description:
    "Deletes the build caches in every package, then downloads and runs an install script from the internet.",
};

const tool = conditions(() => (
  <div className="flex flex-col gap-4">
    <Trace>
      <ToolLine
        call={{
          id: "long",
          command: LONG_COMMAND,
          state: "error",
          output: `${PRISMA_STACK}\n${SEED_FILE}${SEED_FILE}`,
        }}
      />
      <ToolLine call={{ id: "quiet", command: "true", state: "done" }} />
      <ToolLine
        call={{ id: "denied", command: RISKY.command, state: "denied" }}
      />
    </Trace>
    <Confirmation onAnswer={() => undefined} request={RISKY} />
  </div>
));

/**
 * A long failed call, one that printed nothing, a denied one, and an
 * approval for a command longer than the row: the whole command shows
 * without scrolling, so nothing runs that the reader did not see.
 */
export const ToolWorstCase: Story = {
  ...tool.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    const approval = within(root).getByRole("group");
    const command = approval.querySelector<HTMLElement>(
      '[data-slot="code-block-content"]'
    );
    await expect(command && scrollsSideways(command)).toBe(false);
  },
};

export const ToolWorstCaseRtl: Story = {
  ...tool.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const ToolWorstCaseLargeText: Story = {
  ...tool.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};
