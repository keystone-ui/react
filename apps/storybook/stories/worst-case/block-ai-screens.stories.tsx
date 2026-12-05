import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import { AgentPlanSteps } from "../../../docs/demos/blocks/agent-01/agent-plan";
import { AgentSession } from "../../../docs/demos/blocks/agent-01/agent-session";
import type {
  AgentPlanStep,
  AgentSessionState,
  AgentSource,
} from "../../../docs/demos/blocks/agent-01/agent-session-data";
import { ChatScreen } from "../../../docs/demos/blocks/chat-01/chat-screen";
import type { ChatTurnEntry } from "../../../docs/demos/blocks/chat-01/chat-thread-data";
import {
  ChatDayMarker,
  ChatTurn,
} from "../../../docs/demos/blocks/chat-01/chat-turn";
import {
  catchKeyWarnings,
  expectBlockHolds,
  keyWarnings,
  openAllRows,
} from "./ai-blocks";
import {
  COUNTS,
  FILE_NAMES,
  LONG_DESCRIPTION,
  manyItems,
  URLS,
} from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { atViewport } from "./geometry";
import { endIsVisible, isCut, visibleText } from "./readable";

/**
 * The two AI screens under worst-case data: chat-01's turns and agent-01's
 * session, rendered from their exported parts at 320px, in RTL and at 200%
 * text, with every step opened.
 *
 * What the screens render, and where it comes from:
 *
 * | Value                   | Source                         | Limit        |
 * | ----------------------- | ------------------------------ | ------------ |
 * | message text            | the person, the model          | none found   |
 * | file names and sizes    | the files sent                 | 4 files      |
 * | day labels              | the thread                     | none found   |
 * | think and tool times    | measured, in seconds           | none found   |
 * | commands and file paths | the agent's tool calls         | none found   |
 * | source titles and URLs  | the model                      | none found   |
 * | approval command        | the agent                      | none found   |
 * | plan step titles, count | the agent                      | none found   |
 *
 * The worst case: four files with long names (two of them "image.png"), a
 * multi-line message with a URL, a 12-minute think, float tool times, a
 * monorepo path edited, a page cited twice, one source, an approval for a
 * command longer than the screen, and a one-step plan.
 */
const meta = {
  title: "Testing/Worst case/Blocks/AI screens",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
  beforeEach: catchKeyWarnings,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEEP_FILE =
  "packages/ui/src/components/data-table/cells/currency-cell-formatter.tsx";
const LONG_COMMAND =
  "pnpm --filter=@acme/storefront-checkout-experience exec prisma migrate deploy --schema=packages/database/prisma/schema.prisma";

function frame(
  children: ReactNode,
  width: FrameWidth = "phone",
  dir?: "rtl",
  textScale?: 1 | 2
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      {children}
    </WorstCaseFrame>
  );
}

/** The three conditions every screen runs under, from one render. */
function conditions(make: () => ReactNode) {
  return {
    phone: { render: frame(make()) },
    rtl: { render: frame(make(), "phone", "rtl") },
    largeText: { render: frame(make(), "phone", undefined, 2) },
  };
}

/** At a phone's viewport, opens every step and checks the screen. */
async function expectScreenHolds(canvasElement: HTMLElement) {
  const root = worstCaseRoot(canvasElement);
  await atViewport(320, 800, async () => {
    await openAllRows(root);
    await expectBlockHolds(root);
  });
  await expect(keyWarnings).toEqual([]);
  return root;
}

const flat = (element: Element) =>
  visibleText(element).replace(/\s+/g, " ").trim();

// Accessible names go through this helper rather than `name:` object
// literals, which lint:stories-demos would read as story names.
const named = (accessibleName: RegExp) => ({ name: accessibleName });

// ---------------------------------------------------------------------------
// chat-01
// ---------------------------------------------------------------------------

const turn = (
  id: string,
  author: ChatTurnEntry["author"],
  text: string,
  extra: Partial<ChatTurnEntry> = {}
): ChatTurnEntry => ({
  author,
  id,
  kind: "turn",
  state: "done",
  text,
  time: "23:59",
  ...extra,
});

