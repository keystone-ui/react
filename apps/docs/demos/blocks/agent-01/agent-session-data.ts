/*
 * The scripted agent session behind agent-01: the opening state, and the
 * types every part of the screen reads. Replace it with your agent's event
 * stream; each event maps to one of the `AgentPart` kinds below.
 */

export type AgentPlanStatus = "done" | "running" | "pending";

export interface AgentPlanStep {
  id: string;
  status: AgentPlanStatus;
  title: string;
}

export interface AgentSource {
  title: string;
  url: string;
}

/**
 * `run` reads "Ran pnpm test", `edit` reads "Edited src/cart/price.ts".
 * `denied`: the person said no before it ran. `stopped`: the person stopped
 * the agent while it ran.
 */
export type AgentToolAction = "run" | "edit";
export type AgentToolState =
  | "running"
  | "done"
  | "error"
  | "stopped"
  | "denied";

export type AgentPart =
  | {
      id: string;
      kind: "reasoning";
      running: boolean;
      seconds: number;
      text: string;
    }
  | {
      action: AgentToolAction;
      /** Read a leading `+` or `-` in the output as an added or removed line. */
      diff?: boolean;
      id: string;
      kind: "tool";
      output: string;
      seconds: number;
      state: AgentToolState;
      /** The command, or the file for an edit. */
      target: string;
    }
  | { id: string; kind: "sources"; sources: AgentSource[] }
  | { id: string; kind: "text"; text: string }
  | {
      /** The command that waits for a yes. */
      command: string;
      description: string;
      id: string;
      kind: "approval";
    }
  | { id: string; kind: "questions" };

export interface AgentUserEntry {
  id: string;
  kind: "user";
  text: string;
  time: string;
}

export interface AgentReplyEntry {
  id: string;
  kind: "agent";
  parts: AgentPart[];
  time: string;
}

/** A note between turns: the session starting, the agent being stopped. */
export interface AgentEventEntry {
  id: string;
  kind: "event";
  text: string;
}

export type AgentEntry = AgentUserEntry | AgentReplyEntry | AgentEventEntry;

export interface AgentSessionState {
  entries: AgentEntry[];
  plan: AgentPlanStep[];
}

/** The answers the agent's questions collect. */
export interface AgentAnswers {
  benchmark: "yes" | "no" | null;
  fix: "cache" | "server" | "both";
}

export const AGENT_NAME = "Agent";
export const AGENT_SESSION_TITLE = "Fix the checkout slowdown";

/** Definitions for the Questionnaire root, in render order. */
export const AGENT_QUESTION_ITEMS = [
  {
    name: "fix",
    required: true,
    choices: [{ value: "cache" }, { value: "server" }, { value: "both" }],
  },
  {
    name: "benchmark",
    required: false,
    choices: [{ value: "yes" }, { value: "no" }],
  },
] as const;

export const AGENT_FIX_LABELS: Record<AgentAnswers["fix"], string> = {
  cache: "Cache the formatter",
  server: "Format on the server",
  both: "Both",
};

export const AGENT_SOURCES: AgentSource[] = [
  {
    title: "Intl.NumberFormat",
    url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat",
  },
  { title: "useMemo", url: "https://react.dev/reference/react/useMemo" },
  {
    title: "Optimize long tasks",
    url: "https://web.dev/articles/optimize-long-tasks",
  },
];

const BENCH_OUTPUT = `$ pnpm bench checkout --items 40
cart render, before Tuesday     31 ms
cart render, after Tuesday     410 ms
Intl.NumberFormat created   38,400 times
slowest file: src/cart/price-format.ts (92%)`;

export const AGENT_SESSION_START: AgentSessionState = {
  entries: [
    { id: "event-start", kind: "event", text: "Session started at 09:40" },
    {
      id: "turn-1",
      kind: "user",
      text: "Checkout got slow after Tuesday's deploy. Find out why and fix it.",
      time: "09:40",
    },
    {
      id: "turn-2",
      kind: "agent",
      time: "09:41",
      parts: [
        {
          id: "turn-2-reasoning",
          kind: "reasoning",
          running: false,
          seconds: 8,
          text: "The slowdown started with Tuesday's deploy, so I'll compare the cart render before and after it. A benchmark with a full basket will show where the time goes, and the diff of that deploy will tell me what changed.",
        },
        {
          action: "run",
          id: "turn-2-bench",
          kind: "tool",
          output: BENCH_OUTPUT,
          seconds: 2.4,
          state: "done",
          target: "pnpm bench checkout",
        },
        { id: "turn-2-sources", kind: "sources", sources: AGENT_SOURCES },
        {
          id: "turn-2-text",
          kind: "text",
          text: "Tuesday's deploy moved price formatting into each cart row, so every row builds a new Intl.NumberFormat on every render. With 40 items that takes the cart from 31 ms to 410 ms. There are two ways to fix it and they touch different code, so I'd like your call first.",
        },
        { id: "turn-2-questions", kind: "questions" },
      ],
    },
  ],
  plan: [
    { id: "reproduce", status: "done", title: "Reproduce the slowdown" },
    { id: "cause", status: "done", title: "Find the cause" },
    { id: "agree", status: "running", title: "Agree on a fix" },
    { id: "apply", status: "pending", title: "Apply the fix" },
    { id: "test", status: "pending", title: "Run the tests" },
    { id: "deploy", status: "pending", title: "Deploy to staging" },
  ],
};

/** `HH:MM`, the same shape as the seeded times. */
export function agentTimeNow(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
