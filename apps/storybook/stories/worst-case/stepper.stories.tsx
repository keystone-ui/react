import {
  Stepper,
  StepperContent,
  StepperStep,
  useStepper,
} from "@keystoneui/react/stepper";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { COUNTS, LONG_DESCRIPTION, manyItems } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished } from "./geometry";

/**
 * Stepper renders no data of its own: each step is consumer markup, and it
 * counts the steps (`totalSteps`) and animates between them in an
 * `overflow-hidden` box whose height follows the active step. The checks:
 * one step is both first and last, 41 steps are counted, and a step whose
 * text grows (200% text) is not cut off at the bottom.
 */
const meta = {
  title: "Testing/Worst case/Stepper",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Position() {
  const { value, totalSteps, isFirst, isLast } = useStepper();
  return (
    <p data-testid="position">
      {[value + 1, totalSteps, isFirst, isLast].join(" ")}
    </p>
  );
}

function Steps({ count }: { count: number }) {
  const [step, setStep] = useState(0);
  return (
    <Stepper onValueChange={setStep} value={step}>
      <Position />
      <StepperContent>
        {manyItems(count, (index) => (
          <StepperStep key={index}>
            <h2 className="mb-2 font-semibold text-base">Step {index + 1}</h2>
            <p className="text-muted-foreground text-sm">{LONG_DESCRIPTION}</p>
          </StepperStep>
        ))}
      </StepperContent>
    </Stepper>
  );
}

/** The active step shows whole: nothing cut off below or at the side. */
async function expectStepWhole(canvasElement: HTMLElement) {
  const root = worstCaseRoot(canvasElement);
  const content = root.querySelector(
    '[data-slot="stepper-content"]'
  ) as HTMLElement;
  await animationsFinished(content);
  await layoutSettled();
  expectNoOverflow(root);
  const step = content.querySelector('[data-slot="stepper-step"]') as Element;
  await expect(
    step.getBoundingClientRect().bottom - content.getBoundingClientRect().bottom
  ).toBeLessThanOrEqual(1);
}

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Steps count={COUNTS.one} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStepWhole(canvasElement);
    const position = worstCaseRoot(canvasElement).querySelector(
      '[data-testid="position"]'
    );
    await expect(position?.textContent).toBe("1 1 true true");
  },
};

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Steps count={COUNTS.pageSizePlusOne} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStepWhole(canvasElement);
    const position = worstCaseRoot(canvasElement).querySelector(
      '[data-testid="position"]'
    );
    await expect(position?.textContent).toBe("1 41 true false");
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Steps count={3} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectStepWhole(canvasElement);
  },
};
