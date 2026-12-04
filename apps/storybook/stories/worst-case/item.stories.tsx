import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@keystoneui/react/item";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  DEMO_PEOPLE,
  FILE_NAMES,
  LABELS,
  WORST_CASE_PEOPLE,
  type WorstCasePerson,
} from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { expectNoOverlap } from "./geometry";

/**
 * Item under worst-case data, at 320px, in a 280px sidebar, in RTL and at
 * 200% text.
 *
 * What Item renders, and where it comes from:
 *
 * | Value       | Source                    | Limit                       |
 * | ----------- | ------------------------- | --------------------------- |
 * | title       | `ItemTitle` children      | none found                  |
 * | description | `ItemDescription` children| two lines (`line-clamp-2`)  |
 * | media       | `ItemMedia` children      | fixed box                   |
 * | actions     | `ItemActions` children    | none found                  |
 *
 * The rows are an invite list (the settings-02 people page): a name, or only
 * an email for a pending invite, a role, and Resend and Revoke. Blocks also
 * restyle the title: `OverriddenTitles` keeps their one-line ellipsis and
 * line-clamp overrides honest.
 */
const meta = {
  title: "Testing/Worst case/Item",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Invite({ person }: { person: WorstCasePerson }) {
  const description = [person.email, person.role].filter(Boolean).join(" · ");
  return (
    <Item role="listitem" size="sm">
      <ItemMedia>
        <Avatar size="sm">
          <AvatarFallback>{person.initials ?? "?"}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {person.name ?? person.email}
          {person.status === "invited" ? (
            <Badge variant="secondary">Invited</Badge>
          ) : null}
        </ItemTitle>
        <ItemDescription>{description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button size="sm" variant="outline">
          Resend
        </Button>
      </ItemActions>
    </Item>
  );
}

function Invites({ people }: { people: readonly WorstCasePerson[] }) {
  return (
    <ItemGroup>
      {people.map((person) => (
        <Invite key={person.id} person={person} />
      ))}
    </ItemGroup>
  );
}

/** No spill, and no title or description text under the row's actions. */
async function expectItemsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const item of root.querySelectorAll('[data-slot="item"]')) {
      const actions = item.querySelector('[data-slot="item-actions"]');
      if (!actions) {
        continue;
      }
      for (const slot of ["item-title", "item-description"]) {
        const part = item.querySelector(`[data-slot="${slot}"]`);
        if (part) {
          expectNoOverlap(part, actions);
        }
      }
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Invites people={DEMO_PEOPLE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectItemsHold(canvasElement);
    // Kind data: one line per title, the badge beside the name.
    const [root] = worstCaseRoots(canvasElement);
    for (const title of root.querySelectorAll('[data-slot="item-title"]')) {
      const lines = new Set(
        [...title.querySelectorAll("*"), title].map(
          (el) => el.getBoundingClientRect().top
        )
      );
      // biome-ignore lint/performance/noAwaitInLoops: one title at a time
      await expect(title.getBoundingClientRect().height).toBeLessThan(30);
      await expect(lines.size).toBeLessThanOrEqual(2);
    }
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Invites people={WORST_CASE_PEOPLE} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Invites people={WORST_CASE_PEOPLE} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Invites people={WORST_CASE_PEOPLE} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectItemsHold(canvasElement);
    // A clamped description can be read in full.
    const [root] = worstCaseRoots(canvasElement);
    const description = root.querySelector(
      '[data-slot="item-description"]'
    ) as HTMLElement;
    await expect(description.title).toBe(
      `${WORST_CASE_PEOPLE[0].email} · ${WORST_CASE_PEOPLE[0].role}`
    );
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Invites people={WORST_CASE_PEOPLE.slice(0, 4)} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectItemsHold(canvasElement);
  },
};

/**
 * Titles restyled the way blocks and stories do it: a one-line ellipsis
 * (`block` plus nowrap, the settings-02 invite email) and `line-clamp-1`.
 * Each must stop at the content column and end in an ellipsis.
 */
export const OverriddenTitles: Story = {
  render: () => (
    <WorstCaseFrame>
      <ItemGroup>
        <Item role="listitem" size="sm">
          <ItemContent>
            <ItemTitle
              className="block min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
              data-testid="one-line"
              title={WORST_CASE_PEOPLE[1].email}
            >
              {WORST_CASE_PEOPLE[1].email}
            </ItemTitle>
            <ItemDescription>Invited 12 days ago</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button size="sm" variant="outline">
              Resend
            </Button>
          </ItemActions>
        </Item>
        <Item role="listitem" size="sm">
          <ItemContent>
            <ItemTitle className="line-clamp-1" data-testid="clamped">
              {FILE_NAMES.document} {LABELS.frenchExpansion}
            </ItemTitle>
          </ItemContent>
          <ItemActions>
            <Button size="sm" variant="outline">
              Open
            </Button>
          </ItemActions>
        </Item>
      </ItemGroup>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectItemsHold(canvasElement);
    const [root] = worstCaseRoots(canvasElement);
    for (const id of ["one-line", "clamped"]) {
      const title = root.querySelector(`[data-testid="${id}"]`) as HTMLElement;
      const content = title.parentElement as HTMLElement;
      // Stops at the content column, one line tall, and really clips.
      // biome-ignore lint/performance/noAwaitInLoops: one override at a time
      await expect(title.getBoundingClientRect().right).toBeLessThanOrEqual(
        content.getBoundingClientRect().right + 1
      );
      await expect(title.getBoundingClientRect().height).toBeLessThan(24);
      await expect(title.scrollHeight + title.scrollWidth).toBeGreaterThan(
        title.clientHeight + title.clientWidth
      );
    }
  },
};
