import { Button } from "@keystoneui/react/button";
import { Spinner } from "@keystoneui/react/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";

/**
 * A quick check: Spinner renders no data. Its only text is the English
 * accessible name "Loading", outside `strings.tsx`; a consumer's
 * `aria-label` replaces it.
 */
const meta = {
  title: "Testing/Worst case/Spinner",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Spinners() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Spinner />
      <Spinner aria-label="Wird geladen" />
      <Button disabled>
        <Spinner />
        Saving
      </Button>
    </div>
  );
}

async function expectSpinnersHold(root: HTMLElement) {
  // The harness leaves the spinner itself out: its box is the rotated
  // square's, up to 41% wider than the round glyph it paints. What sits
  // around it (the button's label) is still measured.
  expectNoOverflow(root);
  const names = [...root.querySelectorAll('[data-slot="spinner"]')].map(
    (spinner) => spinner.getAttribute("aria-label")
  );
  await expect(names).toEqual(["Loading", "Wird geladen", "Loading"]);
}

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Spinners />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Spinners />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    for (const root of worstCaseRoots(canvasElement)) {
      // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
      await expectSpinnersHold(root);
    }
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Spinners />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    await expectSpinnersHold(worstCaseRoot(canvasElement));
  },
};
