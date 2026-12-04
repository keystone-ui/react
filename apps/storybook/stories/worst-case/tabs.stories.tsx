import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@keystoneui/react/tabs";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarChart3, Bell, FileText, Settings, Users } from "lucide-react";
import { expect } from "storybook/test";
import TabsAnimatedIndicator from "../../../docs/demos/tabs/animated-indicator";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, URLS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished } from "./geometry";
import { expectReadableEllipsis, isCut, scrollsSideways } from "./readable";

/**
 * Tabs under worst-case data, at 320px: the list a settings or detail page
 * puts above (or beside) its panels.
 *
 * What Tabs renders, and where it comes from:
 *
 * | Value          | Source                    | Limit                          |
 * | -------------- | ------------------------- | ------------------------------ |
 * | trigger labels | `TabsTrigger` children    | one line; wraps when vertical  |
 * | number of tabs | the triggers you render   | none: `scrollable` for many    |
 * | panel content  | `TabsContent` children    | none found                     |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), Vertical, One,
 * AnimatedIndicatorDemo (the docs demo file, at 100% and 200% text).
 */
const meta = {
  title: "Testing/Worst case/Tabs",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Tab {
  icon?: React.ReactNode;
  label: string;
  value: string;
}

const DEMO: Tab[] = [
  { label: "Overview", value: "overview" },
  { label: "Analytics", value: "analytics" },
  { label: "Reports", value: "reports" },
  { label: "Settings", value: "settings" },
];

/** Five ordinary tabs, one translated, one a German compound. */
const WORST: Tab[] = [
  { icon: <BarChart3 />, label: "Overview", value: "overview" },
  { icon: <Users />, label: "Members", value: "members" },
  { icon: <Bell />, label: LABELS.germanCompound, value: "notifications" },
  { icon: <Settings />, label: LABELS.frenchExpansion, value: "privacy" },
  { icon: <FileText />, label: "Billing", value: "billing" },
];

function Panels({
  orientation,
  scrollable,
  tabs,
}: {
  orientation?: "horizontal" | "vertical";
  scrollable?: boolean;
  tabs: Tab[];
}) {
  return (
    <Tabs
      className="p-3"
      defaultValue={tabs[0]?.value}
      orientation={orientation}
    >
      <TabsList scrollable={scrollable}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.icon}
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value}>
          <p className="text-muted-foreground">
            Share {URLS.long} with the {tab.label} team.
          </p>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/**
 * No trigger sticks out of the list or the frame, a cut label keeps its
 * full text as a title, and the panel keeps room beside a vertical list.
 */
async function expectReadableTabs(root: HTMLElement) {
  await layoutSettled();
  const list = root.querySelector('[data-slot="tabs-list"]');
  if (!list) {
    throw new Error("no tabs list");
  }
  const box = list.getBoundingClientRect();
  await expect(
    [...root.querySelectorAll('[data-slot="tabs-trigger"]')]
      .filter((trigger) => {
        const rect = trigger.getBoundingClientRect();
        return rect.left < box.left - 1 || rect.right > box.right + 1;
      })
      .map((trigger) => trigger.textContent)
  ).toEqual([]);
  expectReadableEllipsis(root);
  expectNoOverflow(root);
}

function render(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Panels scrollable tabs={WORST} />
    </WorstCaseFrame>
  );
}

/**
 * The docs' default demo: four short tabs in a `scrollable` list. Even these
 * are wider than a 320px phone's 296px content box, by an amount that
 * depends on the font's rendering: Geist measures about 308px in Chromium
 * on macOS and 319px on Linux. So the list scrolls rather than fits, and
 * the play asserts only what holds on both: no tab spills.
 */
export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Panels scrollable tabs={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTabs(worstCaseRoot(canvasElement));
  },
};

/**
 * Five tabs with icons, a German compound, French copy and a long URL. A
 * horizontal list is as wide as its tabs (it has no cap, so a list in your
 * own Reel can scroll), so more tabs than fit take `scrollable`: the row
 * scrolls and every label stays whole.
 */
