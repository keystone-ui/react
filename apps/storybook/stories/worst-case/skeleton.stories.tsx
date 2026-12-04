import { Skeleton } from "@keystoneui/react/skeleton";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";

/**
 * A quick check: Skeleton renders no data, only placeholder boxes sized by
 * the consumer. The documented row (an avatar circle and two lines) on a
 * 320px phone, in RTL and at 200% text.
 */
const meta = {
  title: "Testing/Worst case/Skeleton",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Row() {
  return (
    <div className="flex items-center gap-4">
      <Skeleton className="size-12 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-[250px] max-w-full" />
        <Skeleton className="h-4 w-[200px] max-w-full" />
      </div>
    </div>
  );
}

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Row />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Row />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    for (const root of worstCaseRoots(canvasElement)) {
      expectNoOverflow(root);
    }
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Row />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    expectNoOverflow(worstCaseRoot(canvasElement));
  },
};
