import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { expect } from "storybook/test";

import BettingPanel01 from "../../../docs/demos/blocks/betting-panel-01";
import BettingPanel02 from "../../../docs/demos/blocks/betting-panel-02";
import BettingPanel03 from "../../../docs/demos/blocks/betting-panel-03";
import BettingPanel04 from "../../../docs/demos/blocks/betting-panel-04";
import { findOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { atViewport } from "./geometry";

/**
 * The four betting panels on a 320px phone, in RTL and at 200% text. Their
 * data is module constants (a 1,000 balance, six bet presets, three risk
 * levels), so the worst case here is the screen rather than the data: the
 * panel's own preview page, padding included, in the narrowest frame.
 *
 * What the panels render, and where it comes from:
 *
 * | Value        | Source                         | Limit                   |
 * | ------------ | ------------------------------ | ----------------------- |
 * | balance      | `BALANCE` constant (01: text)  | 1,000                   |
 * | bet amount   | state, input, slider, stepper  | 0.01 to the balance     |
 * | presets      | `PRESETS` (03)                 | six, up to "Max"        |
 * | risk labels  | literals                       | Low, Medium, High       |
 * | rows         | state                          | 8 to 16                 |
 *
 * The Card is `overflow-hidden`, so a preset or pill that does not fit is
 * cut off rather than painted past the edge; the measurement catches both.
 */
const meta = {
  title: "Testing/Worst case/Blocks/BettingPanels",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const PANELS: [string, ComponentType][] = [
  ["01", BettingPanel01],
  ["02", BettingPanel02],
  ["03", BettingPanel03],
  ["04", BettingPanel04],
];

function Panels({
  dir,
  textScale,
  width,
}: {
  dir?: "rtl";
  textScale?: 2;
  width?: "wide";
}) {
  return (
    <div className="flex flex-wrap items-start">
      {PANELS.map(([name, Panel]) => (
        <div data-testid={`panel-${name}`} key={name}>
          <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
            <Panel />
          </WorstCaseFrame>
        </div>
      ))}
    </div>
  );
}

/**
 * InputGroup pulls a trailing button addon outward with a negative margin
 * (its padding overhangs the field, its buttons stay inside), which the
 * overflow walk reads as a spill. So the group is left out of the walk and
 * its buttons are checked against the field's border box instead.
 */
const INPUT_GROUP = '[data-slot="input-group"]';

function inputGroupSpills(root: HTMLElement) {
  return [...root.querySelectorAll(INPUT_GROUP)].flatMap((group) => {
    const box = group.getBoundingClientRect();
    return [...group.querySelectorAll("button")]
      .filter((button) => {
        const own = button.getBoundingClientRect();
        return own.left < box.left - 1 || own.right > box.right + 1;
      })
      .map((button) => `${button.textContent} leaves its input group`);
  });
}

async function expectPanelsHold(
  canvasElement: HTMLElement,
  viewport: [number, number] = [320, 900]
) {
  await atViewport(...viewport, async () => {
    await layoutSettled();
    const failures = worstCaseRoots(canvasElement).flatMap((root) => {
      const name = root.closest("[data-testid]")?.getAttribute("data-testid");
      return [
        ...findOverflow(root, { ignore: INPUT_GROUP }).map(
          (failure) => `${name}: ${failure.message}`
        ),
        ...inputGroupSpills(root).map((spill) => `${name}: ${spill}`),
      ];
    });
    await expect(failures).toEqual([]);
  });
}

/** Text of the first element under panel `name` whose text matches. */
function textIn(canvasElement: HTMLElement, name: string, match: RegExp) {
  const panel = canvasElement.querySelector(`[data-testid="panel-${name}"]`);
  return [...(panel?.querySelectorAll("span, button") ?? [])]
    .map((el) => el.textContent?.trim() ?? "")
    .filter((text) => match.test(text));
}

export const Phone: Story = {
  render: () => <Panels />,
  play: async ({ canvasElement }) => {
    await expectPanelsHold(canvasElement);
    // Money reads as money: separators and two decimals, never "$0.1".
    for (const name of ["02", "03", "04"]) {
      // biome-ignore lint/performance/noAwaitInLoops: one panel at a time
      await expect(textIn(canvasElement, name, /^\$1,?000/)).toContain(
        "$1,000.00"
      );
    }
    await expect(textIn(canvasElement, "02", /^Max:/)).toEqual([
      "Max: $1,000.00",
    ]);
    await expect(textIn(canvasElement, "03", /^\$0\.1/)).toEqual(["$0.10"]);
    // Whole-dollar presets stay short: "$5", not "$5.00".
    await expect(textIn(canvasElement, "03", /^\$(1|5|10|50)(\.|$)/)).toEqual([
      "$1",
      "$5",
      "$10",
      "$50",
    ]);
    await expect(textIn(canvasElement, "04", /^\$1\.00$/)).toEqual(["$1.00"]);
  },
};

export const RightToLeft: Story = {
  render: () => <Panels dir="rtl" />,
  play: async ({ canvasElement }) => {
    await expectPanelsHold(canvasElement);
  },
};

/**
 * 200% text in the panel's own container. Every box in the panels is sized
 * in rem, so it grows with the text; on a 320px phone the preview page's
 * own `p-6` would double too and leave the card about 128px, a width no
 * layout here is meant for.
 */
export const LargeText: Story = {
  render: () => <Panels textScale={2} width="wide" />,
  play: async ({ canvasElement }) => {
    await expectPanelsHold(canvasElement, [1440, 1800]);
  },
};
