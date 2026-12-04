"use client";

import { Button } from "@keystoneui/react/button";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@keystoneui/react/questionnaire";

const ITEMS = [
  { name: "change", required: true },
  { name: "verification", required: true },
  { name: "notes" },
] as const;

// Answers saved from an earlier session. `defaultItem` reopens the question
// the user was on, and a reset button returns to this saved state.
const SAVED = {
  item: "verification",
  change: "incremental",
  verification: ["tests", "typecheck"],
  notes: "Keep the public API stable.",
};

export default function QuestionnaireResume() {
  return (
    <Questionnaire
      className="max-w-md"
      defaultItem={SAVED.item}
      items={ITEMS}
      onSubmit={(event) => event.preventDefault()}
    >
      <QuestionnaireProgress />
      <QuestionnaireItem name="change" required>
        <QuestionnaireTitle>What kind of migration is this?</QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice
            defaultChecked={SAVED.change === "incremental"}
            value="incremental"
          >
            Incremental migration
          </QuestionnaireChoice>
          <QuestionnaireChoice
            defaultChecked={SAVED.change === "cutover"}
            value="cutover"
          >
            Single cutover
          </QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem multiple name="verification" required>
        <QuestionnaireTitle>
          How should the migration be verified?
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          Restored from your last session.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice
            defaultChecked={SAVED.verification.includes("tests")}
            value="tests"
          >
            Run migration tests
          </QuestionnaireChoice>
          <QuestionnaireChoice
            defaultChecked={SAVED.verification.includes("typecheck")}
            value="typecheck"
          >
            Run the type check
          </QuestionnaireChoice>
          <QuestionnaireChoice
            defaultChecked={SAVED.verification.includes("manual")}
            value="manual"
          >
            Do a manual smoke test
          </QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireItem name="notes">
        <QuestionnaireTitle>Anything else to remember?</QuestionnaireTitle>
        <QuestionnaireInput aria-label="Notes" defaultValue={SAVED.notes} />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <Button type="reset" variant="ghost">
          Reset changes
        </Button>
        <QuestionnaireNext />
        <QuestionnaireSubmit>Update draft</QuestionnaireSubmit>
      </QuestionnaireActions>
    </Questionnaire>
  );
}
