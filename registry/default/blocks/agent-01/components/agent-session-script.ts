/*
 * What the scripted agent does next. Each step is a pure change to the
 * session plus the delay before it, so the hook can play the steps on a
 * timer, or apply them all at once under reduced motion. A real agent
 * replaces this file: its events arrive with their own timing.
 */

import {
  AGENT_FIX_LABELS,
  AGENT_SESSION_START,
  type AgentAnswers,
  type AgentEntry,
  type AgentPart,
  type AgentPlanStatus,
  type AgentReplyEntry,
  type AgentSessionState,
} from "@/components/agent-session-data";

export interface AgentStep {
  apply: (session: AgentSessionState) => AgentSessionState;
  /** Milliseconds to wait before applying. */
  delay: number;
}

/** What happens at once, and the steps that play after it. */
export interface AgentRun {
  now: (session: AgentSessionState) => AgentSessionState;
  steps: AgentStep[];
}

/** The gap between streamed words. */
const WORD_MS = 40;

const DEPLOY_COMMAND = "pnpm deploy --env staging";

function mapReply(
  session: AgentSessionState,
  id: string,
  change: (reply: AgentReplyEntry) => AgentReplyEntry
): AgentSessionState {
  return {
    ...session,
    entries: session.entries.map((entry) =>
      entry.kind === "agent" && entry.id === id ? change(entry) : entry
    ),
  };
}

function addEntry(entry: AgentEntry) {
  return (session: AgentSessionState): AgentSessionState => ({
    ...session,
    entries: [...session.entries, entry],
  });
}

function addPart(turnId: string, part: AgentPart) {
  return (session: AgentSessionState) =>
    mapReply(session, turnId, (reply) => ({
      ...reply,
      parts: [...reply.parts, part],
    }));
}

function patchPart(turnId: string, partId: string, patch: Partial<AgentPart>) {
  return (session: AgentSessionState) =>
    mapReply(session, turnId, (reply) => ({
      ...reply,
      parts: reply.parts.map((part) =>
        part.id === partId ? ({ ...part, ...patch } as AgentPart) : part
      ),
    }));
}

function setStep(stepId: string, status: AgentPlanStatus) {
  return (session: AgentSessionState): AgentSessionState => ({
    ...session,
    plan: session.plan.map((step) =>
      step.id === stepId ? { ...step, status } : step
    ),
  });
}

function both(
  ...changes: ((session: AgentSessionState) => AgentSessionState)[]
) {
  return (session: AgentSessionState) =>
    changes.reduce((current, change) => change(current), session);
}

/** A text part that fills in word by word. */
function streamText(turnId: string, partId: string, text: string) {
  const words = text.split(" ");
  const steps: AgentStep[] = [
    {
      delay: 300,
      apply: addPart(turnId, { id: partId, kind: "text", text: "" }),
    },
  ];
  words.forEach((_, index) => {
    steps.push({
      delay: WORD_MS,
      apply: patchPart(turnId, partId, {
        text: words.slice(0, index + 1).join(" "),
      }),
    });
  });
  return steps;
}

/** A unique id for the next entry, from the entries so far. */
function nextEntryId(session: AgentSessionState, offset = 1) {
  return `turn-${session.entries.length + offset}`;
}

/** The open questions, if the agent is waiting on them. */
export function findOpenQuestions(session: AgentSessionState) {
  for (const entry of session.entries) {
    if (entry.kind === "agent") {
      const part = entry.parts.find((p) => p.kind === "questions");
      if (part) {
        return { partId: part.id, turnId: entry.id };
      }
    }
  }
  return null;
}

/** The approval request, if the agent is waiting on one. */
export function findPendingApproval(session: AgentSessionState) {
  for (const entry of session.entries) {
    if (entry.kind === "agent") {
      const part = entry.parts.find((p) => p.kind === "approval");
      if (part) {
        return { partId: part.id, turnId: entry.id };
      }
    }
  }
  return null;
}

function removePart(turnId: string, partId: string) {
  return (session: AgentSessionState) =>
    mapReply(session, turnId, (reply) => ({
      ...reply,
      parts: reply.parts.filter((part) => part.id !== partId),
    }));
}

const AGENT_BENCHMARK_ANSWERS = {
  yes: "Add the benchmark to CI.",
  no: "No benchmark for now.",
  skipped: "Your call on the benchmark.",
} as const;

interface AgentEdit {
  /** How long the edit step shows as running, in ms. */
  delay: number;
  output: string;
  seconds: number;
  target: string;
}

