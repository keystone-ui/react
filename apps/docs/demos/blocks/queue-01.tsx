"use client";

// Adapted from shadcn/ui's Queue (MIT), an AI Elements recipe built on Trace.
// Keystone changes: no AI SDK and no network. A local timer works through the
// list and shows the final state at once under reduced motion, both sections
// stay mounted even when empty, focus follows a todo the agent moves to the
// other section, and one polite status announces each todo as the agent
// starts it.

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
import {
  type FocusEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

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
 * timer, when `play` is set. Otherwise, and under reduced motion, it returns
 * `length`: the run loads finished, so the server and the first browser
 * render agree and nothing grows on load. Replace it with your agent's stream.
 */
function usePlayback(length: number, interval: number, play: boolean): number {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(play ? 0 : length);

  useEffect(() => {
    if (reduceMotion || step >= length) {
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), interval);
    return () => clearTimeout(timer);
  }, [interval, length, reduceMotion, step]);

  return reduceMotion ? length : step;
}

// The copy is English, so counts are too: "1,284 to do" everywhere.
const countFormat = new Intl.NumberFormat("en");

function TodoRow({ running, todo }: { running: boolean; todo: Todo }) {
  let icon = <Circle />;
  if (todo.status === "completed") {
    icon = <CircleCheck className="text-(--success-text,var(--success))" />;
  } else if (todo.status === "in_progress") {
    icon = <CircleDot />;
  }

  // The todo in progress shimmers only while the agent works, so it stops
  // when the agent stops.
  const status =
    running && todo.status === "in_progress" ? "running" : undefined;
  const label = (
    <>
      <TraceIcon>{icon}</TraceIcon>
      <TraceTitle>{todo.title}</TraceTitle>
    </>
  );

  // Each row's root carries its todo's id, so the list can find the row's
  // trigger again after the todo moves to the other section.
  if (!todo.description) {
    return (
      <TraceLine data-todo-id={todo.id} status={status}>
        {label}
      </TraceLine>
    );
  }

  return (
    <TraceCollapsible data-todo-id={todo.id}>
      <TraceCollapsibleTrigger>
        <TraceLine status={status}>{label}</TraceLine>
      </TraceCollapsibleTrigger>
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

/** The todo whose trigger has focus, and the trigger itself. */
interface FocusedTodo {
  completed: boolean;
  id: string;
  trigger: Element;
}

const TRIGGER = '[data-slot="trace-collapsible-trigger"]';
const SECTION = '[data-slot="trace-collapsible"]';

/**
 * The agent's todo list in two sections, what is left and what is done, each
 * with its count. A todo moves from one to the other when the agent finishes
 * it. Both sections stay mounted, even when one is empty, so their triggers
 * and counts stay where they are. A todo that moves remounts in its new
 * section, so if its trigger had focus, the list moves focus to the same
 * todo's trigger there, or to the section's own trigger when the reader has
 * collapsed that section.
 */
export function AgentQueue({ running, todos }: AgentQueueProps) {
  const left = todos.filter((todo) => todo.status !== "completed");
  const completed = todos.filter((todo) => todo.status === "completed");
  const listRef = useRef<HTMLDivElement>(null);
  const focused = useRef<FocusedTodo | null>(null);

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const row = event.target.closest<HTMLElement>("[data-todo-id]");
    const todo = todos.find((item) => item.id === row?.dataset.todoId);
    focused.current =
      todo && event.target.matches(TRIGGER)
        ? {
            completed: todo.status === "completed",
            id: todo.id,
            trigger: event.target,
          }
        : null;
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const trigger = event.target;
    // A trigger that is still on the page lost focus because the reader moved
    // it, so that focus is theirs and the list leaves it alone. One removed
    // with its row is the case to follow. Checked after the commit, so a
    // browser that blurs a node while removing it counts as removed.
    queueMicrotask(() => {
      if (trigger.isConnected && focused.current?.trigger === trigger) {
        focused.current = null;
      }
    });
  };

  // The focused todo changed section, so its row remounted and focus fell to
  // the body with the old trigger. Put it on the todo's new trigger, unless
  // focus is already somewhere else.
  useLayoutEffect(() => {
    const last = focused.current;
    if (!last) {
      return;
    }
    const todo = todos.find((item) => item.id === last.id);
    if (!todo) {
      focused.current = null;
      return;
    }
    if ((todo.status === "completed") === last.completed) {
      return;
    }
    focused.current = null;
    const active = document.activeElement;
    if (active && active !== document.body) {
      return;
    }
    // Focusing the new trigger runs handleFocus, which tracks it again.
    const row = listRef.current?.querySelector<HTMLElement>(
      `[data-todo-id="${CSS.escape(todo.id)}"]`
    );
    const trigger = row?.querySelector<HTMLElement>(TRIGGER);
    trigger?.focus();
    if (row && document.activeElement !== trigger) {
      // The reader collapsed the todo's new section, so its trigger is hidden
      // and cannot take focus. Focus that section's trigger instead.
      row.parentElement
        ?.closest(SECTION)
        ?.querySelector<HTMLElement>(`:scope > ${TRIGGER}`)
        ?.focus();
    }
  }, [todos]);

  return (
    <Trace onBlur={handleBlur} onFocus={handleFocus} ref={listRef}>
      <QueueSection
        empty="Nothing left to do."
        icon={ListTodo}
        label={`${countFormat.format(left.length)} to do`}
        running={running}
        todos={left}
      />
      <QueueSection
        empty="Nothing completed yet."
        icon={ListChecks}
        label={`${countFormat.format(completed.length)} completed`}
        running={running}
        todos={completed}
      />
    </Trace>
  );
}

/**
 * A request and the agent's reply: its todo list, then the answer. It loads
 * finished; with `animate`, the list is worked through one todo at a time on
 * a local timer. Drive `AgentQueue` from your agent's todo tool instead.
 */
function AgentQueueTurn({ animate = false }: { animate?: boolean }) {
  const step = usePlayback(TODOS.length, TODO_INTERVAL, animate);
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
  // The turn loads finished; Replay remounts it playing, which resets its
  // timer and open state. Replay sits above the turn, so the reply growing
  // below never moves it. Under reduced motion the final state shows at once,
  // so there is nothing to replay: CSS hides it before the first paint, where
  // removing it after hydration would pull the turn up.
  const [run, setRun] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8">
      <Button
        className="self-start motion-reduce:hidden"
        onClick={() => setRun((count) => count + 1)}
        size="sm"
        variant="outline"
      >
        <RotateCcw />
        Replay
      </Button>
      <AgentQueueTurn animate={run > 0} key={run} />
    </div>
  );
}
