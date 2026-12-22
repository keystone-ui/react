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
import { expectWholePillTitles, lineCount } from "./geometry";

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
                className="-ms-5.5 -translate-x-2 rounded-full data-checked:ms-0 data-checked:translate-x-0 rtl:translate-x-2"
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
  expectWholePillTitles(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <CheckboxGroup />
        {/* Match the docs preview. A column stretches the card and hides a collapsed width. */}
        <div className="flex justify-center">
          <CheckboxPillGroup />
        </div>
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
    const root = worstCaseRoot(canvasElement);
    await check(root);
    // The positive control for expectWholePillTitles: a label longer than
    // the row still wraps, so the check above is not passing on pills that
    // cannot wrap at all.
    const titles = [...root.querySelectorAll('[data-slot="field-title"]')];
    if (!titles.some((title) => lineCount(title) > 1)) {
      throw new Error("No pill title wraps, though one is wider than the row");
    }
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

/**
 * Pills built with the widely copied recipe whose hidden checkbox (16px box,
 * 6px gap) is pulled back 24px, 2px more than it takes. Field sizes the
 * title from its text, so the titles stay whole anyway.
 */
export const OverPulledCheckbox: Story = {
  render: () => (
    <WorstCaseFrame>
      <FieldGroup className="flex flex-row flex-wrap gap-2">
        {["Social Media", "Search Engine", "Referral", "Other"].map((label) => (
          <FieldLabel className="w-fit!" htmlFor={`over-${label}`} key={label}>
            <Field
              className="gap-1.5 overflow-hidden px-3! py-1.5!"
              orientation="horizontal"
            >
              <Checkbox
                className="-ml-6 -translate-x-1 rounded-full data-checked:ml-0 data-checked:translate-x-0"
                id={`over-${label}`}
                value={label}
              />
              <FieldTitle>{label}</FieldTitle>
            </Field>
          </FieldLabel>
        ))}
      </FieldGroup>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
