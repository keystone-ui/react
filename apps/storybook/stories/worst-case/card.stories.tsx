import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES, IDS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { expectNoOverlap } from "./geometry";

/**
 * Card under worst-case data, at 320px, in a 280px sidebar, in RTL and at
 * 200% text.
 *
 * What Card renders, and where it comes from:
 *
 * | Value       | Source                | Limit      |
 * | ----------- | --------------------- | ---------- |
 * | title       | `CardTitle` children  | none found |
 * | description | `CardDescription`     | none found |
 * | action      | `CardAction` children | none found |
 * | content     | `CardContent`         | none found |
 * | footer      | `CardFooter`          | none found |
 *
 * The root is `overflow-hidden`, so a spill is clipped rather than painted
 * past the edge: the plays check the card's own box and the action's.
 */
const meta = {
  title: "Testing/Worst case/Card",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface CardData {
  action?: string;
  description: string;
  title: string;
}

const DEMO: CardData[] = [
  {
    title: "Team members",
    description: "Invite your team to collaborate on this project.",
    action: "Invite",
  },
];

/**
 * A shared file (an unbreakable camera name) with its owner's long email, a
 * link card titled by its URL with no action, and a record keyed by its id.
 */
const WORST: CardData[] = [
  {
    title: FILE_NAMES.camera,
    description: `Shared with ${EMAILS.long}`,
    action: "Share",
  },
  { title: URLS.long, description: LABELS.longJobTitle },
  {
    title: `Payment ${IDS.uuid}`,
    description: EMAILS.plusAddressed,
    action: "Refund",
  },
];

function Cards({ cards }: { cards: CardData[] }) {
  return (
    <div className="flex flex-col gap-4">
      {cards.map((card) => (
        <Card key={card.title} size="sm">
          <CardHeader>
            <CardTitle>{card.title}</CardTitle>
            <CardDescription>{card.description}</CardDescription>
            {card.action ? (
              <CardAction>
                <Button size="sm" variant="outline">
                  {card.action}
                </Button>
              </CardAction>
            ) : null}
          </CardHeader>
          <CardContent>
            <p>Last opened 12 days ago.</p>
          </CardContent>
          <CardFooter className="gap-2">
            <Button size="sm" variant="outline">
              Cancel
            </Button>
            <Button size="sm">Open</Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

/** No spill, and every action whole, inside its card and clear of the text. */
async function expectCardsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const card of root.querySelectorAll('[data-slot="card"]')) {
      const action = card.querySelector('[data-slot="card-action"]');
      if (!action) {
        continue;
      }
      const cardBox = card.getBoundingClientRect();
      const actionBox = action.getBoundingClientRect();
      // biome-ignore lint/performance/noAwaitInLoops: one card at a time
      await expect(actionBox.left).toBeGreaterThanOrEqual(cardBox.left);
      await expect(actionBox.right).toBeLessThanOrEqual(cardBox.right);
      for (const slot of ["card-title", "card-description"]) {
        expectNoOverlap(
          card.querySelector(`[data-slot="${slot}"]`) as Element,
          action
        );
      }
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Cards cards={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectCardsHold(canvasElement);
    // Kind data keeps the header's two columns: the action beside the title,
    // at the end of the row, and the title on one line.
    const [root] = worstCaseRoots(canvasElement);
    const header = root.querySelector('[data-slot="card-header"]') as Element;
    const title = root.querySelector('[data-slot="card-title"]') as Element;
    const action = root.querySelector('[data-slot="card-action"]') as Element;
    const headerBox = header.getBoundingClientRect();
    const headerEnd =
      headerBox.right -
      Number.parseFloat(getComputedStyle(header).paddingRight);
    await expect(action.getBoundingClientRect().right).toBeCloseTo(
      headerEnd,
      0
    );
    await expect(action.getBoundingClientRect().top).toBeCloseTo(
      title.getBoundingClientRect().top,
      0
    );
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Cards cards={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Cards cards={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Cards cards={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectCardsHold(canvasElement);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Cards cards={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectCardsHold(canvasElement);
  },
};
