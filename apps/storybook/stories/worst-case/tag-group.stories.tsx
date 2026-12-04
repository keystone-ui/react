import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { TagGroup, TagGroupItem } from "@keystoneui/react/tag-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { INITIALS, LABELS, NAMES, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis } from "./readable";

/**
 * TagGroup under worst-case data, at 320px: removable items with avatar
 * fallbacks (the image failed) and labels from the app.
 *
 * | Value    | Source                        | Limit                        |
 * | -------- | ----------------------------- | ---------------------------- |
 * | label    | the app                       | cut, full text as title      |
 * | initials | the app (AvatarFallback text) | rendered as given            |
 * | items    | the app                       | the group wraps              |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/TagGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Person {
  initials: string;
  name: string;
}

function People({ people }: { people: readonly Person[] }) {
  return (
    <TagGroup aria-label="People" onRemove={() => undefined}>
      {people.map((person) => (
        <TagGroupItem key={person.name} value={person.name}>
          <Avatar size="xs">
            <AvatarFallback>{person.initials}</AvatarFallback>
          </Avatar>
          {person.name}
        </TagGroupItem>
      ))}
    </TagGroup>
  );
}

/** Nothing spills and every cut label has its full text as a title. */
async function expectGroup(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
}

function frame(people: readonly Person[], dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <People people={people} />
    </WorstCaseFrame>
  );
}

/** The with-avatars demo's people, with the initials it now derives. */
const DEMO: Person[] = [
  { initials: "F", name: "Fred" },
  { initials: "M", name: "Michael" },
  { initials: "J", name: "Jane" },
];

export const Demo: Story = {
  render: frame(DEMO),
  play: async ({ canvasElement }) => {
    await expectGroup(worstCaseRoot(canvasElement));
  },
};

const WORST: Person[] = [
  { initials: INITIALS.widest, name: LABELS.longTag },
  { initials: "F", name: NAMES.emojiFirst },
  { initials: "D", name: NAMES.lowercase },
  { initials: "Đ", name: NAMES.stackedDiacritics },
];

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    await expectGroup(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: frame(WORST, undefined, 2),
};

export const One: Story = {
  render: frame([{ initials: "J", name: NAMES.oneLetter }]),
  play: async ({ canvasElement }) => {
    await expectGroup(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: frame([]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectGroup(root);
    await expect(
      root.querySelectorAll('[data-slot="tag-group-item"]')
    ).toHaveLength(0);
  },
};

export const Huge: Story = {
  render: frame(
    TAGS.map((name) => ({ initials: name[0].toUpperCase(), name }))
  ),
  play: async ({ canvasElement }) => {
    await expectGroup(worstCaseRoot(canvasElement));
  },
};
