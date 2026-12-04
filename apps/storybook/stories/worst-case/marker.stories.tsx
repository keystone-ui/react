import { Marker, MarkerContent, MarkerIcon } from "@keystoneui/react/marker";
import { Spinner } from "@keystoneui/react/spinner";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchIcon, UserRoundIcon } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { IDS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Marker under worst-case data, at 320px: event labels from the app, with
 * and without an icon, in each variant.
 *
 * | Value  | Source                  | Limit                                    |
 * | ------ | ----------------------- | ---------------------------------------- |
 * | label  | `MarkerContent` children | wraps, breaking a long token anywhere   |
 * | icon   | `MarkerIcon` children    | beside the label's first line           |
 * | link   | `render={<a />}`         | wraps like the label                    |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/Marker",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const EVENT =
  "Searched the knowledge base for the refund policy on annual plans billed in euros";

type Variant = "default" | "separator" | "border";

interface Row {
  icon?: "person" | "search" | "spinner";
  label: string;
  variant?: Variant;
}

const ICONS = {
  person: <UserRoundIcon />,
  search: <SearchIcon />,
  spinner: <Spinner />,
} as const;

function Markers({ rows }: { rows: readonly Row[] }) {
  return (
    <div className="flex flex-col gap-4">
      {rows.map((row) => (
        <Marker
          key={`${row.variant}:${row.icon}:${row.label}`}
          variant={row.variant}
        >
          {row.icon ? <MarkerIcon>{ICONS[row.icon]}</MarkerIcon> : null}
          <MarkerContent>{row.label}</MarkerContent>
        </Marker>
      ))}
    </div>
  );
}

function frame(rows: readonly Row[], dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <Markers rows={rows} />
    </WorstCaseFrame>
  );
}

/**
 * Each icon sits beside its label's first line, not halfway down a label
 * that wraps: the icon's middle is within the first line box.
 */
function iconsOffFirstLine(root: HTMLElement): string[] {
  const failures: string[] = [];
  for (const marker of root.querySelectorAll<HTMLElement>(
    '[data-slot="marker"]'
  )) {
    const icon = marker.querySelector('[data-slot="marker-icon"]');
    const content = marker.querySelector('[data-slot="marker-content"]');
    if (!(icon && content)) {
      continue;
    }
    const line = Number.parseFloat(getComputedStyle(content).lineHeight);
    const top = content.getBoundingClientRect().top;
    const box = icon.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    if (middle < top - 1 || middle > top + line + 1) {
      failures.push(
        `${(content.textContent ?? "").slice(0, 40)}: icon middle ${Math.round(
          middle - top
        )}px below a ${line}px first line`
      );
    }
  }
  return failures;
}

async function expectMarkers(root: HTMLElement) {
  await layoutSettled();
  // A turning Spinner's box is wider than the spinner mid-turn (a rotated
  // square), which reads as overflow; the circle itself stays in its box.
  expectNoOverflow(root, { ignore: '[data-slot="spinner"]' });
  await expect(iconsOffFirstLine(root)).toEqual([]);
}

export const Demo: Story = {
  render: frame([
    { label: "Today", variant: "separator" },
    { icon: "person", label: "Handed to a person", variant: "separator" },
    { icon: "spinner", label: "Thinking" },
  ]),
  play: async ({ canvasElement }) => {
    await expectMarkers(worstCaseRoot(canvasElement));
  },
};

const WORST: Row[] = [
  { icon: "search", label: EVENT },
  { icon: "spinner", label: `Reading ${URLS.long}` },
  { icon: "person", label: LABELS.frenchExpansion, variant: "separator" },
  { label: `Request ${IDS.uuid} failed`, variant: "separator" },
  { icon: "search", label: LABELS.germanCompound.repeat(3), variant: "border" },
];

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectMarkers(root);
    // The long event label wraps rather than being cut: it is all visible.
    const [first] = root.querySelectorAll<HTMLElement>(
      '[data-slot="marker-content"]'
    );
    await expect(first.scrollWidth).toBeLessThanOrEqual(first.clientWidth + 1);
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

/** A link marker wraps like a plain one. */
export const Link: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Marker render={<a href="#thread" />}>
        <MarkerIcon>
          <SearchIcon />
        </MarkerIcon>
        <MarkerContent>{`Open ${URLS.long}`}</MarkerContent>
      </Marker>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectMarkers(worstCaseRoot(canvasElement));
  },
};

export const One: Story = {
  render: frame([
    { icon: "person", label: "a" },
    { label: "a", variant: "separator" },
  ]),
  play: async ({ canvasElement }) => {
    await expectMarkers(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: frame([
    { icon: "spinner", label: "" },
    { label: "", variant: "separator" },
  ]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectMarkers(root);
    // An empty marker keeps its row height, so the thread does not jump
    // when the label arrives.
    const short = [...root.querySelectorAll('[data-slot="marker"]')].filter(
      (marker) => marker.getBoundingClientRect().height < 16
    );
    await expect(short).toHaveLength(0);
  },
};

export const Huge: Story = {
  render: frame(
    Array.from({ length: 60 }, (_, index) => ({
      icon: index % 2 === 0 ? ("search" as const) : undefined,
      label: `${EVENT} (${index + 1})`,
      variant: (["default", "separator", "border"] as const)[index % 3],
    }))
  ),
  play: async ({ canvasElement }) => {
    await expectMarkers(worstCaseRoot(canvasElement));
  },
};
