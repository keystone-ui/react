"use client";

// Adapted from shadcn/ui's Plan recipe (MIT). Keystone adds a Progress bar and
// shows the plan beside the thread instead of inside it.

import { Progress } from "@keystoneui/react/progress";
import {
  Trace,
  TraceIcon,
  TraceLine,
  type TraceStatus,
  TraceTitle,
} from "@keystoneui/react/trace";
import {
  CircleCheck as CircleCheckIcon,
  CircleDashed as CircleDashedIcon,
  CircleDot as CircleDotIcon,
} from "lucide-react";

import {
  type AgentPlanStatus,
  type AgentPlanStep,
  agentCount,
} from "./agent-session-data";

const AGENT_STEP_STATUS_TEXT: Record<AgentPlanStatus, string> = {
  done: "done",
  running: "in progress",
  pending: "not started",
};

/** A done step reads at full strength; the others shimmer or dim. */
const AGENT_STEP_LINE_STATUS: Record<AgentPlanStatus, TraceStatus | undefined> =
  {
    done: undefined,
    running: "running",
    pending: "pending",
  };

const AGENT_STEP_ICON: Record<AgentPlanStatus, typeof CircleCheckIcon> = {
  done: CircleCheckIcon,
  running: CircleDotIcon,
  pending: CircleDashedIcon,
};

export function agentPlanProgress(plan: readonly AgentPlanStep[]) {
  const done = plan.filter((step) => step.status === "done").length;
  return { done, total: plan.length };
}

/** "5 of 6 steps done", "0 of 1 step done", "1,283 of 1,284 steps done". */
function agentPlanSummary(done: number, total: number) {
  const steps = total === 1 ? "step" : "steps";
  return `${agentCount.format(done)} of ${agentCount.format(total)} ${steps} done`;
}

/**
 * The session's plan: how far along it is, then each step as a trace line,
 * done, running (shimmering) or not started.
 */
export function AgentPlanSteps({ plan }: { plan: readonly AgentPlanStep[] }) {
  const { done, total } = agentPlanProgress(plan);
  const summary = agentPlanSummary(done, total);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs tabular-nums">{summary}</p>
        <Progress
          aria-label="Plan progress"
          getAriaValueText={() => summary}
          max={total}
          value={done}
        />
      </div>
      <Trace>
        {plan.map((step) => {
          const Icon = AGENT_STEP_ICON[step.status];
          return (
            <TraceLine
              key={step.id}
              status={AGENT_STEP_LINE_STATUS[step.status]}
            >
              <TraceIcon>
                <Icon />
              </TraceIcon>
              <TraceTitle>
                {step.title}
                <span className="sr-only">
                  , {AGENT_STEP_STATUS_TEXT[step.status]}
                </span>
              </TraceTitle>
            </TraceLine>
          );
        })}
      </Trace>
    </div>
  );
}
