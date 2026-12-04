import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { BetSlip } from "../../../docs/demos/blocks/bet-slip-01/bet-slip";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { atViewport } from "./geometry";

/**
 * bet-slip-01 on a 320px phone, in RTL and at 200% text, with the stake a
 * punter is most likely to type wrong: a thousand, written the way the slip
 * itself prints it ("1,000"). The arithmetic and the parser have their own
 * unit tests (`apps/docs/tests/bet-slip-math.test.ts`); this checks the slip
 * shows what it parsed and still fits.
 *
 * What the slip renders, and where it comes from:
 *
 * | Value             | Source                      | Limit               |
 * | ----------------- | --------------------------- | ------------------- |
 * | pick, market      | `mock-selections.ts`        | none found          |
 * | odds              | selection, live feed        | floor 1.01          |
 * | stake             | typed, `parseStake`         | daily limit         |
 * | returns, totals   | `slipTotals`, `formatMoney` | none                |
 * | n-fold @ odds     | `accumulatorOdds`           | none                |
 */
const meta = {
  title: "Testing/Worst case/Blocks/BetSlip01",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

async function typeThousand(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  const stake = canvas.getByLabelText("Stake on Arsenal");
  await userEvent.clear(stake);
  await userEvent.type(stake, "1,000");
  // A thousand at 2.10, not one euro.
  await expect(canvas.getByText("Returns €2,100.00")).toBeVisible();
}

export const Phone: Story = {
  render: () => (
    <WorstCaseFrame>
      <BetSlip liveOdds={false} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await typeThousand(canvasElement);
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
      // Over the daily limit, so the slip says so instead of placing it.
      const canvas = within(canvasElement);
      await expect(
        canvas.getByRole("button", { name: /over your daily limit/i })
      ).toBeDisabled();
    });
  },
};

export const RightToLeft: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <BetSlip liveOdds={false} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await typeThousand(canvasElement);
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
    });
  },
};

/**
 * 200% text in the slip's own container (`max-w-sm`, so 48rem here). Its
 * boxes are sized in rem and grow with the text; on a 320px phone the
 * slip's own padding doubles as well, which leaves a 224px card that no
 * part of it is laid out for.
 */
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2} width="wide">
      <BetSlip liveOdds={false} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1440, 1800, async () => {
      await typeThousand(canvasElement);
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
    });
  },
};