const AGENT_CACHE_EDIT: AgentEdit = {
  delay: 1200,
  output: `-  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
-  return format.format(amount);
+  return formatterFor(locale, currency).format(amount);`,
  seconds: 1.1,
  target: "src/cart/price-format.ts",
};

const AGENT_SERVER_EDIT: AgentEdit = {
  delay: 1200,
  output: `   price: item.price,
+  priceText: formatPrice(item.price, cart.locale, cart.currency),`,
  seconds: 0.9,
  target: "src/api/cart.ts",
};

const AGENT_CI_EDIT: AgentEdit = {
  delay: 900,
  output: `   - run: pnpm test
+  - run: pnpm bench checkout --items 40 --max 100ms`,
  seconds: 0.6,
  target: ".github/workflows/ci.yml",
};

/** What the agent says about each fix, and the edits it makes for it. */
const AGENT_FIX_PLANS: Record<
  AgentAnswers["fix"],
  { edits: AgentEdit[]; reason: string }
> = {
  cache: {
    edits: [AGENT_CACHE_EDIT],
    reason:
      "The formatter only depends on the locale and the currency, so one instance per pair can serve every row.",
  },
  server: {
    edits: [AGENT_SERVER_EDIT],
    reason:
      "The cart API already knows the locale and the currency, so it can send each price formatted and the rows only print it.",
  },
  both: {
    edits: [AGENT_CACHE_EDIT, AGENT_SERVER_EDIT],
    reason:
      "One formatter per locale and currency fixes the render now, and formatting on the server takes the work off the cart for good.",
  },
};

export function answersSummary(answers: AgentAnswers) {
  const benchmark = AGENT_BENCHMARK_ANSWERS[answers.benchmark ?? "skipped"];
  return `${AGENT_FIX_LABELS[answers.fix]}. ${benchmark}`;
}

/**
 * The person answered the questions: the answers become their message, and
 * the agent applies the fix, runs the tests and asks before it deploys.
 */
export function agentRunAfterAnswers(
  session: AgentSessionState,
  answers: AgentAnswers,
  time: string
): AgentRun {
  const open = findOpenQuestions(session);
  const userId = nextEntryId(session, 1);
  const id = nextEntryId(session, 2);
  const plan = AGENT_FIX_PLANS[answers.fix];
  const edits =
    answers.benchmark === "yes" ? [...plan.edits, AGENT_CI_EDIT] : plan.edits;
  const files = plan.edits.map((edit) => edit.target).join(" and ");

  const steps: AgentStep[] = [
    {
      delay: 400,
      apply: addEntry({
        id,
        kind: "agent",
        parts: [
          {
            id: `${id}-reasoning`,
            kind: "reasoning",
            running: true,
            seconds: 3,
            text: `${AGENT_FIX_LABELS[answers.fix]} it is. ${plan.reason} I'll change ${files}, then run the checkout tests before anything ships.`,
          },
        ],
        time,
      }),
    },
    {
      delay: 1800,
      apply: patchPart(id, `${id}-reasoning`, { running: false }),
    },
  ];

  // Each edit runs, then finishes; the last one completes the plan's step.
  edits.forEach((edit, index) => {
    const partId = `${id}-edit-${index}`;
    const finish = patchPart(id, partId, { state: "done" });
    steps.push(
      {
        delay: 300,
        apply: addPart(id, {
          action: "edit",
          diff: true,
          id: partId,
          kind: "tool",
          output: edit.output,
          seconds: edit.seconds,
          state: "running",
          target: edit.target,
        }),
      },
      {
        delay: edit.delay,
        apply:
          index === edits.length - 1
            ? both(finish, setStep("apply", "done"), setStep("test", "running"))
            : finish,
      }
    );
  });

  steps.push(
    {
      delay: 300,
      apply: addPart(id, {
        action: "run",
        id: `${id}-test`,
        kind: "tool",
        output: `$ pnpm test checkout
 ✓ price-format.test.ts (12 tests)
 ✓ cart.test.tsx (30 tests)
 Tests  42 passed (42)
 Bench  cart render 38 ms`,
        seconds: 4.2,
        state: "running",
        target: "pnpm test checkout",
      }),
    },
    {
      delay: 1600,
      apply: both(
        patchPart(id, `${id}-test`, { state: "done" }),
        setStep("test", "done"),
        setStep("deploy", "running")
      ),
    },
    ...streamText(
      id,
      `${id}-text`,
      "The fix is in and all 42 checkout tests pass. A full cart renders in 38 ms again. Deploying to staging also runs one database migration, so I need your go-ahead first."
    ),
    {
      delay: 300,
      apply: addPart(id, {
        command: DEPLOY_COMMAND,
        description:
          "Deploys this branch to staging and runs one database migration.",
        id: `${id}-approval`,
        kind: "approval",
      }),
    }
  );

  return {
    now: both(
      open ? removePart(open.turnId, open.partId) : (s) => s,
      addEntry({
        id: userId,
        kind: "user",
        text: answersSummary(answers),
        time,
      }),
      setStep("agree", "done"),
      setStep("apply", "running")
    ),
    steps,
  };
}

