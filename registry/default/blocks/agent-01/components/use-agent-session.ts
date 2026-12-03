"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AGENT_SESSION_START,
  type AgentAnswers,
  type AgentSessionState,
  agentTimeNow,
} from "@/components/agent-session-data";
import {
  type AgentRun,
  agentApplyRun,
  agentRunAfterAnswers,
  agentRunAfterApproval,
  agentRunAfterMessage,
  agentStop,
  findOpenQuestions,
  findPendingApproval,
} from "@/components/agent-session-script";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/**
 * What the header says the agent is doing. `waiting` covers both the open
 * questions and the approval request.
 */
export type AgentActivity =
  | "working"
  | "waiting-answers"
  | "waiting-approval"
  | "done"
  | "idle";

/**
 * The session and the actions on it. Scripted steps play on one local
 * timer, which Stop clears; under reduced motion each run lands at once.
 */
export function useAgentSession(initial: AgentSessionState) {
  const reduceMotion = useReducedMotion();
  const [session, setSession] = useState(initial);
  const [busy, setBusy] = useState(false);
  const latest = useRef(session);
  latest.current = session;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<AgentRun["steps"]>([]);

  const clearTimer = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    queue.current = [];
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const play = useCallback(
    (run: AgentRun) => {
      clearTimer();
      if (reduceMotion) {
        setSession((current) => agentApplyRun(current, run));
        setBusy(false);
        return;
      }
      setSession((current) => run.now(current));
      queue.current = [...run.steps];
      setBusy(queue.current.length > 0);
      const next = () => {
        const step = queue.current.shift();
        if (!step) {
          timer.current = undefined;
          setBusy(false);
          return;
        }
        timer.current = setTimeout(() => {
          setSession((current) => step.apply(current));
          next();
        }, step.delay);
      };
      next();
    },
    [clearTimer, reduceMotion]
  );

  const answer = useCallback(
    (answers: AgentAnswers) => {
      play(agentRunAfterAnswers(latest.current, answers, agentTimeNow()));
    },
    [play]
  );

  const decide = useCallback(
    (approved: boolean) => {
      play(agentRunAfterApproval(latest.current, approved));
    },
    [play]
  );

  const send = useCallback(
    (text: string) => {
      play(agentRunAfterMessage(latest.current, text, agentTimeNow()));
    },
    [play]
  );

  const stop = useCallback(() => {
    clearTimer();
    setSession((current) => agentStop(current));
    setBusy(false);
  }, [clearTimer]);

  const restart = useCallback(() => {
    clearTimer();
    setSession(AGENT_SESSION_START);
    setBusy(false);
  }, [clearTimer]);

  let activity: AgentActivity = "idle";
  if (busy) {
    activity = "working";
  } else if (findOpenQuestions(session)) {
    activity = "waiting-answers";
  } else if (findPendingApproval(session)) {
    activity = "waiting-approval";
  } else if (session.plan.every((step) => step.status === "done")) {
    activity = "done";
  }

  return {
    activity,
    answer,
    approve: () => decide(true),
    busy,
    deny: () => decide(false),
    restart,
    send,
    session,
    stop,
  };
}
