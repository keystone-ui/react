import type { Meta, StoryObj } from "@storybook/react-vite";
import { FilePen, FileText, Globe, Lightbulb, Search } from "lucide-react";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import {
  ChainOfThought,
  type ChainOfThoughtStep,
} from "../../../docs/demos/blocks/chain-of-thought-01";
import { AgentPlan, type PlanStep } from "../../../docs/demos/blocks/plan-01";
import { AgentQueue, type Todo } from "../../../docs/demos/blocks/queue-01";
import { Reasoning } from "../../../docs/demos/blocks/reasoning-01";
import {
  Subagent,
  type SubagentCall,
} from "../../../docs/demos/blocks/subagent-01";
import { AgentTask, type TaskStep } from "../../../docs/demos/blocks/task-01";
import {
  catchKeyWarnings,
  expectBlockHolds,
  keyWarnings,
  openAllRows,
} from "./ai-blocks";
import { COUNTS, LONG_DESCRIPTION, manyItems, NUMBERS, URLS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { endIsVisible } from "./readable";

/**
 * The thinking and planning AI blocks under worst-case data: reasoning-01,
 * chain-of-thought-01, plan-01, task-01, queue-01 and subagent-01, each
 * rendered from its exported part with every row opened, at 320px, in RTL
 * and at 200% text.
 *
 * What the blocks render, and where it comes from:
 *
 * | Value                 | Source                          | Limit        |
 * | --------------------- | ------------------------------- | ------------ |
 * | think time            | `seconds`, timed on the server  | none found   |
 * | thinking text         | `text`, streamed                | none found   |
 * | step and todo titles  | agent output                    | none found   |
 * | links, files          | step results                    | none found   |
 * | plan count            | `steps`                         | none found   |
 * | files and diff stat   | `steps[].file`, `diff`          | none found   |
 * | model and tool names  | subagent config                 | none found   |
 * | run time              | `seconds`                       | none found   |
 *
 * The worst case: a think of 12m 34s timed as a float, monorepo paths,
 * MCP tool names, repeated steps, a lockfile diff and 1,284 todos.
 */
const meta = {
  title: "Testing/Worst case/Blocks/AI planning",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
  beforeEach: catchKeyWarnings,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEEP_TEST =
  "packages/ui/src/components/data-table/cells/currency-cell-formatter.test.tsx";
const DEEP_FILE =
  "packages/ui/src/components/data-table/cells/currency-cell-formatter.tsx";
const MCP_TOOL = "mcp__plugin_figma_figma__get_code_connect_suggestions";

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

/** Opens every row, then checks the block and its React keys. */
async function expectOpenedHolds(canvasElement: HTMLElement) {
  const root = worstCaseRoot(canvasElement);
  await openAllRows(root);
  await expectBlockHolds(root);
  await expect(keyWarnings).toEqual([]);
  return root;
}

/** The three conditions every block runs under, from one render. */
function conditions(make: () => ReactNode) {
  return {
    phone: { render: frame(make()) },
    rtl: { render: frame(make(), "phone", "rtl") },
    largeText: { render: frame(make(), "phone", undefined, 2) },
  };
}

// ---------------------------------------------------------------------------
// reasoning-01
// ---------------------------------------------------------------------------

const reasoning = conditions(() => (
  <div className="flex flex-col gap-2">
    <Reasoning
      running={false}
      seconds={754.3}
      text={`${LONG_DESCRIPTION}\n\nSee ${URLS.long}`}
    />
    <Reasoning running={false} seconds={NUMBERS.floatSum * 41.152} text="Hm." />
    <Reasoning running={false} seconds={1} text="" />
  </div>
));

/**
 * A 754.3-second think reads "12m 34s", a float reads whole seconds, and
 * the row's title is the whole line.
 */
export const ReasoningWorstCase: Story = {
  ...reasoning.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    const titles = within(root).getAllByText(/^Thought/, {
      selector: '[data-slot="trace-title"]',
    });
    await expect(titles.map((title) => title.title)).toEqual([
      "Thought for 12m 34s",
      "Thought for 12s",
      "Thought for 1s",
    ]);
    await expect(titles[0]).toHaveTextContent("12 minutes 34 seconds");
    await expect(titles[2]).toHaveTextContent("1 second");
  },
};

export const ReasoningWorstCaseRtl: Story = {
  ...reasoning.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const ReasoningWorstCaseLargeText: Story = {
  ...reasoning.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// chain-of-thought-01
// ---------------------------------------------------------------------------

const THOUGHT_STEPS: ChainOfThoughtStep[] = [
  {
    id: "web",
    icon: Globe,
    status: "done",
    title:
      "Searched the web for next.js image optimization cache key invalidated on every deploy in a monorepo",
    result: {
      type: "links",
      // The same page twice, as a search often returns it.
      links: [
        { href: URLS.long, title: URLS.long },
        { href: URLS.long, title: URLS.long },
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
    status: "done",
    title: "Searched the code for cacheKey",
    result: {
      type: "files",
      files: [DEEP_TEST, DEEP_FILE, DEEP_FILE, "next.config.ts"],
    },
  },
  {
    id: "decide",
    icon: Lightbulb,
    status: "error",
    title: "Decided to key the cache on the image directory",
    result: { type: "note", text: `Tried ${URLS.long} and it 404ed.` },
  },
];

const chainOfThought = conditions(() => (
  <ChainOfThought running={false} steps={THOUGHT_STEPS} />
));

/**
 * A long search, a link found twice, monorepo paths found twice and a
 * failed step. Every path keeps its file name in view.
 */
export const ChainOfThoughtWorstCase: Story = {
  ...chainOfThought.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    const badges = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="badge"]'),
    ];
    // Each file once, its name in view.
    await expect(badges.map((badge) => badge.title)).toEqual([
      DEEP_TEST,
      DEEP_FILE,
      "next.config.ts",
    ]);
    await expect(badges.filter((badge) => !endIsVisible(badge))).toEqual([]);
    await expect(within(root).getAllByRole("link")).toHaveLength(2);
  },
};

export const ChainOfThoughtWorstCaseRtl: Story = {
  ...chainOfThought.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const ChainOfThoughtWorstCaseLargeText: Story = {
  ...chainOfThought.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

/** 1,284 steps: the summary count reads with a separator. */
export const ChainOfThoughtHuge: Story = {
  render: frame(
    <ChainOfThought
      running={false}
      steps={manyItems(COUNTS.huge, (index) => ({
        icon: FileText,
        id: `step-${index}`,
        status: "done" as const,
        title: `Read part ${index + 1}`,
      }))}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByText("Researched in 1,284 steps")
    ).toBeVisible();
  },
};

// ---------------------------------------------------------------------------
// plan-01
// ---------------------------------------------------------------------------

/** A plan that runs the type checker before and after the change. */
const PLAN_STEPS: PlanStep[] = [
  { status: "done", title: "Run the type checker" },
  {
    status: "running",
    title:
      "Replace every Radix import under packages/ui/src/components/data-table with its Base UI equivalent",
  },
  { status: "pending", title: "Run the type checker" },
];

const plan = conditions(() => (
  <AgentPlan
    description={LONG_DESCRIPTION.split("\n\n")[0]}
    running
    steps={PLAN_STEPS}
    title="Plan: migrate every dialog, popover and menu in the data table to Base UI"
  />
));

/** A step that repeats keeps its own row. */
export const PlanWorstCase: Story = {
  ...plan.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    await expect(
      within(root).getAllByText("Run the type checker", {
        selector: '[data-slot="trace-title"]',
      })
    ).toHaveLength(2);
  },
};

export const PlanWorstCaseRtl: Story = {
  ...plan.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const PlanWorstCaseLargeText: Story = {
  ...plan.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

/** 1,284 steps: the count reads with separators. */
export const PlanHuge: Story = {
  render: frame(
    <AgentPlan
      running
      steps={manyItems(COUNTS.huge, (index) => ({
        status: index < NUMBERS.thousands - 1 ? "done" : "pending",
        title: `Migrate file ${index + 1}`,
      }))}
      title="Plan: migrate every file"
    />
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(within(root).getByText("1,283 of 1,284 done")).toBeVisible();
  },
};

// ---------------------------------------------------------------------------
// task-01
// ---------------------------------------------------------------------------

const TASK_STEPS: TaskStep[] = [
  {
    file: DEEP_FILE,
    icon: FileText,
    id: "read",
    status: "done",
    title: `Read ${DEEP_FILE}`,
  },
  {
    diff: { added: 12_450, removed: 3021 },
    file: "pnpm-lock.yaml",
    icon: FilePen,
    id: "lock",
    status: "done",
    title: "Edited pnpm-lock.yaml",
  },
  {
    diff: { added: 1, removed: 0 },
    file: DEEP_TEST,
    icon: FilePen,
    id: "test",
    status: "done",
    title: `Edited ${DEEP_TEST}`,
  },
];

const task = conditions(() => (
  <AgentTask
    steps={TASK_STEPS}
    title="Updated the currency cell formatter and its tests"
  />
));

/**
 * Paths deep in a monorepo keep their file name in view, and a lockfile's
 * diff reads with separators.
 */
export const TaskWorstCase: Story = {
  ...task.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    // A long path keeps its file name in view; a short name ("Edited
    // pnpm-lock.yaml") may still be cut at the end, with its title.
    const titles = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="trace-collapsible-content"] [data-slot="trace-title"]'
      ),
    ].filter((title) => (title.title.split(" ").at(-1) ?? "").length > 24);
    await expect(titles).toHaveLength(2);
    await expect(
      titles.filter((title) => !endIsVisible(title)).map((t) => t.title)
    ).toEqual([]);
    await expect(within(root).getByText("+12,450")).toBeVisible();
    await expect(within(root).getByText("−3,021")).toBeVisible();
    await expect(
      within(root).getByText(/1 line added, 0 removed/)
    ).toBeInTheDocument();
  },
};

