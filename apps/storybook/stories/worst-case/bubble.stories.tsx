import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@keystoneui/react/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@keystoneui/react/message";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, LONG_DESCRIPTION, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectNotClipped } from "./readable";

/**
 * Bubble under worst-case data, in a Message at 320px.
 *
 * What Bubble renders, and where it comes from:
 *
 * | Value        | Source                         | Limit                       |
 * | ------------ | ------------------------------ | --------------------------- |
 * | message text | `BubbleContent` children       | none found; 80% of the row  |
 * | code         | a `pre` a markdown reply holds | none found                  |
 * | reactions    | `BubbleReactions` children     | none found; absolute pill   |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One.
 */
const meta = {
  title: "Testing/Worst case/Bubble",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A line of code as a markdown renderer emits it: a `pre` around `code`. */
const CODE = `curl -sS -H "Authorization: Bearer $TOKEN" "${URLS.long}" | jq '.invoices[] | select(.attempts > 3)'`;

const REACTIONS = [
  ["👍", 12],
  ["❤️", 3],
  ["😂", 1],
  ["🎉", 1284],
] as const;

function Reactions({
  items,
}: {
  items: readonly (readonly [string, number])[];
}) {
  return (
    <BubbleReactions
      aria-label={`Reactions: ${items.map(([emoji, count]) => `${emoji} ${count}`).join(", ")}`}
      data-testid="reactions"
      role="group"
    >
      {items.map(([emoji, count]) => (
        <span aria-hidden="true" key={emoji}>
          {emoji} {count.toLocaleString("en-US")}
        </span>
      ))}
    </BubbleReactions>
  );
}

function Turn({
  children,
  align,
}: {
  align?: "start" | "end";
  children: React.ReactNode;
}) {
  return (
    <Message align={align}>
      <MessageAvatar>
        <Avatar size="sm">
          <AvatarFallback>AW</AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageContent>{children}</MessageContent>
    </Message>
  );
}

/**
 * Nothing spills or is clipped, and every reaction keeps its count on the
 * line of its emoji. A pill wider than its bubble wraps whole reactions onto
 * another row (how many rows depends on the emoji font: Apple Color Emoji on
 * macOS, Noto Color Emoji on Linux). Its extra rows take height in the
 * bubble, so however many rows it has, it hangs past the bubble no further
 * than one row's three quarters, and cannot cover the next turn.
 */
async function expectReadableBubbles(root: HTMLElement) {
  await layoutSettled();
  const reactions = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="bubble-reactions"] > *'),
  ];
  await expect(reactions.length).toBeGreaterThan(0);
  await expect(
    reactions
      .filter(
        (reaction) =>
          reaction.getBoundingClientRect().height >
          Number.parseFloat(getComputedStyle(reaction).lineHeight) * 1.5
      )
      .map((reaction) => reaction.textContent)
  ).toEqual([]);
  const hangs = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="bubble-reactions"]'),
  ].map((pill) => {
    const style = getComputedStyle(pill);
    const oneRow =
      (pill.firstElementChild?.getBoundingClientRect().height ?? 0) +
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom);
    const bubble = pill.parentElement?.getBoundingClientRect();
    const hang = pill.getBoundingClientRect().bottom - (bubble?.bottom ?? 0);
    return hang - oneRow * 0.75;
  });
  await expect(hangs.filter((excess) => excess > 1)).toEqual([]);
  expectNotClipped(root);
  expectNoOverflow(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-8 p-3">
        <Turn>
          <Bubble>
            <BubbleContent>The refund went through, thank you!</BubbleContent>
            <Reactions
              items={[
                ["👍", 2],
                ["❤️", 1],
              ]}
            />
          </Bubble>
        </Turn>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableBubbles(worstCaseRoot(canvasElement));
  },
};

/**
 * A URL and an email in prose, a pasted paragraph, a line of code in a
 * `pre`, and four reactions with a four-digit count on a two-letter reply.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-8 p-3">
        <Turn>
          <BubbleGroup>
            <Bubble>
              <BubbleContent>
                Send it to {EMAILS.long}, the dashboard is at {URLS.long}
              </BubbleContent>
            </Bubble>
            <Bubble>
              <BubbleContent>{LONG_DESCRIPTION.split("\n\n")[1]}</BubbleContent>
            </Bubble>
            <Bubble>
              <BubbleContent>
                <pre>
                  <code>{CODE}</code>
                </pre>
              </BubbleContent>
            </Bubble>
          </BubbleGroup>
        </Turn>
        <Turn align="end">
          <Bubble variant="default">
            <BubbleContent>{LABELS.germanCompound}</BubbleContent>
          </Bubble>
        </Turn>
        <Turn>
          <Bubble>
            <BubbleContent>ok</BubbleContent>
            <Reactions items={REACTIONS} />
          </Bubble>
        </Turn>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableBubbles(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: () => (
    <WorstCaseFrame dir="rtl">
      <div className="flex flex-col gap-8 p-3">
        <Turn>
          <Bubble>
            <BubbleContent>أرسلها إلى {EMAILS.long} من فضلك</BubbleContent>
          </Bubble>
        </Turn>
        <Turn>
          <Bubble>
            <BubbleContent>حسنا</BubbleContent>
            <Reactions items={REACTIONS} />
          </Bubble>
        </Turn>
      </div>
    </WorstCaseFrame>
  ),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-8 p-3">
        <Turn>
          <Bubble>
            <BubbleContent>
              Send it to {EMAILS.long}, the dashboard is at {URLS.long}
            </BubbleContent>
          </Bubble>
        </Turn>
        <Turn>
          <Bubble>
            <BubbleContent>ok</BubbleContent>
            {/* All four, so the pill must wrap on every emoji font. */}
            <Reactions items={REACTIONS} />
          </Bubble>
        </Turn>
      </div>
    </WorstCaseFrame>
  ),
};

/** One reaction with a count of 1, on a one-letter reply. */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-8 p-3">
        <Turn>
          <Bubble>
            <BubbleContent>k</BubbleContent>
            <Reactions items={[["👍", 1]]} />
          </Bubble>
        </Turn>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableBubbles(worstCaseRoot(canvasElement));
  },
};
