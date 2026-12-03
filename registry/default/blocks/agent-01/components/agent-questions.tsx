"use client";

import type { FormEvent } from "react";
import {
  AGENT_FIX_LABELS,
  AGENT_QUESTION_ITEMS,
  type AgentAnswers,
} from "@/components/agent-session-data";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/ui/questionnaire";

function readAnswers(form: HTMLFormElement): AgentAnswers {
  const data = new FormData(form);
  const fix = String(data.get("fix") ?? "cache");
  const benchmark = data.get("benchmark");
  return {
    benchmark: benchmark === "yes" || benchmark === "no" ? benchmark : null,
    fix: fix === "server" || fix === "both" ? fix : "cache",
  };
}

/**
 * The agent's clarifying questions, one at a time. Letters pick an answer,
 * Enter moves on, and the last Enter sends the answers back to the agent.
 */
export function AgentQuestions({
  onAnswer,
}: {
  onAnswer: (answers: AgentAnswers) => void;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAnswer(readAnswers(event.currentTarget));
  }

  return (
    <Questionnaire
      aria-label="Questions from the agent"
      className="rounded-lg border bg-card p-4"
      items={AGENT_QUESTION_ITEMS}
      onSubmit={handleSubmit}
      shortcuts="letters"
      size="sm"
    >
      <QuestionnaireProgress />
      <QuestionnaireItem name="fix" required>
        <QuestionnaireTitle>Which fix should I apply?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="cache">
            {AGENT_FIX_LABELS.cache}
            <QuestionnaireChoiceDescription>
              One formatter per currency, shared by every row.
            </QuestionnaireChoiceDescription>
          </QuestionnaireChoice>
          <QuestionnaireChoice value="server">
            {AGENT_FIX_LABELS.server}
            <QuestionnaireChoiceDescription>
              The cart API sends prices already formatted.
            </QuestionnaireChoiceDescription>
          </QuestionnaireChoice>
          <QuestionnaireChoice value="both">
            {AGENT_FIX_LABELS.both}
          </QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="benchmark">
        <QuestionnaireTitle>
          Should I add the benchmark to CI?
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          It fails the build when a full cart takes over 100 ms to render.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="yes">Yes, add it</QuestionnaireChoice>
          <QuestionnaireChoice value="no">Not now</QuestionnaireChoice>
        </QuestionnaireChoices>
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireSkip />
        <QuestionnaireNext />
        <QuestionnaireSubmit>Send answers</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
}
