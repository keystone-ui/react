import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
  MessageTyping,
  MessageTypingDots,
} from "@keystoneui/react/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RotateCcw, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  EMAILS,
  HANDLES,
  INITIALS,
  LONG_DESCRIPTION,
  NAMES,
  URLS,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { textRects } from "./geometry";
import { scrollsSideways } from "./readable";

/**
 * Message (and the MessageScroller it lives in) under worst-case data.
 *
 * What a turn renders, and where it comes from:
 *
 * | Value         | Source                               | Limit               |
 * | ------------- | ------------------------------------ | ------------------- |
 * | author, time  | `MessageHeader` children             | none found          |
 * | message text  | `BubbleContent` children             | none found; wraps   |
 * | footer status | `MessageFooter` children             | one 24px row        |
 * | who is typing | `MessageTyping` children             | none found          |
 * | avatar        | `MessageAvatar` (an Avatar)          | 32px                |
 *
 * MessageScroller renders no data of its own; it is here because its
 * viewport scrolls on both axes (`overflow-y: auto` makes `overflow-x` auto),
 * so a turn that is too wide shows up as a sideways scrollbar there, which
 * `expectNoOverflow` exempts. The plays assert it does not scroll sideways.
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), Empty, One.
 */
const meta = {
  title: "Testing/Worst case/Message",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Turn {
  align?: "start" | "end";
  author: string;
  footer?: ReactNode;
  id: string;
  initials: string;
  text: string;
  time: string;
}

const DEMO_TURNS: Turn[] = [
  {
    id: "demo-1",
    author: "Support agent",
    initials: "AG",
    time: "09:41",
    text: "Refunds reach the card in 3 to 5 working days.",
  },
  {
    id: "demo-2",
    align: "end",
    author: "You",
    initials: "OM",
    time: "09:42",
    text: "Thanks!",
    footer: "Read 09:42",
  },
];

/** The authors and footers that break a chat: no display name, a handle. */
const WORST_TURNS: Turn[] = [
  {
    id: "worst-1",
    author: EMAILS.long,
    initials: "BF",
    time: "09:41",
    text: `The invoice link is ${URLS.long} and the duplicate charges are listed below.`,
  },
  {
    id: "worst-2",
    align: "end",
    author: NAMES.longHyphenated,
    initials: INITIALS.longHyphenated,
    time: "09:42",
    text: LONG_DESCRIPTION.split("\n\n")[0],
    footer: `Delivered · Read by ${NAMES.withSuffix} and 3 others`,
  },
  {
    id: "worst-3",
    author: HANDLES.longest,
    initials: "TH",
    time: "Yesterday at 23:59",
    text: "ok",
    footer: (
      <>
        <Button aria-label="Good answer" size="icon-xs" variant="ghost">
          <ThumbsUp />
        </Button>
        <Button aria-label="Regenerate" size="icon-xs" variant="ghost">
          <RotateCcw />
        </Button>
      </>
    ),
  },
];

function ChatTurn({ turn }: { turn: Turn }) {
  return (
    <Message align={turn.align}>
      <MessageAvatar>
        <Avatar size="sm">
          <AvatarFallback>{turn.initials}</AvatarFallback>
        </Avatar>
      </MessageAvatar>
      <MessageContent>
        <MessageHeader>
          {turn.author} <span className="font-normal">· {turn.time}</span>
        </MessageHeader>
        <Bubble variant={turn.align === "end" ? "default" : "muted"}>
          <BubbleContent>{turn.text}</BubbleContent>
        </Bubble>
        {turn.footer ? <MessageFooter>{turn.footer}</MessageFooter> : null}
      </MessageContent>
    </Message>
  );
}

/** A conversation in a scroller, the way a chat screen holds it. */
function Chat({ turns, typing }: { turns: Turn[]; typing?: ReactNode }) {
  return (
    <MessageScrollerProvider>
      <MessageScroller className="h-[32rem]">
        <MessageScrollerViewport>
          <MessageScrollerContent className="p-3">
            {turns.map((turn) => (
              <MessageScrollerItem key={turn.id} messageId={turn.id}>
                <ChatTurn turn={turn} />
              </MessageScrollerItem>
            ))}
            {typing ? (
              <MessageScrollerItem messageId="typing">
                {typing}
              </MessageScrollerItem>
            ) : null}
          </MessageScrollerContent>
        </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

const TYPING = (
  <MessageTyping data-testid="typing">
    <b>
      {NAMES.longHyphenated}, {NAMES.withSuffix}
    </b>{" "}
    and 3 others are typing…
  </MessageTyping>
);

/**
 * Nothing spills, the scroller does not scroll sideways, each footer fits
 * its row, and "is typing…" runs on from the names as one sentence.
 */
async function expectReadableChat(root: HTMLElement) {
  await layoutSettled();
  const viewport = root.querySelector(
    '[data-slot="message-scroller-viewport"]'
  ) as HTMLElement;
  await expect(scrollsSideways(viewport)).toBe(false);

  // A footer is one fixed row: its content must not run past it.
  const footers = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="message-footer"]'),
  ];
  await expect(
    footers.filter((footer) => footer.scrollHeight > footer.clientHeight + 1)
      .length
  ).toBe(0);

  // A long name takes the header's whole line and the time drops under it,
  // whole, rather than both squeezing into columns side by side. The time
  // only breaks when it is wider than a whole line itself.
  const times = [
    ...root.querySelectorAll<HTMLElement>(
      '[data-slot="message-header"] > span'
    ),
  ];
  const lineOf = (time: HTMLElement) => {
    const header = time.parentElement as HTMLElement;
    const style = getComputedStyle(header);
    return (
      header.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight)
    );
  };
  await expect(
    times
      .filter(
        (time) =>
          new Set(textRects(time).map((rect) => Math.round(rect.top))).size >
            1 && time.getBoundingClientRect().width < lineOf(time) - 1
      )
      .map((time) => time.textContent)
  ).toEqual([]);

  // "… are typing…" continues on the names' last line, as a sentence does.
  const typing = root.querySelector('[data-testid="typing"]');
  if (typing) {
    const names = typing.querySelector("b") as HTMLElement;
    const rest = typing.lastChild as Text;
    const range = document.createRange();
    range.selectNodeContents(rest);
    const namesLines = names.getClientRects();
    const lastNameLine = namesLines.item(namesLines.length - 1);
    const firstRestLine = range.getClientRects().item(0);
    await expect(
      Math.abs((firstRestLine?.top ?? 0) - (lastNameLine?.top ?? 0))
    ).toBeLessThan(2);
  }
  expectNoOverflow(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chat
        turns={DEMO_TURNS}
        typing={
          <MessageTyping data-testid="typing">
            <b>Oliver</b> is typing…
          </MessageTyping>
        }
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableChat(worstCaseRoot(canvasElement));
  },
};

