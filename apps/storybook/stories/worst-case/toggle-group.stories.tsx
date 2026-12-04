import { Reel } from "@keystoneui/react/reel";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import ToggleGroupCustom from "../../../docs/demos/toggle-group/custom";
import ToggleGroupTextLabels from "../../../docs/demos/toggle-group/text-labels";
import ToggleGroupWithIndicator from "../../../docs/demos/toggle-group/with-indicator";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectReadableEllipses } from "./content-assertions";
import { LABELS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * ToggleGroup under worst-case data, in a 320px frame.
 *
 * | Value       | Source                     | Limit      |
 * | ----------- | -------------------------- | ---------- |
 * | item label  | `ToggleGroupItem` children | none found |
 * | item count  | items passed               | none found |
 *
 * A group with `spacing` wraps; a joined group (spacing 0) cannot, so a long
 * one goes in a Reel. Stories: Demo (three docs demos, also at 200% text),
 * WorstCase (eight channels, one wider than the frame; LTR, RTL, 200%
 * text), Captions (the custom demo with German captions), Joined (nine
 * periods in a Reel).
 */
const meta = {
  title: "Testing/Worst case/ToggleGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const CHANNELS = [
  "Email",
  "Slack",
  "SMS",
  "Push",
  "Microsoft Teams",
  "WhatsApp Business",
  "Webhook",
  `#${LABELS.longTag}`,
];

/** The docs' indicator row (with-indicator demo) with many channels. */
function Channels() {
  return (
    <ToggleGroup
      aria-label="Notify me by"
      defaultValue={["Email", `#${LABELS.longTag}`]}
      indicator="check"
      multiple
      size="sm"
      spacing={1}
      variant="outline"
    >
      {CHANNELS.map((channel) => (
        <ToggleGroupItem key={channel} value={channel}>
          {channel}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const WEIGHTS = [
  { value: "light", caption: "Leicht", weight: "font-light" },
  { value: "normal", caption: "Normal", weight: "font-normal" },
  { value: "semibold", caption: "Halbfett", weight: "font-semibold" },
  { value: "bold", caption: "Extrafett", weight: "font-bold" },
];

/** The docs' custom demo (font weight tiles) with German captions. */
function Captions() {
  return (
    <ToggleGroup defaultValue={["normal"]} spacing={2} variant="outline">
      {WEIGHTS.map((item) => (
        <ToggleGroupItem
          aria-label={item.caption}
          className="flex h-16 min-w-16 flex-col items-center justify-center rounded-xl"
          key={item.value}
          value={item.value}
        >
          <span className={`${item.weight} text-2xl leading-none`}>Aa</span>
          <span className="text-muted-foreground text-xs">{item.caption}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const PERIODS = ["1D", "1W", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"];

function items(root: HTMLElement): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>("[data-slot=toggle-group-item]"),
  ];
}

/**
 * The check indicator is zero wide at rest on purpose: its column animates
 * open when the item is pressed, and its clip hides the check meanwhile.
 */
const CLIPS_ON_PURPOSE = { ignore: '[data-indicator="check"]' };

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root, CLIPS_ON_PURPOSE);
  expectContained(items(root));
  expectReadableEllipses(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <ToggleGroupWithIndicator />
        <ToggleGroupTextLabels />
        <ToggleGroupCustom />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <ToggleGroupWithIndicator />
        <ToggleGroupCustom />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Channels />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Channels />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Channels />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const CaptionsTranslated: Story = {
  render: () => (
    <WorstCaseFrame>
      <Captions />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** A joined group cannot wrap; nine periods scroll inside a Reel. */
export const Joined: Story = {
  render: () => (
    <WorstCaseFrame>
      <Reel>
        <ToggleGroup defaultValue={["1M"]} size="sm" variant="outline">
          {PERIODS.map((period) => (
            <ToggleGroupItem key={period} value={period}>
              {period}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Reel>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root, CLIPS_ON_PURPOSE);
  },
};
