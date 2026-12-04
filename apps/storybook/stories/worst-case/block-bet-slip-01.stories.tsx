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
 * boxes are sized in rem and grow with the text. On a 320px phone the
 * slip's own padding doubles as well, which leaves a 224px card: see
 * PhoneLargeText.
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

/**
 * 200% text on a 320px phone, a 224px card: the tabs scroll, the odds and
 * the remove button wrap below a pick, each stake input takes its row with
 * the returns under it, each total wraps below its label, and the button's
 * label wraps. The title keeps its words whole beside "Clear" and the count.
 */
export const PhoneLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <BetSlip liveOdds={false} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 1800, async () => {
      await typeThousand(canvasElement);
      await layoutSettled();
      const root = worstCaseRoot(canvasElement);
      expectNoOverflow(root);
      const title = root.querySelector('[data-slot="card-title"]') as Element;
      const words = [...title.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
      ) as Text;
      const range = document.createRange();
      range.selectNodeContents(words);
      // "Bet slip" on at most two lines, never "B / et / sl / ip".
      await expect(range.getClientRects().length).toBeLessThanOrEqual(2);

      // The accumulator's own stake row, with its "3-fold @" odds.
      await userEvent.click(
        within(canvasElement).getByRole("tab", { name: "Accumulator" })
      );
      await expect(within(canvasElement).getByText(/3-fold @/)).toBeVisible();
      await layoutSettled();
      expectNoOverflow(root);
    });
  },
};
