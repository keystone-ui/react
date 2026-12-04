import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@keystoneui/react/hover-card";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDays } from "lucide-react";
import { expect, waitFor } from "storybook/test";
import HoverCardDefault from "../../../docs/demos/hover-card/default";
import HoverCardLinkPreview from "../../../docs/demos/hover-card/link-preview";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
} from "./content-assertions";
import {
  EMAILS,
  HANDLES,
  INITIALS,
  LABELS,
  LONG_DESCRIPTION,
  NAMES,
  URLS,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { popupBySlot } from "./popups";

/**
 * HoverCard under worst-case data, opened by hovering its link in a
 * 320 × 640 viewport.
 *
 * | Value          | Source                                 | Limit      |
 * | -------------- | -------------------------------------- | ---------- |
 * | trigger text   | a handle or link text in a sentence    | none found |
 * | name, bio      | consumer content (docs: profile)       | none found |
 * | link preview   | domain, title and summary (docs)       | none found |
 *
 * Stories: Demo (profile and link preview; also at 200% text), WorstCase (an
 * email as the name, a URL in the bio; LTR, RTL, 200% text), Tall (a pasted
 * bio taller than the screen scrolls inside the card).
 *
 * Hover needs Vitest's real input; when Storybook runs the play, only the
 * closed state is checked.
 */
const meta = {
  title: "Testing/Worst case/HoverCard",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type RealUser = typeof import("vitest/browser").userEvent;

const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;

const card = () =>
  document.querySelector<HTMLElement>('[data-slot="hover-card-content"]');

/** Hovers each trigger in turn and checks the card it opens. */
async function checkOpen(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const user = realUser();
  if (!user) {
    return;
  }
  const triggers = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="hover-card-trigger"]'),
  ];
  await atViewport(320, 640, async () => {
    for (const trigger of triggers) {
      // One card at a time: each closes before the next trigger is hovered.
      // biome-ignore lint/performance/noAwaitInLoops: cards open in turn
      await user.hover(trigger);
      const popup = await popupBySlot("hover-card-content");
      await layoutSettled();
      expectNoOverflow(popup);
      expectInViewport(popup);
      expectContained([popup]);
      expectReadableEllipses(popup);
      // Unhovering can land the pointer on a card that covers the corner at
      // 200% text, which keeps it open by design; Escape closes it either way.
      await user.unhover(trigger);
      await user.keyboard("{Escape}");
      await waitFor(() => expect(card()).toBeNull(), { timeout: 3000 });
    }
  });
}

function Demos() {
  return (
    <div className="flex flex-col gap-4">
      <HoverCardDefault />
      <HoverCardLinkPreview />
    </div>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

interface Person {
  bio: string;
  handle: string;
  initials: string;
  name: string;
}

/** The docs' profile card, with the person passed in. */
function Mention({ person }: { person: Person }) {
  return (
    <p className="text-muted-foreground text-sm">
      Reviewed by{" "}
      <HoverCard>
        <HoverCardTrigger
          className="cursor-pointer font-medium text-foreground underline underline-offset-4"
          href="#person"
        >
          {person.handle}
        </HoverCardTrigger>
        <HoverCardContent className="w-72">
          <div className="flex gap-3">
            <Avatar>
              <AvatarFallback>{person.initials}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium text-sm">{person.name}</p>
              <p className="whitespace-pre-line text-muted-foreground text-sm">
                {person.bio}
              </p>
              <p className="flex items-center gap-1.5 pt-1 text-muted-foreground text-xs">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                Joined March 2024
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>{" "}
      two hours ago.
    </p>
  );
}

/** No display name: the email stands in for it, as many apps do. */
const WORST: Person = {
  name: EMAILS.long,
  handle: HANDLES.longest,
  initials: INITIALS.withSuffix,
  bio: `${LABELS.longJobTitle}. Portfolio: ${URLS.long}`,
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Mention person={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Mention person={{ ...WORST, name: NAMES.rtl }} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Mention person={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/** A pasted bio, taller than a phone screen. */
export const Tall: Story = {
  render: () => (
    <WorstCaseFrame>
      <Mention
        person={{ ...WORST, name: NAMES.withSuffix, bio: LONG_DESCRIPTION }}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};