const CHAT_TURNS: ChatTurnEntry[] = [
  turn(
    "files",
    "me",
    `Both charges are on these.\nThe second one links to ${URLS.long}`,
    {
      files: [
        {
          name: FILE_NAMES.document,
          size: 26_214_400,
          type: "application/pdf",
        },
        { name: FILE_NAMES.camera, size: 4_812_000, type: "image/heic" },
        // Two pasted screenshots: browsers name both "image.png".
        { name: "image.png", size: 0, type: "image/png" },
        { name: "image.png", size: 412_000, type: "image/png" },
      ],
    }
  ),
  turn("reply", "assistant", LONG_DESCRIPTION, {
    liked: true,
    state: "stopped",
  }),
];

const chat = conditions(() => (
  <div className="h-[1600px]">
    <MessageScrollerProvider>
      <MessageScroller>
        <MessageScrollerViewport aria-label="Conversation">
          <MessageScrollerContent className="gap-5 px-4 pt-4 pb-6">
            <ChatDayMarker label="Wednesday, 31 December 2025, a long day" />
            {CHAT_TURNS.map((entry) => (
              <ChatTurn
                canRetry={entry.id === "reply"}
                key={entry.id}
                onRetry={() => undefined}
                onToggleLike={() => undefined}
                turn={entry}
              />
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
      </MessageScroller>
    </MessageScrollerProvider>
  </div>
));

/**
 * Four files with long names, two named "image.png", a multi-line message
 * with a URL and a stopped reply. Every file card fits the thread and keeps
 * its name's end and extension in view.
 */
export const ChatWorstCase: Story = {
  ...chat.phone,
  play: async ({ canvasElement }) => {
    const root = await expectScreenHolds(canvasElement);
    const names = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="attachment-title"]'),
    ];
    await expect(names.map((name) => name.title)).toEqual([
      FILE_NAMES.document,
      FILE_NAMES.camera,
      "image.png",
      "image.png",
    ]);
    await expect(names.filter((name) => !endIsVisible(name))).toEqual([]);
    await expect(within(root).getByText("Stopped")).toBeVisible();
  },
};

export const ChatWorstCaseRtl: Story = {
  ...chat.rtl,
  play: async ({ canvasElement }) => {
    await expectScreenHolds(canvasElement);
  },
};

export const ChatWorstCaseLargeText: Story = {
  ...chat.largeText,
  play: async ({ canvasElement }) => {
    await expectScreenHolds(canvasElement);
  },
};

/**
 * The whole screen, header to prompt, with its own data at 200% text on a
 * phone: the header's name and New chat share one row.
 */
export const ChatScreenLargeText: Story = {
  render: frame(
    <div className="h-[1600px]">
      <ChatScreen />
    </div>,
    "phone",
    undefined,
    2
  ),
  play: async ({ canvasElement }) => {
    await expectScreenHolds(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// agent-01
// ---------------------------------------------------------------------------

const GUIDE: AgentSource = {
  title: "Intl.NumberFormat",
  url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat",
};

const WORST_PLAN: AgentPlanStep[] = [
  {
    id: "only",
    status: "running",
    title: `Move ${DEEP_FILE} onto the shared Intl.NumberFormat cache`,
  },
];

const WORST_SESSION: AgentSessionState = {
  entries: [
    {
      id: "event",
      kind: "event",
      text: `Session resumed from ${URLS.long}`,
    },
    {
      id: "task",
      kind: "user",
      time: "23:59",
      text: `Checkout got slow after Tuesday's deploy.\nRepro:\n1. Add 40 items\n2. Open ${URLS.long}`,
    },
    {
      id: "reply",
      kind: "agent",
      time: "00:12",
      parts: [
        {
          id: "think-long",
          kind: "reasoning",
          running: false,
          seconds: 754.3,
          text: LONG_DESCRIPTION,
        },
        {
          id: "edit",
          kind: "tool",
          action: "edit",
          diff: true,
          output: `- const format = new Intl.NumberFormat(locale)\n+ const format = cachedFormat(locale, ${URLS.long})`,
          // Times measured as floats.
          seconds: 0.1 + 0.2,
          state: "done",
          target: DEEP_FILE,
        },
        {
          id: "migrate",
          kind: "tool",
          action: "run",
          output: manyItems(
            COUNTS.pageSize,
            (index) => `applied ${index + 1}`
          ).join("\n"),
          seconds: 1340,
          state: "done",
          target: LONG_COMMAND,
        },
        {
          id: "denied",
          kind: "tool",
          action: "run",
          output: "",
          seconds: 0,
          state: "denied",
          target: `rm -rf ${DEEP_FILE}`,
        },
        // The same page cited twice, as a search often returns it.
        { id: "sources", kind: "sources", sources: [GUIDE, GUIDE] },
        {
          id: "text",
          kind: "text",
          text: `Found it.\n\nEvery row builds its own formatter:\n${DEEP_FILE}`,
        },
        {
          id: "approval",
          kind: "approval",
          command: LONG_COMMAND,
          description:
            "Applies 3 pending migrations to the staging database. They cannot be rolled back without a restore.",
        },
      ],
    },
  ],
  plan: WORST_PLAN,
};

const agent = conditions(() => (
  <div className="flex flex-col gap-4">
    <div className="h-[2400px]">
      <AgentSession initialSession={WORST_SESSION} />
    </div>
    <AgentPlanSteps plan={WORST_PLAN} />
  </div>
));

/**
 * A 12-minute think, float tool times, a monorepo path edited, a long
 * command run, a page cited twice, multi-line messages, an approval for a
 * command longer than the screen and a one-step plan.
 */
export const AgentWorstCase: Story = {
  ...agent.phone,
  play: async ({ canvasElement }) => {
    const root = await expectScreenHolds(canvasElement);
    const titles = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="trace-title"]'),
    ].map((title) => title.title);
    await expect(titles).toContain("Thought for 12m 34s");
    await expect(titles).toContain(`Edited ${DEEP_FILE}`);
    await expect(titles).toContain("Used 1 source");
    const times = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="trace-description"]'),
    ].map((time) => time.title);
    await expect(times).toEqual(["0.3s", "22m 20s"]);

    // The edited file's name stays in view.
    const edited = within(root).getByTitle(`Edited ${DEEP_FILE}`);
    await expect(endIsVisible(edited)).toBe(true);

    // Line breaks in a message survive.
    const task = within(root).getByText(/Checkout got slow/);
    await expect(getComputedStyle(task).whiteSpace).toBe("pre-wrap");

    // The whole command waiting for approval is in view.
    const approval = within(root).getByRole(
      "group",
      named(new RegExp(`Run ${LONG_COMMAND.slice(0, 20)}`))
    );
    await expect(flat(approval)).toContain(LONG_COMMAND);

    await expect(
      within(root).getAllByText("0 of 1 step done").length
    ).toBeGreaterThan(0);

    // A phone at normal text size keeps the agent's avatar.
    await expect(
      root.querySelector('[data-slot="message-avatar"]')
    ).toBeVisible();
  },
};