export const TaskWorstCaseRtl: Story = {
  ...task.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const TaskWorstCaseLargeText: Story = {
  ...task.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// queue-01
// ---------------------------------------------------------------------------

const TODOS: Todo[] = [
  {
    description: `Cover ${URLS.long} and the renamed props.`,
    id: "guide",
    status: "in_progress",
    title:
      "Write the migration guide for the Select, Combobox and Autocomplete changes, with a section on data attributes",
  },
  { id: "changeset", status: "pending", title: "Add a changeset" },
  { id: "done", status: "completed", title: DEEP_TEST },
];

const queue = conditions(() => <AgentQueue running todos={TODOS} />);

export const QueueWorstCase: Story = {
  ...queue.phone,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const QueueWorstCaseRtl: Story = {
  ...queue.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const QueueWorstCaseLargeText: Story = {
  ...queue.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

/** 1,284 todos left: the count reads with a separator. */
export const QueueHuge: Story = {
  render: frame(
    <AgentQueue
      running={false}
      todos={manyItems(COUNTS.huge, (index) => ({
        id: `todo-${index}`,
        status: "pending" as const,
        title: `Review file ${index + 1}`,
      }))}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(within(root).getByText("1,284 to do")).toBeVisible();
  },
};

// ---------------------------------------------------------------------------
// subagent-01
// ---------------------------------------------------------------------------

const CALLS: SubagentCall[] = [
  {
    command: `rg --hidden --glob '!node_modules' -n "cacheKey|COMMIT_SHA" ${DEEP_FILE}`,
    id: "rg",
    output: `${DEEP_FILE}:14:  const cacheKey = process.env.COMMIT_SHA`,
    status: "done",
  },
  { command: "ls public/images | wc -l", id: "ls", status: "error" },
];

const subagent = conditions(() => (
  <Subagent
    calls={CALLS}
    model="meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo"
    name="research agent for the image optimization cache"
    result={`The cache is keyed on the commit SHA. See ${URLS.long}`}
    seconds={1340}
    status="done"
    task={LONG_DESCRIPTION.split("\n\n")[1]}
    tools={[MCP_TOOL, "mcp__plugin_figma_figma__get_code_connect_map", "rg"]}
  />
));

/**
 * A 22-minute run reads "22m 20s"; the model and MCP tool names stay
 * inside the panel and keep their ends in view.
 */
export const SubagentWorstCase: Story = {
  ...subagent.phone,
  play: async ({ canvasElement }) => {
    const root = await expectOpenedHolds(canvasElement);
    await expect(
      within(root).getByText("22m 20s", { exact: false })
    ).toBeVisible();
    const badges = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="badge"]'),
    ];
    await expect(badges.filter((badge) => !endIsVisible(badge))).toEqual([]);
  },
};

export const SubagentWorstCaseRtl: Story = {
  ...subagent.rtl,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};

export const SubagentWorstCaseLargeText: Story = {
  ...subagent.largeText,
  play: async ({ canvasElement }) => {
    await expectOpenedHolds(canvasElement);
  },
};
