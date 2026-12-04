import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";

import Signin01 from "../../../docs/demos/blocks/signin-01";
import Signin02 from "../../../docs/demos/blocks/signin-02";
import Signin03 from "../../../docs/demos/blocks/signin-03";
import Signin04 from "../../../docs/demos/blocks/signin-04";
import Signup01 from "../../../docs/demos/blocks/signup-01";
import Signup02 from "../../../docs/demos/blocks/signup-02";
import Signup03 from "../../../docs/demos/blocks/signup-03";
import Signup04 from "../../../docs/demos/blocks/signup-04";
import Signup05 from "../../../docs/demos/blocks/signup-05";
import { findOverflow, layoutSettled } from "./assertions";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { atViewport } from "./geometry";

/**
 * The nine sign-in and sign-up blocks on a 320px phone, in RTL and at 200%
 * text. They render fixed copy and what the person types, so no data reaches
 * the layout; the worst case is the screen. Each is its own preview page,
 * padding included, in the frame.
 */
const meta = {
  title: "Testing/Worst case/Blocks/Auth",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const BLOCKS: [string, ComponentType][] = [
  ["signin-01", Signin01],
  ["signin-02", Signin02],
  ["signin-03", Signin03],
  ["signin-04", Signin04],
  ["signup-01", Signup01],
  ["signup-02", Signup02],
  ["signup-03", Signup03],
  ["signup-04", Signup04],
  ["signup-05", Signup05],
];

function Blocks({
  dir,
  textScale,
  width,
}: {
  dir?: "rtl";
  textScale?: 2;
  width?: "wide";
}) {
  return (
    <div>
      {BLOCKS.map(([name, Block]) => (
        <div data-testid={name} key={name}>
          <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
            <Block />
          </WorstCaseFrame>
        </div>
      ))}
    </div>
  );
}

/**
 * InputGroup pulls its trailing addon outward with a negative margin (the
 * addon's padding overhangs the field, its button stays inside), which the
 * overflow walk reads as a spill. So the group is left out of the walk and
 * its buttons are checked against the field's border box instead.
 */
const INPUT_GROUP = '[data-slot="input-group"]';

function inputGroupSpills(root: HTMLElement, name: string): string[] {
  return [...root.querySelectorAll(INPUT_GROUP)].flatMap((group) => {
    const box = group.getBoundingClientRect();
    return [...group.querySelectorAll("button")]
      .filter((button) => {
        const b = button.getBoundingClientRect();
        return b.left < box.left - 1 || b.right > box.right + 1;
      })
      .map((button) => `  - ${name}: ${button.textContent} leaves its field`);
  });
}

/** Every block that overflows its frame, by name, with what spilled. */
async function expectAllFit(
  canvasElement: HTMLElement,
  viewport: { height: number; width: number }
) {
  await atViewport(viewport.width, viewport.height, async () => {
    await layoutSettled();
    const roots = worstCaseRoots(canvasElement);
    if (roots.length !== BLOCKS.length) {
      throw new Error(`expected ${BLOCKS.length} frames, got ${roots.length}`);
    }
    const failures = roots.flatMap((root, index) => {
      const name = BLOCKS[index]?.[0] ?? String(index);
      return [
        ...findOverflow(root, { ignore: INPUT_GROUP }).map(
          (failure) => `  - ${name}: ${failure.message}`
        ),
        ...inputGroupSpills(root, name),
      ];
    });
    if (failures.length > 0) {
      throw new Error(`overflow:\n${failures.join("\n")}`);
    }
  });
}

const PHONE = { height: 720, width: 320 };

export const Phone: Story = {
  render: () => <Blocks />,
  play: ({ canvasElement }) => expectAllFit(canvasElement, PHONE),
};

export const PhoneRtl: Story = {
  render: () => <Blocks dir="rtl" />,
  play: ({ canvasElement }) => expectAllFit(canvasElement, PHONE),
};

/**
 * 200% text at the blocks' own maximum width (`max-w-sm`, 768px at 200%),
 * not at 320px: there the rem padding of page and card leaves a 128px
 * column, and a nowrap Button label or a single long word cannot fit it.
 * That case belongs to the mobile pass (see the B1 report).
 */
export const LargeText: Story = {
  render: () => <Blocks textScale={2} width="wide" />,
  play: ({ canvasElement }) =>
    expectAllFit(canvasElement, { height: 900, width: 1280 }),
};
