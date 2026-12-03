"use client";

import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@keystoneui/react/questionnaire";
import { type FormEvent, useState } from "react";

const ITEMS = [
  { name: "detail", required: true },
  { name: "audience", required: true },
] as const;

type Name = (typeof ITEMS)[number]["name"];
type Errors = Partial<Record<Name, string>>;

// A rule that spans answers runs on submit. A failing rule sends the user back
// to the item it belongs to and shows the message there.
function validate(data: FormData): Errors {
  if (data.get("audience") === "public" && data.get("detail") === "summary") {
    return {
      detail: "Public answers need context. Choose a complete answer.",
    };
  }
  return {};
}

export default function QuestionnaireValidation() {
  const [item, setItem] = useState<string>("detail");
  const [errors, setErrors] = useState<Errors>({});
  const [saved, setSaved] = useState(false);

  function clear(name: Name) {
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate(new FormData(event.currentTarget));
    setErrors(next);
    const first = ITEMS.find(({ name }) => next[name]);
    if (first) {
      setSaved(false);
      setItem(first.name);
      return;
    }
    setSaved(true);
  }

  return (
    <Questionnaire
      className="max-w-md"
      item={item}
      items={ITEMS}
      onItemChange={setItem}
      onSubmit={handleSubmit}
    >
      <QuestionnaireProgress />
      <QuestionnaireItem
        invalid={Boolean(errors.detail)}
        name="detail"
        required
      >
        <QuestionnaireTitle>
          How much detail should answers include?
        </QuestionnaireTitle>
        <QuestionnaireChoices>
          <QuestionnaireChoice onChange={() => clear("detail")} value="summary">
            Concise summary
          </QuestionnaireChoice>
          <QuestionnaireChoice
            onChange={() => clear("detail")}
            value="complete"
          >
            Complete answer
          </QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError>{errors.detail}</QuestionnaireError>
      </QuestionnaireItem>
      <QuestionnaireItem name="audience" required>
        <QuestionnaireTitle>Who reads the answers?</QuestionnaireTitle>
        <QuestionnaireDescription>
          Public answers need complete context.
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          <QuestionnaireChoice value="team">My team</QuestionnaireChoice>
          <QuestionnaireChoice value="public">
            Public audience
          </QuestionnaireChoice>
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>
      <QuestionnaireActions>
        <QuestionnairePrevious />
        <QuestionnaireNext />
        <QuestionnaireSubmit>Save</QuestionnaireSubmit>
      </QuestionnaireActions>
      {saved ? (
        <p className="text-muted-foreground text-sm" role="status">
          Saved.
        </p>
      ) : null}
    </Questionnaire>
  );
}