export const AgentWorstCaseRtl: Story = {
  ...agent.rtl,
  play: async ({ canvasElement }) => {
    await expectScreenHolds(canvasElement);
  },
};

/**
 * With 200% text the thread is narrower than 16rem, so the agent's avatar
 * gives its column to the approval, whose Approve would not fit beside it.
 */
export const AgentWorstCaseLargeText: Story = {
  ...agent.largeText,
  play: async ({ canvasElement }) => {
    const root = await expectScreenHolds(canvasElement);
    await expect(
      root.querySelector('[data-slot="message-avatar"]')
    ).not.toBeVisible();
  },
};

/**
 * The session's own header on a 320px phone, where Plan and Restart share
 * the title's row. A touch screen never shows a `title` tooltip, so the
 * title and the status wrap onto a second line instead of cutting.
 */
export const AgentHeaderPhone: Story = {
  render: frame(
    <div className="h-[800px]">
      <AgentSession />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 800, async () => {
      const header = root.querySelector("header");
      await expect(header).not.toBeNull();
      const title = within(header as HTMLElement).getByRole("heading", {
        level: 1,
      });
      const status = title.nextElementSibling as HTMLElement;
      const cut = [title, status].filter(
        (line) => isCut(line) || line.scrollHeight - line.clientHeight > 1
      );
      await expect(cut.map((line) => line.textContent)).toEqual([]);
      await expectBlockHolds(root);
    });
  },
};

/** 1,284 plan steps: the count reads with separators. */
export const AgentPlanHuge: Story = {
  render: frame(
    <AgentPlanSteps
      plan={manyItems(COUNTS.huge, (index) => ({
        id: `step-${index}`,
        status:
          index < COUNTS.huge - 1 ? ("done" as const) : ("running" as const),
        title: `Migrate file ${index + 1}`,
      }))}
    />
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByText("1,283 of 1,284 steps done")
    ).toBeVisible();
  },
};
