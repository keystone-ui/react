import { Button } from "@keystoneui/react/button";
import { Spinner } from "@keystoneui/react/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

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

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-wrap items-center gap-4">
        <Spinner />
        <Spinner aria-label="Wird geladen" />
        <Button disabled>
          <Spinner />
          Saving
        </Button>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    // A spinning icon's box is the rotated square's, up to 41% wider than
    // the round glyph it paints; the glyph itself stays in place.
    expectNoOverflow(root, { ignore: '[data-slot="spinner"]' });
    const names = [...root.querySelectorAll('[data-slot="spinner"]')].map(
      (spinner) => spinner.getAttribute("aria-label")
    );
    await expect(names).toEqual(["Loading", "Wird geladen", "Loading"]);
  },
};
