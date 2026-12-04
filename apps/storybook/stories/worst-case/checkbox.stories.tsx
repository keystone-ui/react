import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldTitle,
} from "@keystoneui/react/field";
import type { Meta, StoryObj } from "@storybook/react-vite";
import CheckboxGroup from "../../../docs/demos/checkbox/group";
import CheckboxPillGroup from "../../../docs/demos/checkbox/pill-group";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectReadableEllipses } from "./content-assertions";
import { LABELS, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Checkbox under worst-case data, in a 320px frame. The box renders no text;
 * what it sits beside does (FieldLabel, FieldTitle pills), so the checks are
 * on the docs' compositions. Label alignment against a wrapping label is in
 * the Field worst case.
 *
 * | Value         | Source                               | Limit      |
 * | ------------- | ------------------------------------ | ---------- |
 * | option label  | `FieldLabel` / `FieldTitle` children | none found |
 * | group legend  | `FieldLegend`                        | none found |
 * | description   | `FieldDescription`                   | none found |
 *
 * Stories: Demo (group and pill group demos), WorstCase (twelve pills, one
 * wider than the frame), LargeText.
 */
const meta = {
  title: "Testing/Worst case/Checkbox",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Pills as the docs build them, with any labels. */
function Pills({ labels }: { labels: readonly string[] }) {
  return (
    <FieldSet>
      <FieldGroup className="flex flex-row flex-wrap gap-2 rounded-full">
        {labels.map((label) => (
          <FieldLabel className="w-fit!" htmlFor={`pill-${label}`} key={label}>
            <Field
              className="gap-1.5 overflow-hidden px-3! py-1.5!"
              orientation="horizontal"
            >
              <Checkbox
                className="-ml-6 -translate-x-1 rounded-full data-checked:ml-0 data-checked:translate-x-0"
                id={`pill-${label}`}
                value={label}
              />
              <FieldTitle>{label}</FieldTitle>
            </Field>
          </FieldLabel>
        ))}
      </FieldGroup>
    </FieldSet>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipses(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <CheckboxGroup />
        <CheckboxPillGroup />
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
      <Pills labels={[LABELS.longTag, LABELS.frenchExpansion, ...TAGS]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <CheckboxGroup />
        <CheckboxPillGroup />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