/** The person approved or denied the deploy. */
export function agentRunAfterApproval(
  session: AgentSessionState,
  approved: boolean
): AgentRun {
  const pending = findPendingApproval(session);
  if (!pending) {
    return { now: (s) => s, steps: [] };
  }
  const { partId, turnId } = pending;
  const toolId = `${turnId}-deploy`;
  const swap = (state: "running" | "denied") => (s: AgentSessionState) =>
    mapReply(s, turnId, (reply) => ({
      ...reply,
      parts: reply.parts.map((part) =>
        part.id === partId
          ? {
              action: "run",
              id: toolId,
              kind: "tool",
              output: "",
              seconds: 0,
              state,
              target: DEPLOY_COMMAND,
            }
          : part
      ),
    }));

  if (!approved) {
    return {
      now: both(swap("denied"), setStep("deploy", "pending")),
      steps: streamText(
        turnId,
        `${turnId}-denied-text`,
        "Okay, I left staging alone. The fix is committed on the fix/checkout-price-format branch, so you can deploy it whenever you're ready."
      ),
    };
  }

  return {
    now: swap("running"),
    steps: [
      {
        delay: 1800,
        apply: both(
          patchPart(turnId, toolId, {
            output: `$ ${DEPLOY_COMMAND}
Migrating database: 1 migration applied
Deployed fix/checkout-price-format to staging
https://staging.example.com/checkout ready in 41s`,
            seconds: 41,
            state: "done",
          }),
          setStep("deploy", "done")
        ),
      },
      ...streamText(
        turnId,
        `${turnId}-deployed-text`,
        "Deployed to staging. Checkout renders in 38 ms there, down from 410 ms. Open the staging checkout with a full basket to check it before it goes to production."
      ),
    ],
  };
}

/** A message the script has no step for: a short, honest reply. */
export function agentRunAfterMessage(
  session: AgentSessionState,
  text: string,
  time: string
): AgentRun {
  const userId = nextEntryId(session, 1);
  const id = nextEntryId(session, 2);
  let reply =
    "This demo plays one scripted session, so I can't take on new work here. Restart the session from the header to watch it again.";
  if (findOpenQuestions(session)) {
    reply =
      "Noted. Answer the questions above when you're ready and I'll carry on with the fix.";
  } else if (findPendingApproval(session)) {
    reply =
      "Noted. I'm still waiting on the deploy: approve or deny it above and I'll carry on.";
  }

  return {
    now: addEntry({ id: userId, kind: "user", text, time }),
    steps: [
      { delay: 500, apply: addEntry({ id, kind: "agent", parts: [], time }) },
      ...streamText(id, `${id}-text`, reply),
    ],
  };
}

/** Stops whatever is running: running work is marked, nothing more plays. */
export function agentStop(session: AgentSessionState): AgentSessionState {
  const entries = session.entries.map((entry) =>
    entry.kind === "agent"
      ? {
          ...entry,
          parts: entry.parts.map((part): AgentPart => {
            if (part.kind === "reasoning" && part.running) {
              return { ...part, running: false };
            }
            if (part.kind === "tool" && part.state === "running") {
              return { ...part, state: "stopped" };
            }
            return part;
          }),
        }
      : entry
  );
  return {
    entries: [
      ...entries,
      {
        id: `event-stop-${entries.length}`,
        kind: "event",
        text: "You stopped the agent",
      },
    ],
    plan: session.plan.map((step) =>
      step.status === "running" ? { ...step, status: "pending" } : step
    ),
  };
}

/** Applies a run in one go, for reduced motion and for fixtures. */
export function agentApplyRun(
  session: AgentSessionState,
  run: AgentRun
): AgentSessionState {
  return run.steps.reduce(
    (current, step) => step.apply(current),
    run.now(session)
  );
}

/** The session waiting on the deploy approval, for tests and demos. */
export const AGENT_SESSION_AWAITING_APPROVAL = agentApplyRun(
  AGENT_SESSION_START,
  agentRunAfterAnswers(
    AGENT_SESSION_START,
    { benchmark: "yes", fix: "cache" },
    "09:44"
  )
);
