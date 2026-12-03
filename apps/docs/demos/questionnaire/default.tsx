"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@keystoneui/react/questionnaire";
import { Sparkles as SparklesIcon } from "lucide-react";
import { type FormEvent, useState } from "react";

// Pass the same item definitions to the root on every render, so the server
// HTML already shows the first question, the progress and the actions.
const ITEMS = [
  {
    name: "scope",
    required: true,
    choices: [{ value: "payment" }, { value: "summary" }, { value: "both" }],
  },
  {
    name: "checks",
    required: false,
    choices: [{ value: "tests" }, { value: "types" }, { value: "visual" }],
  },
  { name: "avoid", required: false },
] as const;

const LABELS: Record<string, string> = {
  payment: "Payment form",
  summary: "Order summary",
  both: "Both",
  tests: "Unit tests",
  types: "Type check",
  visual: "Visual review",
};

export default function QuestionnaireDefault() {
  const [answer, setAnswer] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const scope = String(data.get("scope") ?? "");
    const checks = data.getAll("checks").map(String);
    const avoid = String(data.get("avoid") ?? "").trim();
    setAnswer(
      [
        LABELS[scope] ?? scope,
        checks.length
          ? `Verify with ${checks.map((check) => LABELS[check]).join(", ")}`
          : "No checks",
        avoid ? `Avoid ${avoid}` : null,
      ]
        .filter(Boolean)
        .join(". ")
    );
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <div className="flex justify-end">
        <p className="max-w-[80%] rounded-2xl bg-muted px-4 py-2.5 text-sm">
          Refactor the checkout so it is easier to test.
        </p>
      </div>

      <div className="flex gap-3">
        <Avatar className="size-8">
          <AvatarFallback>
            <SparklesIcon aria-hidden="true" className="size-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-sm">
            Before I start, I need a few details. Answer what you can and skip
            the rest.
          </p>
          {answer === null ? (
            <Questionnaire
              aria-label="Clarifying questions"
              className="rounded-lg border bg-card p-4"
              items={ITEMS}
              onSubmit={handleSubmit}
              shortcuts="letters"
              size="sm"
            >
              <QuestionnaireProgress />
              <QuestionnaireItem name="scope" required>
                <QuestionnaireTitle>
                  Which part should I refactor first?
                </QuestionnaireTitle>
                <QuestionnaireDescription>
                  Pick one, or describe another area.
                </QuestionnaireDescription>
                <QuestionnaireChoices>
                  <QuestionnaireChoice value="payment">
                    Payment form
                    <QuestionnaireChoiceDescription>
                      Card fields, validation and the pay button.
                    </QuestionnaireChoiceDescription>
                  </QuestionnaireChoice>
                  <QuestionnaireChoice value="summary">
                    Order summary
                    <QuestionnaireChoiceDescription>
                      Line items, discounts and totals.
                    </QuestionnaireChoiceDescription>
                  </QuestionnaireChoice>
                  <QuestionnaireChoice value="both">Both</QuestionnaireChoice>
                  <QuestionnaireInput
                    aria-label="Another area"
                    placeholder="Another area"
                  />
                </QuestionnaireChoices>
                <QuestionnaireError />
              </QuestionnaireItem>
              <QuestionnaireItem multiple name="checks">
                <QuestionnaireTitle>
                  How should I verify the change?
                </QuestionnaireTitle>
                <QuestionnaireDescription>
                  Select all that apply.
                </QuestionnaireDescription>
                <QuestionnaireChoices>
                  <QuestionnaireChoice value="tests">
                    Unit tests
                  </QuestionnaireChoice>
                  <QuestionnaireChoice value="types">
                    Type check
                  </QuestionnaireChoice>
                  <QuestionnaireChoice value="visual">
                    Visual review
                  </QuestionnaireChoice>
                </QuestionnaireChoices>
              </QuestionnaireItem>
              <QuestionnaireItem name="avoid">
                <QuestionnaireTitle>
                  Anything I should avoid?
                </QuestionnaireTitle>
                <QuestionnaireInput
                  aria-label="Anything to avoid"
                  placeholder="For example, the public API"
                />
              </QuestionnaireItem>
              <QuestionnaireActions>
                <QuestionnairePrevious />
                <QuestionnaireSkip />
                <QuestionnaireNext />
                <QuestionnaireSubmit>Send answers</QuestionnaireSubmit>
              </QuestionnaireActions>
            </Questionnaire>
          ) : null}
        </div>
      </div>

      {answer === null ? null : (
        <>
          <div className="flex justify-end">
            <p className="max-w-[80%] rounded-2xl bg-muted px-4 py-2.5 text-sm">
              {answer}
            </p>
          </div>
          <p className="ps-11 text-muted-foreground text-sm" role="status">
            Thanks. Starting on the refactor now.
          </p>
        </>
      )}
    </div>
  );
}
