import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@keystoneui/react/field";
import { Switch } from "@keystoneui/react/switch";
import type { Meta, StoryObj } from "@storybook/react-vite";
import SwitchChoiceCard from "../../../docs/demos/switch/choice-card";
import SwitchDefault from "../../../docs/demos/switch/default";
import SwitchDisabled from "../../../docs/demos/switch/disabled";
import SwitchSizes from "../../../docs/demos/switch/sizes";
import SwitchWithDescription from "../../../docs/demos/switch/with-description";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained } from "./content-assertions";
import { EMAILS, LABELS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Switch under worst-case data, in a 320px frame.
 *
 * | Value       | Source                                   | Limit      |
 * | ----------- | ---------------------------------------- | ---------- |
 * | label       | FieldLabel or FieldTitle beside it       | none found |
 * | description | FieldDescription under the label         | none found |
 *
 * Stories: Demo (default, description, choice card, sizes, disabled; also
 * at 200% text and RTL), WorstCase (a German title and an email in the
 * description, in the choice card; LTR, RTL, 200% text).
 */
const meta = {
  title: "Testing/Worst case/Switch",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(root.querySelectorAll<HTMLElement>("[data-slot=field]"));
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <SwitchDefault />
      <SwitchWithDescription />
      <SwitchChoiceCard />
      <SwitchSizes />
      <SwitchDisabled />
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
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const DemoRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Demos />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** The docs' choice card with a German title and an email. */
function ChoiceCard() {
  return (
    <FieldGroup className="w-full max-w-sm">
      <FieldLabel htmlFor="wc-switch">
        <Field orientation="horizontal">
          <FieldContent>
            <FieldTitle>{LABELS.germanCompound}</FieldTitle>
            <FieldDescription>
              {`Send a digest to ${EMAILS.long} every Monday.`}
            </FieldDescription>
          </FieldContent>
          <Switch defaultChecked id="wc-switch" />
        </Field>
      </FieldLabel>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="wc-switch-2">
            {LABELS.frenchExpansion}
          </FieldLabel>
          <FieldDescription>{EMAILS.long}</FieldDescription>
        </FieldContent>
        <Switch id="wc-switch-2" />
      </Field>
    </FieldGroup>
  );
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <ChoiceCard />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <ChoiceCard />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <ChoiceCard />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
