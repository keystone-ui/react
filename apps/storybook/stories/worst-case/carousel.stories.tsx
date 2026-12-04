import {
  Carousel,
  CarouselContent,
  CarouselCounter,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@keystoneui/react/carousel";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { manyItems } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * Carousel with arrows, dots and a counter, in the with-dots demo's
 * composition (`mx-12` leaves room for the arrows) and the thumbnails
 * demo's (`px-10`), on a 320px phone and at 200% text.
 *
 * What Carousel renders, and where it comes from:
 *
 * | Value    | Source                       | Limit                         |
 * | -------- | ---------------------------- | ----------------------------- |
 * | slides   | `CarouselItem` children      | consumer markup               |
 * | dots     | one per scroll snap          | row kept, empty at one snap   |
 * | counter  | "N / M"                      | line kept, empty at one snap  |
 * | arrows   | 24px, 32px outside the track | the layout must leave room    |
 *
 * A gallery of every photo in an album easily has 30 slides.
 */
const meta = {
  title: "Testing/Worst case/Carousel",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Slides({ count }: { count: number }) {
  return (
    <Carousel className="mx-12">
      <CarouselContent>
        {manyItems(count, (index) => (
          <CarouselItem key={index}>
            <div className="flex aspect-video items-center justify-center rounded-lg border bg-muted">
              <span className="font-semibold text-3xl">{index + 1}</span>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselDots className="mt-4" />
      <CarouselCounter />
    </Carousel>
  );
}

/** The thumbnails demo's main carousel, in its padded column. */
function Gallery({ count }: { count: number }) {
  return (
    <div className="mx-auto max-w-sm space-y-2 px-10">
      <Carousel>
        <CarouselContent>
          {manyItems(count, (index) => (
            <CarouselItem key={index}>
              <div className="flex aspect-video items-center justify-center rounded-xl bg-muted font-semibold text-4xl text-muted-foreground">
                {index + 1}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

/**
 * No spill (the arrows inside the frame), and every dot whole: 8px wide,
 * or 16px for the current one, with none overlapping its neighbour.
 */
async function expectCarouselsHold(canvasElement: HTMLElement) {
  // The counter is there from the first render, holding its line; it shows
  // "N / M" once embla has counted the snaps.
  await waitFor(() =>
    expect(
      canvasElement.querySelector('[data-slot="carousel-counter"]')?.textContent
    ).toContain(" / ")
  );
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    // The track holds the slides off to the side of its clipped viewport:
    // that is how a carousel scrolls, not a spill. The arrows sit 32px
    // outside the carousel by design; they are measured against the frame
    // below instead.
    expectNoOverflow(root, {
      ignore:
        '[data-slot="carousel-content"] > *, [data-slot="carousel-previous"], [data-slot="carousel-next"]',
    });
    const frame = root.getBoundingClientRect();
    const outside = [
      ...root.querySelectorAll(
        '[data-slot="carousel-previous"], [data-slot="carousel-next"]'
      ),
    ].filter((arrow) => {
      const box = arrow.getBoundingClientRect();
      return box.left < frame.left - 1 || box.right > frame.right + 1;
    });
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await expect(outside.map((arrow) => arrow.textContent)).toEqual([]);
    const dots = [
      ...root.querySelectorAll('[data-slot="carousel-dots"] > button'),
    ].map((dot) => dot.getBoundingClientRect());
    const squished = dots.filter((box) => box.width < box.height - 0.5);
    await expect(squished).toHaveLength(0);
  }
}

export const Demo: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Slides count={5} />
      </WorstCaseFrame>
      <WorstCaseFrame>
        <Gallery count={5} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectCarouselsHold(canvasElement);
  },
};

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Slides count={30} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectCarouselsHold(canvasElement);
    const [root] = worstCaseRoots(canvasElement);
    await expect(
      root.querySelector('[data-slot="carousel-counter"]')?.textContent
    ).toBe("1 / 30");
  },
};

/**
 * The same at 200% text. Its own story: the root font size is page-wide, so
 * a 200% frame beside the others would scale them too.
 */
export const HugeLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Slides count={30} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectCarouselsHold(canvasElement);
  },
};