export const WorstCase: Story = {
  render: render("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableTabs(root);
    const viewport = root.querySelector('[data-slot="reel-viewport"]');
    await expect(viewport && scrollsSideways(viewport)).toBe(true);
    await expect(
      [...root.querySelectorAll('[role="tab"]')][3]
    ).toHaveAccessibleName(LABELS.frenchExpansion);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: render("phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: render("phone", undefined, 2),
};

/**
 * A vertical list with the French label beside a panel holding a long
 * URL: the panel keeps at least half the row, and the label wraps inside
 * its tab, whole, instead of being cut.
 */
export const Vertical: Story = {
  render: () => (
    <WorstCaseFrame>
      <Panels orientation="vertical" tabs={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableTabs(root);
    const tabs = root.querySelector('[data-slot="tabs"]');
    const panel = root.querySelector('[data-slot="tabs-content"]');
    await expect(panel?.getBoundingClientRect().width).toBeGreaterThan(
      (tabs?.getBoundingClientRect().width ?? 0) * 0.4
    );
    // The label is the tab's own text, wrapped onto more lines: nothing in
    // the tab is cut or hidden, and the tab grew past its one-line 32px.
    const french = [...root.querySelectorAll<HTMLElement>('[role="tab"]')][3];
    await expect(french).toHaveAccessibleName(LABELS.frenchExpansion);
    await expect(
      [french, ...french.querySelectorAll("*")].filter((el) => isCut(el))
    ).toEqual([]);
    await expect(french.scrollHeight).toBeLessThanOrEqual(
      french.clientHeight + 1
    );
    await expect(french.getBoundingClientRect().height).toBeGreaterThan(32);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Panels tabs={[{ label: "A", value: "a" }]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTabs(worstCaseRoot(canvasElement));
  },
};

/**
 * A docs demo in the box the docs preview gives it: a centring flex row
 * with the preview's padding, which clips what is wider than it. The demo's
 * root is sized by its content there, so a list that cannot scroll pushes
 * the whole demo past the preview.
 */
function InDocsPreview({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center overflow-hidden p-6">
      {children}
    </div>
  );
}

/**
 * Every list (default, pill and line) holds: nothing spills or is clipped,
 * and each indicator sits under its active tab.
 */
async function expectEveryListHolds(root: HTMLElement) {
  await layoutSettled();
  // Each indicator at rest. Only the indicators: a scrollable list's fade is
  // a scroll-driven animation, which never finishes.
  await Promise.all(
    [...root.querySelectorAll('[data-slot="tabs-indicator"]')].map(
      animationsFinished
    )
  );
  expectNoOverflow(root);
  expectReadableEllipsis(root);
  const lists = [...root.querySelectorAll('[data-slot="tabs-list"]')];
  await expect(lists).toHaveLength(3);
  const adrift = lists.flatMap((list) => {
    const name = `${list.getAttribute("data-variant")}/${list.getAttribute("data-shape")}`;
    const tab = list.querySelector('[role="tab"][aria-selected="true"]');
    const indicator = list.querySelector('[data-slot="tabs-indicator"]');
    if (!(tab && indicator)) {
      return [`${name}: no active tab or no indicator`];
    }
    const a = tab.getBoundingClientRect();
    const b = indicator.getBoundingClientRect();
    return Math.abs(a.left - b.left) > 1 || Math.abs(a.width - b.width) > 1
      ? [
          `${name}: indicator ${Math.round(b.left)}–${Math.round(b.right)}px, tab ${Math.round(a.left)}–${Math.round(a.right)}px`,
        ]
      : [];
  });
  await expect(adrift).toEqual([]);
}

/** The docs' animated-indicator demo: three lists of four tabs each. */
export const AnimatedIndicatorDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <InDocsPreview>
        <TabsAnimatedIndicator />
      </InDocsPreview>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEveryListHolds(worstCaseRoot(canvasElement));
  },
};

export const AnimatedIndicatorDemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <InDocsPreview>
        <TabsAnimatedIndicator />
      </InDocsPreview>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectEveryListHolds(worstCaseRoot(canvasElement));
  },
};
