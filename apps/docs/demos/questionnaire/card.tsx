"use client";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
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
  {
    name: "role",
    required: true,
    choices: [
      { value: "design" },
      { value: "engineering" },
      { value: "product" },
    ],
  },
  {
    name: "team",
    required: true,
    choices: [{ value: "solo" }, { value: "small" }, { value: "large" }],
  },
] as const;

export default function QuestionnaireCard() {
  const [done, setDone] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setDone(`Role: ${data.get("role")}. Team: ${data.get("team")}.`);
  }

  return (
    <Questionnaire
      className="max-w-md"
      items={ITEMS}
      onSubmit={handleSubmit}
      shortcuts="numbers"
    >
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Set up your workspace</CardTitle>
          <CardDescription>
            Two questions to tailor your defaults.
          </CardDescription>
          <CardAction>
            <QuestionnaireProgress />
          </CardAction>
        </CardHeader>
        <CardContent>
          <QuestionnaireItem name="role" required>
            <QuestionnaireTitle>What is your role?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="design">Design</QuestionnaireChoice>
              <QuestionnaireChoice value="engineering">
                Engineering
              </QuestionnaireChoice>
              <QuestionnaireChoice value="product">Product</QuestionnaireChoice>
            </QuestionnaireChoices>
            <QuestionnaireError />
          </QuestionnaireItem>
          <QuestionnaireItem name="team" required>
            <QuestionnaireTitle>How big is your team?</QuestionnaireTitle>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="solo">Just me</QuestionnaireChoice>
              <QuestionnaireChoice value="small">
                2 to 10 people
              </QuestionnaireChoice>
              <QuestionnaireChoice value="large">
                More than 10
              </QuestionnaireChoice>
            </QuestionnaireChoices>
            <QuestionnaireError />
          </QuestionnaireItem>
          {done ? (
            <p className="mt-4 text-muted-foreground text-sm" role="status">
              {done}
            </p>
          ) : null}
        </CardContent>
        <CardFooter>
          <QuestionnaireActions>
            <QuestionnairePrevious />
            <QuestionnaireNext />
            <QuestionnaireSubmit>Finish setup</QuestionnaireSubmit>
          </QuestionnaireActions>
        </CardFooter>
      </Card>
    </Questionnaire>
  );
}
