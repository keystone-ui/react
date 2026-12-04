import {
  RelativeTime,
  type RelativeTimeProps,
  useRelativeTime,
} from "@keystoneui/react/relative-time";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";

const meta: Meta<typeof RelativeTime> = {
  title: "RelativeTime",
  component: RelativeTime,
};

export default meta;
type Story = StoryObj<typeof RelativeTime>;

const TEST_ONLY: Story["tags"] = ["!dev", "!autodocs"];

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

// ---------------------------------------------------------------------------
// Development stories: dates relative to the moment the story mounts
// ---------------------------------------------------------------------------

/** A date `ms` before the moment the story mounts; negative is in the future. */
function Ago({
  ms,
  ...props
}: Omit<RelativeTimeProps, "date"> & { ms: number }) {
  const [date] = useState(() => Date.now() - ms);
  return <RelativeTime date={date} {...props} />;
}

export const Default: Story = {
  render: () => (
    <p className="text-muted-foreground text-sm">
      Last active{" "}
      <Ago className="font-medium text-foreground" ms={2 * WEEK + DAY} />
    </p>
  ),
};

const STEPS = [
  20 * SECOND,
  5 * MINUTE,
  3 * HOUR,
  DAY,
  3 * DAY,
  WEEK,
  3 * WEEK,
  40 * DAY,
  200 * DAY,
  400 * DAY,
];

export const Numeric: Story = {
  render: () => (
    <table className="text-sm">
      <thead>
        <tr className="text-left text-muted-foreground">
          <th className="pe-6 font-medium">numeric="always"</th>
          <th className="font-medium">numeric="auto"</th>
        </tr>
      </thead>
      <tbody>
        {STEPS.map((ms) => (
          <tr key={ms}>
            <td className="pe-6">
              <Ago ms={ms} />
            </td>
            <td>
              <Ago ms={ms} numeric="auto" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
};

export const Future: Story = {
  render: () => (
    <p className="text-sm">
      Your trial ends <Ago ms={-3 * DAY - HOUR} />.
    </p>
  ),
};

/** Mounted 50 seconds after the date: "now" turns into "1 minute ago" after 10 s. */
export const Live: Story = {
  render: () => (
    <p className="text-sm">
      Saved <Ago ms={50 * SECOND} />
    </p>
  ),
};

export const Locale: Story = {
  render: () => (
    <ul className="flex flex-col gap-1 text-sm">
      <li>
        <Ago locale="de-DE" ms={DAY} numeric="auto" />
      </li>
      <li>
        <Ago locale="fr-FR" ms={3 * HOUR} />
      </li>
      <li dir="rtl">
        <Ago locale="ar-EG" ms={2 * WEEK} />
      </li>
    </ul>
  ),
};

const EVENTS = [
  { id: 1, who: "Ana Moreno", what: "approved the payout", ago: 20 * SECOND },
  { id: 2, who: "Jonas Klein", what: "commented", ago: 12 * MINUTE },
  { id: 3, who: "Priya Shah", what: "changed the limit", ago: 5 * HOUR },
  { id: 4, who: "Leo Tan", what: "opened the ticket", ago: 30 * HOUR },
];

export const ActivityFeed: Story = {
  render: () => (
    <ul className="flex max-w-sm flex-col gap-3 text-sm">
      {EVENTS.map((event) => (
        <li key={event.id}>
          <span className="font-medium">{event.who}</span> {event.what}
          <br />
          <Ago
            className="text-muted-foreground text-xs"
            ms={event.ago}
            numeric="auto"
          />
        </li>
      ))}
    </ul>
  ),
};

function HookLayout() {
  const [date] = useState(() => Date.now() - 3 * HOUR);
  const { isPending, unit } = useRelativeTime({ date });
  const recent = !isPending && (unit === "second" || unit === "minute");
  return (
    <p className="text-sm">
      {recent ? "Online" : "Away"} · last seen <RelativeTime date={date} />
    </p>
  );
}

export const Hook: Story = {
  render: () => <HookLayout />,
};

export const Pending: Story = {
  render: () => (
    <p className="text-sm">
      Last active <RelativeTime date={null} />
    </p>
  ),
};

// ---------------------------------------------------------------------------
// Test stories: a fixed date and a frozen `now`
// ---------------------------------------------------------------------------

const T0 = Date.UTC(2026, 10, 19, 12, 0, 0);

/** Inside a paragraph it stays inline: one line box, the sentence unbroken. */
export const InParagraph: Story = {
  tags: TEST_ONLY,
  render: () => (
    <p className="w-[40ch] text-sm" data-testid="sentence">
      Last active <RelativeTime date={T0 - 2 * WEEK} live={false} now={T0} />{" "}
      from Lisbon
    </p>
  ),
  play: async ({ canvasElement }) => {
    const sentence = canvasElement.querySelector(
      '[data-testid="sentence"]'
    ) as HTMLElement;
    const time = sentence.querySelector(
      '[data-slot="relative-time"]'
    ) as HTMLElement;
    await expect(time.tagName).toBe("TIME");
    await expect(time.parentElement).toBe(sentence);
    await expect(getComputedStyle(time).display).toBe("inline");
    await expect(sentence.textContent).toBe(
      "Last active 2 weeks ago from Lisbon"
    );
    await expect(time.getAttribute("datetime")).toBe(
      new Date(T0 - 2 * WEEK).toISOString()
    );
    // It inherits the paragraph's colour: no colour of its own.
    await expect(getComputedStyle(time).color).toBe(
      getComputedStyle(sentence).color
    );
    // One line: the time's box is no taller than a line of the paragraph.
    const lineHeight = Number.parseFloat(getComputedStyle(sentence).lineHeight);
    await expect(time.getBoundingClientRect().height).toBeLessThanOrEqual(
      lineHeight + 1
    );
  },
};

/**
 * Pending keeps its line. Server HTML without `now` is pending, and a
 * timestamp on a line of its own (under a name in a feed) used to collapse
 * that line to nothing: when the text arrived after hydration the row grew a
 * line and everything below it moved down. Pending and settled rows are now
 * the same height, and pending still has no text.
 */
export const PendingKeepsItsLine: Story = {
  tags: TEST_ONLY,
  render: () => (
    <ul className="flex w-80 flex-col gap-3 text-sm">
      {[
        { id: "pending", date: null },
        { id: "settled", date: T0 - 5 * MINUTE },
      ].map((row) => (
        <li data-testid={row.id} key={row.id}>
          <span className="font-medium">Ana Moreno</span> approved the payout
          <br />
          <RelativeTime
            className="text-muted-foreground text-xs"
            date={row.date}
            live={false}
            now={T0}
          />
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    const row = (id: string) =>
      canvasElement.querySelector(`[data-testid="${id}"]`) as HTMLElement;
    const pending = row("pending");
    const time = pending.querySelector(
      '[data-slot="relative-time"]'
    ) as HTMLElement;
    await expect(time).toHaveAttribute("data-pending");
    await expect(time.textContent).toBe("");
    await expect(row("settled").textContent).toContain("5 minutes ago");
    const height = (el: HTMLElement) => el.getBoundingClientRect().height;
    await expect(
      Math.abs(height(pending) - height(row("settled")))
    ).toBeLessThanOrEqual(1);
    // Mid-sentence, pending adds no width of its own.
    await expect(time.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  },
};
