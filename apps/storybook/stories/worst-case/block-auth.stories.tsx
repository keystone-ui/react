import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType } from "react";
import { expect } from "storybook/test";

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
  play: async ({ canvasElement }) => {
    await expectAllFit(canvasElement, PHONE);
    // The form buttons may grow when a label wraps, but at 100% text every
    // one stays on the default 40px rung of the control ladder.
    await atViewport(PHONE.width, PHONE.height, async () => {
      await layoutSettled();
      const heights = [
        ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="button"]'),
      ]
        .filter((button) => !button.closest(INPUT_GROUP))
        .map((button) => Math.round(button.getBoundingClientRect().height));
      expect(heights.length).toBeGreaterThan(9);
      expect(new Set(heights)).toEqual(new Set([40]));
    });
  },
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

/** Where `inner` pokes out of `outer`, by more than a pixel. */
function spill(inner: DOMRect, outer: DOMRect): string | null {
  const past = [
    inner.left < outer.left - 1
      ? `${Math.round(outer.left - inner.left)}px left`
      : null,
    inner.right > outer.right + 1
      ? `${Math.round(inner.right - outer.right)}px right`
      : null,
    inner.bottom > outer.bottom + 1
      ? `${Math.round(inner.bottom - outer.bottom)}px below`
      : null,
  ].filter(Boolean);
  return past.length > 0 ? past.join(", ") : null;
}

/**
 * The blocks' own buttons and "Or continue with" separators: every label
 * fits its button, every button stays inside its row and the frame, and the
 * separator's text stays inside the separator, below it included, so it
 * cannot run over the buttons under it.
 */
function controlsSpill(root: HTMLElement, name: string): string[] {
  const frame = root.getBoundingClientRect();
  const failures: string[] = [];
  for (const button of root.querySelectorAll<HTMLElement>(
    '[data-slot="button"]'
  )) {
    const label = button.textContent?.trim() || button.ariaLabel || "button";
    if (button.scrollWidth > button.clientWidth + 1) {
      failures.push(
        `  - ${name}: "${label}" is ${button.scrollWidth - button.clientWidth}px wider than its button`
      );
    }
    const box = button.getBoundingClientRect();
    const out =
      spill(box, frame) ??
      (button.parentElement
        ? spill(box, button.parentElement.getBoundingClientRect())
        : null);
    if (out) {
      failures.push(`  - ${name}: "${label}" leaves its row: ${out}`);
    }
  }
  for (const separator of root.querySelectorAll<HTMLElement>(
    '[data-slot="field-separator"]'
  )) {
    const content = separator.querySelector(
      '[data-slot="field-separator-content"]'
    );
    const out = content
      ? spill(
          content.getBoundingClientRect(),
          separator.getBoundingClientRect()
        )
      : null;
    if (out) {
      failures.push(
        `  - ${name}: "${content?.textContent}" leaves its separator: ${out}`
      );
    }
  }
  return failures;
}

/**
 * 200% text on a 320px phone, where page and card padding leave the form a
 * 128px column. Everything fits it: a heading word breaks rather than run
 * past the card, the "Forgot your password?" link wraps under its label, and
 * signup-03/04's password fields stack once two of them no longer fit a row.
 * The buttons and separators are also held to their own rows.
 */
export const PhoneLargeText: Story = {
  render: () => <Blocks textScale={2} />,
  play: async ({ canvasElement }) => {
    await expectAllFit(canvasElement, PHONE);
    await atViewport(PHONE.width, PHONE.height, async () => {
      await layoutSettled();
      const roots = worstCaseRoots(canvasElement);
      expect(roots).toHaveLength(BLOCKS.length);
      const failures = roots.flatMap((root, index) =>
        controlsSpill(root, BLOCKS[index]?.[0] ?? String(index))
      );
      if (failures.length > 0) {
        throw new Error(`buttons and separators:\n${failures.join("\n")}`);
      }
    });
  },
};
