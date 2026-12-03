"use client";

// Adapted from shadcn/ui's Queue (MIT), an AI Elements recipe built on Trace.
// Keystone changes: no AI SDK and no network. A local timer works through the
// list and shows the final state at once under reduced motion, both sections
// stay mounted so a focused row never disappears, and one polite status
// announces each todo as the agent starts it.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { useReducedMotion } from "@keystoneui/react/hooks";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@keystoneui/react/trace";
import {
  Circle,
  CircleCheck,
  CircleDot,
  ListChecks,
  ListTodo,
  type LucideIcon,
  RotateCcw,
} from "lucide-react";
import { useEffect, useState } from "react";

export interface Todo {
  /** Detail the row opens to show. A todo without one is a plain row. */
  description?: string;
  /** A stable id, such as the one your agent's todo tool sends. */
  id: string;
  status: "pending" | "in_progress" | "completed";
  title: string;
}

const QUESTION = "Get the Select and Combobox changes ready to release.";

const ANSWER =
  "All five are done. The focus ring sits inside the field now, and the combobox has tests for typing, clearing and keyboard selection.";

const TODOS: Omit<Todo, "status">[] = [
  {
    id: "guide",
    title: "Write the migration guide",
    description: "Cover the renamed props and the new data attributes.",
  },
  { id: "changeset", title: "Add a changeset" },
  {
    id: "focus-ring",
    title: "Fix the focus ring on the select trigger",
    description: "It is clipped by overflow-hidden on the field.",
  },
  { id: "snapshots", title: "Update the registry snapshots" },
  {
    id: "combobox-tests",
    title: "Add tests for the combobox",
    description: "Typing, clearing and keyboard selection.",
  },
];

/** One todo every second. */
const TODO_INTERVAL = 1000;

/**
 * Plays a fixed run one step at a time, from 0 up to `length`, on a local
 * timer. Under reduced motion it returns `length` at once, so the final state
 * renders without a running frame first. Replace it with your agent's stream.
 */
function usePlayback(length: number, interval: number): number {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduceMotion || step >= length) {
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), interval);
    return () => clearTimeout(timer);
  }, [interval, length, reduceMotion, step]);

  return reduceMotion ? length : step;
}

function TodoRow({ running, todo }: { running: boolean; todo: Todo }) {
  let icon = <Circle />;
  if (todo.status === "completed") {
    icon = <CircleCheck className="text-(--success-text,var(--success))" />;
  } else if (todo.status === "in_progress") {
    icon = <CircleDot />;
  }

  const line = (
    <TraceLine
      // The todo in progress shimmers only while the agent works, so it stops
      // when the agent stops.
      status={running && todo.status === "in_progress" ? "running" : undefined}
    >
      <TraceIcon>{icon}</TraceIcon>
      <TraceTitle>{todo.title}</TraceTitle>
    </TraceLine>
  );

  if (!todo.description) {
    return line;
  }

  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>{todo.description}</TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

function QueueSection({
  empty,
  icon: Icon,
  label,
  running,
  todos,
}: {
  empty: string;
  icon: LucideIcon;
  label: string;
  running: boolean;
  todos: Todo[];
}) {
  return (
    <TraceCollapsible defaultOpen>
      <TraceCollapsibleTrigger>
        <TraceLine>
          <TraceIcon>
            <Icon />
          </TraceIcon>
          <TraceTitle>{label}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        {todos.length > 0 ? (
          <Trace>
            {todos.map((todo) => (
              <TodoRow key={todo.id} running={running} todo={todo} />
            ))}
          </Trace>
        ) : (
          <p>{empty}</p>
        )}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

export interface AgentQueueProps {
  /** Whether the agent is still working through the list. */
  running: boolean;
  todos: Todo[];
}

/**
 * The agent's todo list in two sections, what is left and what is done, each
 * with its count. A todo moves from one to the other when the agent finishes
 * it. Both sections stay mounted, even when one is empty, so a row the reader
 * has focused never disappears under them.
 */
export function AgentQueue({ running, todos }: AgentQueueProps) {
  const left = todos.filter((todo) => todo.status !== "completed");
  const completed = todos.filter((todo) => todo.status === "completed");

  return (
    <Trace>
      <QueueSection
        empty="Nothing left to do."
        icon={ListTodo}
        label={`${left.length} to do`}
        running={running}
        todos={left}
      />
      <QueueSection
        empty="Nothing completed yet."
        icon={ListChecks}
        label={`${completed.length} completed`}
        running={running}
        todos={completed}
      />
    </Trace>
  );
}

/**
 * A request and the agent's reply: its todo list, worked through one todo at
 * a time, then the answer. The list plays on a local timer; drive
 * `AgentQueue` from your agent's todo tool instead.
 */
function AgentQueueTurn() {
  const step = usePlayback(TODOS.length, TODO_INTERVAL);
  const running = step < TODOS.length;
  const todos = TODOS.map((todo, index): Todo => {
    if (index < step) {
      return { ...todo, status: "completed" };
    }
    return { ...todo, status: index === step ? "in_progress" : "pending" };
  });

  return (
    <div className="flex w-full flex-col gap-4">
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>{QUESTION}</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent className="gap-4">
          <AgentQueue running={running} todos={todos} />
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when the agent starts a todo or
          finishes the list, so a screen reader hears each todo once. */}
      <p className="sr-only" role="status">
        {running
          ? `Working on ${TODOS[step].title}, ${step} of ${TODOS.length} done`
          : `All ${TODOS.length} todos completed`}
      </p>
    </div>
  );
}

export default function Queue01() {
  // Replay remounts the turn, which resets its timer and open state. Under
  // reduced motion the final state shows at once, so there is nothing to
  // replay.
  const reduceMotion = useReducedMotion();
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8">
      <AgentQueueTurn key={run} />
      {reduceMotion ? null : (
        <Button
          className="self-start"
          onClick={() => setRun((count) => count + 1)}
          size="sm"
          variant="outline"
        >
          <RotateCcw />
          Replay
        </Button>
      )}
    </div>
  );
}
