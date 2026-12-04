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
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sparkles } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Questionnaire under worst-case data, in the chat composition the docs use
 * (a card beside a 32px avatar, `size="sm"`, letter shortcuts), at 320px.
 *
 * What it renders, and where it comes from:
 *
 * | Value              | Source                                  | Limit      |
 * | ------------------ | --------------------------------------- | ---------- |
 * | question title     | `QuestionnaireTitle` children           | none found |
 * | description        | `QuestionnaireDescription` children     | none found |
 * | choice label       | `QuestionnaireChoice` children          | none found |
 * | choice description | `QuestionnaireChoiceDescription`        | none found |
 * | shortcut key       | `shortcuts` (letters or numbers)        | a-z, 1-9   |
 * | progress           | "Question 1 of N", from the primitive   | none found |
 * | free text          | `QuestionnaireInput` placeholder, value | none found |
 *
 * An agent writes the choices, so a label can be an identifier, an email or
 * a German compound: text with nowhere to break. Each must wrap inside its
 * row and leave the shortcut key where it is.
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One.
 */
const meta = {
  title: "Testing/Worst case/Questionnaire",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Choice {
  description?: string;
  label: string;
  value: string;
}

interface Question {
  choices: Choice[];
  description?: string;
  title: string;
}

const DEMO: Question = {
  title: "Which part should I refactor first?",
  description: "Pick one, or describe another area.",
  choices: [
    {
      value: "payment",
      label: "Payment form",
      description: "Card fields, validation and the pay button.",
    },
    { value: "summary", label: "Order summary" },
    { value: "both", label: "Both" },
  ],
};

const WORST: Question = {
  title: `Should I keep the ${LABELS.germanCompound} page or merge it into ${LABELS.frenchExpansion}?`,
  description: `The current route is ${URLS.long}; the redirect would break bookmarks.`,
  choices: [
    {
      value: "schema",
      label: "useCheckoutValidationSchemaWithDiscountRules",
      description:
        "src/features/checkout/hooks/useCheckoutValidationSchemaWithDiscountRules.ts",
    },
    {
      value: "owner",
      label: `Ask ${EMAILS.long}`,
      description: LABELS.longJobTitle,
    },
    { value: "compound", label: LABELS.germanCompound },
    { value: "short", label: "J" },
  ],
};

function AgentQuestion({ question }: { question: Question }) {
  return (
    <div className="flex gap-3">
      <Avatar className="size-8">
        <AvatarFallback>
          <Sparkles aria-hidden="true" className="size-4" />
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <Questionnaire
          aria-label="Clarifying questions"
          className="rounded-lg border bg-card p-4"
          items={[
            {
              name: "q",
              required: true,
              choices: question.choices.map(({ value }) => ({ value })),
            },
          ]}
          shortcuts="letters"
          size="sm"
        >
          <QuestionnaireProgress />
          <QuestionnaireItem name="q" required>
            <QuestionnaireTitle>{question.title}</QuestionnaireTitle>
            {question.description ? (
              <QuestionnaireDescription>
                {question.description}
              </QuestionnaireDescription>
            ) : null}
            <QuestionnaireChoices>
              {question.choices.map((choice) => (
                <QuestionnaireChoice key={choice.value} value={choice.value}>
                  {choice.label}
                  {choice.description ? (
                    <QuestionnaireChoiceDescription>
                      {choice.description}
                    </QuestionnaireChoiceDescription>
                  ) : null}
                </QuestionnaireChoice>
              ))}
              <QuestionnaireInput
                aria-label="Another answer"
                placeholder="Another answer"
              />
            </QuestionnaireChoices>
            <QuestionnaireError />
          </QuestionnaireItem>
          <QuestionnaireActions>
            <QuestionnairePrevious />
            <QuestionnaireSkip />
            <QuestionnaireNext />
            <QuestionnaireSubmit>Send answers</QuestionnaireSubmit>
          </QuestionnaireActions>
        </Questionnaire>
      </div>
    </div>
  );
}

/**
 * Nothing spills, and in every choice the label ends before the shortcut
 * key starts (on the inline-end side, either direction).
 */
async function expectReadableQuestionnaire(root: HTMLElement) {
  await layoutSettled();
  const overlaps = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="questionnaire-choice"]'),
  ].filter((choice) => {
    const label = choice.querySelector(
      '[data-slot="questionnaire-choice-label"]'
    );
    const key = choice.querySelector(
      '[data-slot="questionnaire-choice-shortcut"]'
    );
    if (!(label && key)) {
      return false;
    }
    const a = label.getBoundingClientRect();
    const b = key.getBoundingClientRect();
    return a.right > b.left + 1 && b.right > a.left + 1;
  });
  await expect(overlaps.map((choice) => choice.textContent)).toEqual([]);
  expectNoOverflow(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <AgentQuestion question={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableQuestionnaire(worstCaseRoot(canvasElement));
  },
};

/**
 * An identifier, an email and a German compound as choice labels, a path as
 * a choice description, and a URL in the question's description.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <AgentQuestion question={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableQuestionnaire(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <AgentQuestion
        question={{
          ...WORST,
          title: "أي جزء يجب أن أعيد هيكلته أولا؟",
          choices: [
            ...WORST.choices,
            { value: "rtl", label: "نموذج الدفع وملخص الطلب" },
          ],
        }}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableQuestionnaire(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <AgentQuestion question={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableQuestionnaire(worstCaseRoot(canvasElement));
  },
};

/** A single choice with a one-letter label. */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <AgentQuestion
        question={{
          title: "Continue?",
          choices: [{ value: "yes", label: "Y" }],
        }}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableQuestionnaire(worstCaseRoot(canvasElement));
  },
};
