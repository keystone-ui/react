import { Button } from "@keystoneui/react/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@keystoneui/react/empty";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchIcon } from "lucide-react";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * Empty under worst-case data, at 320px, in a 280px sidebar, in RTL and at
 * 200% text.
 *
 * What Empty renders, and where it comes from:
 *
 * | Value       | Source                     | Limit                 |
 * | ----------- | -------------------------- | --------------------- |
 * | media       | `EmptyMedia` children      | fixed box             |
 * | title       | `EmptyTitle` children      | header `max-w-sm`     |
 * | description | `EmptyDescription`         | header `max-w-sm`     |
 * | content     | `EmptyContent` children    | `max-w-sm`            |
 *
 * A no-results state echoes what was searched for, and that can be a pasted
 * URL or an email.
 */
const meta = {
  title: "Testing/Worst case/Empty",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function NoResults({ query, email }: { email: string; query: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>No results for “{query}”</EmptyTitle>
        <EmptyDescription>
          Nothing shared with {email} matches. Check the spelling or clear the
          filters.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm" variant="outline">
          Clear filters
        </Button>
      </EmptyContent>
    </Empty>
  );
}

async function expectEmptyHolds(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <NoResults email="olivia@example.com" query="invoices" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEmptyHolds(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <NoResults email={EMAILS.long} query={URLS.long} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <NoResults email={EMAILS.long} query={URLS.long} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <NoResults email={EMAILS.long} query={URLS.long} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectEmptyHolds(canvasElement);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <NoResults email={EMAILS.long} query={URLS.long} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEmptyHolds(canvasElement);
  },
};
