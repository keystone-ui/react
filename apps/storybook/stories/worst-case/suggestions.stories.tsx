import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis } from "./readable";

/**
 * Suggestions under worst-case data: suggested prompts above a chat's
 * prompt input at 320px.
 *
 * What the row renders, and where it comes from:
 *
 * | Value        | Source                               | Limit                 |
 * | ------------ | ------------------------------------ | --------------------- |
 * | prompt text  | `Suggestion suggestion` (or children) | one line              |
 * | row          | the Suggestions' Reel                | scrolls sideways      |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One.
 */
const meta = {
  title: "Testing/Worst case/Suggestions",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEMO = ["Where is my order?", "Change my address", "Talk to a person"];

/** What an AI product suggests: whole questions, not two-word chips. */
const WORST = [
  "Summarize the last three incidents and draft a status page update for customers",
  LABELS.germanCompound,
  "🧾 Why was I charged twice on 30 November?",
  LABELS.frenchExpansion,
];

/**
 * Each suggestion fits inside the row with room for the next to peek, so
 * the row reads as a row; a cut prompt keeps its full text as a title.
 */
async function expectReadableSuggestions(root: HTMLElement) {
  await layoutSettled();
  const viewport = root.querySelector('[data-slot="reel-viewport"]');
  if (!viewport) {
    throw new Error("no reel viewport");
  }
  const row = viewport.getBoundingClientRect().width;
  await expect(
    [...root.querySelectorAll<HTMLElement>('[data-slot="suggestion"]')]
      .filter((chip) => chip.getBoundingClientRect().width > row * 0.9)
      .map((chip) => chip.textContent)
  ).toEqual([]);
  expectReadableEllipsis(root);
  expectNoOverflow(root);
}

function render(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <div className="p-3">
        <Suggestions>
          {WORST.map((text) => (
            <Suggestion key={text} suggestion={text} />
          ))}
        </Suggestions>
      </div>
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="p-3">
        <Suggestions>
          {DEMO.map((text) => (
            <Suggestion key={text} suggestion={text} />
          ))}
        </Suggestions>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableSuggestions(worstCaseRoot(canvasElement));
  },
};

/** A sentence-length prompt, a German compound, an emoji and French copy. */
export const WorstCase: Story = {
  render: render("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableSuggestions(root);
    // The prompt a suggestion sends is still its full text.
    await expect(
      root.querySelector('[data-slot="suggestion"]')
    ).toHaveAccessibleName(WORST[0]);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: render("phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: render("phone", undefined, 2),
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="p-3">
        <Suggestions>
          <Suggestion suggestion="Hi" />
        </Suggestions>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableSuggestions(worstCaseRoot(canvasElement));
  },
};
