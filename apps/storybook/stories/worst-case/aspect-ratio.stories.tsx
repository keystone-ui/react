import { AspectRatio } from "@keystoneui/react/aspect-ratio";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { IMAGES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * A quick check: AspectRatio renders no data, only a box of `ratio`. The
 * suspect is a child that is not the box's shape (a 4000×200 panorama, a
 * 200×4000 screenshot) stretching the box past its ratio.
 */
const meta = {
  title: "Testing/Worst case/AspectRatio",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-4">
        {[IMAGES.panorama, IMAGES.tall].map((src) => (
          <div className="overflow-hidden rounded-lg border" key={src}>
            <AspectRatio ratio={16 / 9}>
              <img alt="" className="size-full object-cover" src={src} />
            </AspectRatio>
          </div>
        ))}
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await waitFor(() =>
      expect(
        [...root.querySelectorAll("img")].every((image) => image.complete)
      ).toBe(true)
    );
    await layoutSettled();
    expectNoOverflow(root);
    const ratios = [...root.querySelectorAll('[data-slot="aspect-ratio"]')].map(
      (box) => {
        const { width, height } = box.getBoundingClientRect();
        return Math.round((width / height) * 100) / 100;
      }
    );
    await expect(ratios).toEqual([1.78, 1.78]);
  },
};
