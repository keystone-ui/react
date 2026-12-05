"use client";

// Adapted from shadcn/ui's Task (MIT), an AI Elements recipe built on Trace.
// Keystone changes: no AI SDK and no network. A local timer plays the steps
// and shows the final state at once under reduced motion, each row counts the
// files the task touched and each edit shows its diff stat, and one polite
// status announces each step as it starts.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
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
import {
  CircleAlert,
  CircleCheck,
  FilePen,
  FileText,
  LoaderCircle,
  type LucideIcon,
  RotateCcw,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";

export interface TaskStep {
  /** Lines added and removed, for an edit. */
  diff?: { added: number; removed: number };
  /** The file the step read or changed. */
  file?: string;
  /** Names the action: a search, a read, an edit. */
  icon: LucideIcon;
  /** A stable id, such as the tool call's. */
  id: string;
  status: "running" | "done" | "error";
  /** One sentence in the tense of the status: "Reading …", "Read …". */
  title: string;
}

const QUESTION = "Add Open Graph metadata to the home page.";

const ANSWER =
  "Added Open Graph defaults to app/layout.tsx, and a title, description and image for the home page in app/page.tsx.";

/**
 * The run: two tasks, each with steps the agent only knows once it takes
 * them. Each title has its running and its done tense.
 */
const TASKS = [
  {
    id: "find",
    running: "Finding the project files",
    done: "Found the project files",
    steps: [
      {
        id: "search",
        icon: Search,
        running: "Searching for generateMetadata",
        done: "Searched for generateMetadata",
      },
      {
        id: "read-layout",
        icon: FileText,
        file: "app/layout.tsx",
        running: "Reading app/layout.tsx",
        done: "Read app/layout.tsx",
      },
      {
        id: "read-page",
        icon: FileText,
        file: "app/page.tsx",
        running: "Reading app/page.tsx",
        done: "Read app/page.tsx",
      },
    ],
  },
  {
    id: "update",
    running: "Updating the page metadata",
    done: "Updated the page metadata",
    steps: [
      {
        id: "edit-layout",
        icon: FilePen,
        file: "app/layout.tsx",
        diff: { added: 14, removed: 2 },
        running: "Editing app/layout.tsx",
        done: "Edited app/layout.tsx",
      },
      {
        id: "edit-page",
        icon: FilePen,
        file: "app/page.tsx",
        diff: { added: 9, removed: 0 },
        running: "Editing app/page.tsx",
        done: "Edited app/page.tsx",
      },
    ],
  },
];

/** Every step of every task, in the order the agent takes them. */
const RUN_STEPS = TASKS.flatMap((task) => task.steps);
const STEP_COUNT = RUN_STEPS.length;

/** One step every 0.9 seconds. */
const STEP_INTERVAL = 900;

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

// The copy is English, so counts are too: "+12,450" everywhere.
const countFormat = new Intl.NumberFormat("en");

function DiffStat({ added, removed }: { added: number; removed: number }) {
  const plus = `+${countFormat.format(added)}`;
  const minus = `−${countFormat.format(removed)}`;
  return (
    // The numbers sit in elements, so the title is passed whole.
    <TraceDescription title={`${plus} ${minus}`}>
      <span aria-hidden="true">
        <span className="text-(--success-text,var(--success))">{plus}</span>{" "}
        <span className="text-destructive">{minus}</span>
      </span>
      <span className="sr-only">
        , {countFormat.format(added)} {added === 1 ? "line" : "lines"} added,{" "}
        {countFormat.format(removed)} removed
      </span>
    </TraceDescription>
  );
}

/** A path longer than this may not fit a row, so it is cut in the middle. */
const LONG_PATH = 24;

/** How much of a long path's end stays in view: up to its file name. */
const PATH_TAIL = 16;

/**
 * A step's sentence. When it ends with a long path to the step's file, the
 * path gives way from its middle and keeps the file name in view, the part
 * that tells two steps apart; the full sentence is its title.
 */
function StepTitle({ file, title }: { file?: string; title: string }) {
  const lead = file && title.endsWith(file) ? title.slice(0, -file.length) : "";
  const slash = file ? file.lastIndexOf("/") : -1;
  if (!(file && lead && slash > 0 && file.length > LONG_PATH)) {
    return <TraceTitle>{title}</TraceTitle>;
  }
  const chars = Array.from(file);
  const tail = Math.min(Array.from(file.slice(slash)).length, PATH_TAIL);
  return (
    <TraceTitle className="flex" title={title}>
      <span className="shrink-0 whitespace-pre">{lead}</span>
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

export interface AgentTaskProps {
  steps: TaskStep[];
  /**
   * One sentence for the whole task: what the agent is doing while a step
   * runs, what it did once every step is done.
   */
  title: string;
}

/**
 * A piece of work and the steps the agent took for it, as it takes them. The
 * row counts the files the steps touched, and its status comes from the
 * steps: running while one runs, failed if one failed. It opens while it runs
 * and closes when it is done, unless the reader opened or closed it: their
 * choice wins.
 */
export function AgentTask({ steps, title }: AgentTaskProps) {
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const files = new Set(steps.map((step) => step.file).filter(Boolean)).size;

  let status: "running" | "error" | undefined;
  let icon = <CircleCheck />;
  if (steps.some((step) => step.status === "error")) {
    status = "error";
    icon = <CircleAlert />;
  } else if (steps.some((step) => step.status === "running")) {
    status = "running";
    icon = <LoaderCircle className="animate-spin" />;
  }

  return (
    <TraceCollapsible
      onOpenChange={setOpen}
      open={open ?? status === "running"}
    >
      <TraceCollapsibleTrigger>
        <TraceLine status={status}>
          <TraceIcon>{icon}</TraceIcon>
          <TraceTitle>{title}</TraceTitle>
          {files > 0 ? (
            <TraceDescription>
              {countFormat.format(files)} {files === 1 ? "file" : "files"}
            </TraceDescription>
          ) : null}
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        <Trace>
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <TraceLine
                key={step.id}
                status={step.status === "done" ? undefined : step.status}
              >
                <TraceIcon>
                  <Icon />
                </TraceIcon>
                <StepTitle file={step.file} title={step.title} />
                {step.diff ? <DiffStat {...step.diff} /> : null}
              </TraceLine>
            );
          })}
        </Trace>
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

/**
 * A request and the agent's reply: its tasks and their steps, then the
 * answer. It loads finished; with `animate`, each task appears when the agent
 * starts it, and each step under it when the agent takes it, on a local
 * timer. Drive `AgentTask` from your agent's stream instead.
 */
function AgentTaskTurn({ animate = false }: { animate?: boolean }) {
  const step = usePlayback(STEP_COUNT, STEP_INTERVAL, animate);
  const running = step < STEP_COUNT;

  // Lay the run's step count over the tasks: steps before it are done, the
  // one at it is running, and later steps (and tasks) have not started.
  const tasks: { id: string; steps: TaskStep[]; title: string }[] = [];
  let offset = 0;
  for (const task of TASKS) {
    const start = offset;
    offset += task.steps.length;
    const steps = task.steps.flatMap(
      ({ done, running: title, ...rest }, index): TaskStep[] => {
        if (start + index < step) {
          return [{ ...rest, status: "done", title: done }];
        }
        return start + index === step
          ? [{ ...rest, status: "running", title }]
          : [];
      }
    );
    if (steps.length > 0) {
      tasks.push({
        id: task.id,
        steps,
        title: offset <= step ? task.done : task.running,
      });
    }
  }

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
          <Trace>
            {tasks.map((task) => (
              <AgentTask key={task.id} steps={task.steps} title={task.title} />
            ))}
          </Trace>
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when a step starts or the run
          ends, so a screen reader hears each step once. */}
      <p className="sr-only" role="status">
        {running ? RUN_STEPS[step].running : `Finished ${TASKS.length} tasks`}
      </p>
    </div>
  );
}

export default function Task01() {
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
      <AgentTaskTurn animate={run > 0} key={run} />
    </div>
  );
}