/**
 * An email for a display name, a long name with a long paragraph and a
 * footer naming who read it, a handle with icon actions, and two long names
 * typing at once.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chat turns={WORST_TURNS} typing={TYPING} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableChat(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Chat
        turns={[
          ...WORST_TURNS,
          {
            id: "worst-rtl",
            author: NAMES.rtl,
            initials: INITIALS.rtl,
            time: "09:43",
            text: "تم استرداد المبلغ، شكرا لك!",
            footer: `تمت القراءة بواسطة ${NAMES.rtl}`,
          },
        ]}
        typing={TYPING}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableChat(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Chat turns={WORST_TURNS} typing={TYPING} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableChat(worstCaseRoot(canvasElement));
  },
};

/** A conversation with no turns yet: the scroller holds nothing sideways. */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chat turns={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableChat(root);
    await expect(root.querySelectorAll('[data-slot="message"]').length).toBe(0);
  },
};

/** One turn, one-letter author and one-word reply; dots-only typing. */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chat
        turns={[
          {
            id: "one",
            author: NAMES.oneLetter,
            initials: INITIALS.oneLetter,
            time: "09:41",
            text: "k",
            footer: "Read",
          },
        ]}
        typing={
          <Message>
            <MessageAvatar>
              <Avatar size="sm">
                <AvatarFallback>{INITIALS.oneLetter}</AvatarFallback>
              </Avatar>
            </MessageAvatar>
            <MessageContent>
              <MessageTyping aria-label={`${NAMES.oneLetter} is typing`}>
                <MessageTypingDots />
              </MessageTyping>
            </MessageContent>
          </Message>
        }
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableChat(worstCaseRoot(canvasElement));
  },
};
