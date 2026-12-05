"use client";

// Adapted from shadcn/ui's Plan (MIT), an AI Elements recipe built on Trace.
// Keystone changes: no AI SDK and no network. A local timer plays the plan
// and shows the final state at once under reduced motion, a labelled Progress
// shows how far the agent has got, and one polite status announces each step
// as it starts.

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { useReducedMotion } from "@keystoneui/react/hooks";
import { Message, MessageContent } from "@keystoneui/react/message";
import { Progress } from "@keystoneui/react/progress";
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
import { Circle, CircleCheck, CircleDot, RotateCcw, Route } from "lucide-react";
import { useEffect, useState } from "react";

export interface PlanStep {
  status: "done" | "running" | "pending";
  /** The step as an instruction: "Run the type checker". */
  title: string;
}

const QUESTION = "Migrate the dialogs to Base UI.";

const PLAN_TITLE = "Plan: migrate the dialogs to Base UI";

const PLAN_DESCRIPTION =
  "Move Dialog and AlertDialog off Radix, so the app ships one primitive library.";

const STEPS = [
  "Install @base-ui/react",
  "Replace the Radix imports",
  "Rename asChild to render",
  "Update the data-state selectors",
  "Run the type checker",
];

const ANSWER =
  "Migrated Dialog and AlertDialog to Base UI. The type checker passes.";

/** One step every 1.1 seconds. */
const STEP_INTERVAL = 1100;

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

// The copy is English, so counts are too: "2 of 1,284 done" everywhere.
const countFormat = new Intl.NumberFormat("en");

/**
 * A key for each step that stays unique when two steps share a title, as
 * "Run the type checker" before and after a change does.
 */
function stepKeys(steps: PlanStep[]) {
  const seen = new Map<string, number>();
  return steps.map((step) => {
    const count = seen.get(step.title) ?? 0;
    seen.set(step.title, count + 1);
    return count === 0 ? step.title : `${step.title} (${count + 1})`;
  });
}

function StepIcon({ status }: { status: PlanStep["status"] }) {
  if (status === "done") {
    return <CircleCheck className="text-(--success-text,var(--success))" />;
  }
  return status === "running" ? <CircleDot /> : <Circle />;
}

export interface AgentPlanProps {
  /** Why the agent chose these steps, above the list. */
  description?: string;
  /** Whether the agent is still working through the plan. */
  running: boolean;
  steps: PlanStep[];
  title: string;
}

/**
 * The steps the agent decided on before it started, and how far it has got:
 * "2 of 5 done" on the row, a Progress bar, and each step done, running or
 * pending. The plan starts open; the reader can close it.
 */
export function AgentPlan({
  description,
  running,
  steps,
  title,
}: AgentPlanProps) {
  const done = steps.filter((step) => step.status === "done").length;
  const progress = `${countFormat.format(done)} of ${countFormat.format(steps.length)} done`;
  const keys = stepKeys(steps);

  return (
    <Trace>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine status={running ? "running" : undefined}>
            <TraceIcon>
              <Route />
            </TraceIcon>
            <TraceTitle>{title}</TraceTitle>
            <TraceDescription>{progress}</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="flex flex-col gap-3">
          {description ? <p>{description}</p> : null}
          <Progress
            aria-label="Plan progress"
            getAriaValueText={() => progress}
            value={steps.length > 0 ? (done / steps.length) * 100 : 0}
          />
          <Trace>
            {steps.map((step, index) => (
              <TraceLine
                key={keys[index]}
                status={step.status === "done" ? undefined : step.status}
              >
                <TraceIcon>
                  <StepIcon status={step.status} />
                </TraceIcon>
                <TraceTitle>{step.title}</TraceTitle>
              </TraceLine>
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

/**
 * A request and the agent's reply: its plan, then the answer. It loads
 * finished; with `animate`, each step runs in turn on a local timer. Drive
 * `AgentPlan` from your agent's plan updates instead.
 */
function AgentPlanTurn({ animate = false }: { animate?: boolean }) {
  const step = usePlayback(STEPS.length, STEP_INTERVAL, animate);
  const running = step < STEPS.length;
  const steps = STEPS.map((title, index): PlanStep => {
    if (index < step) {
      return { status: "done", title };
    }
    return { status: index === step ? "running" : "pending", title };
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
          <AgentPlan
            description={PLAN_DESCRIPTION}
            running={running}
            steps={steps}
            title={PLAN_TITLE}
          />
          {running ? null : <p>{ANSWER}</p>}
        </MessageContent>
      </Message>
      {/* One polite status that changes only when a step starts or the plan
          ends, so a screen reader hears each step once. */}
      <p className="sr-only" role="status">
        {running
          ? `Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`
          : `Plan done, ${STEPS.length} of ${STEPS.length} steps`}
      </p>
    </div>
  );
}

export default function Plan01() {
  // The turn loads finished; Replay remounts it playing, which resets its
  // timer. Replay sits above the turn, so the reply growing below never moves
  // it. Under reduced motion the final state shows at once, so there is
  // nothing to replay: CSS hides it before the first paint, where removing it
  // after hydration would pull the turn up.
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
      <AgentPlanTurn animate={run > 0} key={run} />
    </div>
  );
}
