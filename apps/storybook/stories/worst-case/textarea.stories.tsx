import { Field, FieldDescription, FieldLabel } from "@keystoneui/react/field";
import { Textarea } from "@keystoneui/react/textarea";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import TextareaCharacterCount from "../../../docs/demos/textarea/character-count";
import TextareaDefault from "../../../docs/demos/textarea/default";
import TextareaDisabled from "../../../docs/demos/textarea/disabled";
import TextareaWithError from "../../../docs/demos/textarea/with-error";
import TextareaWithField from "../../../docs/demos/textarea/with-field";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LONG_DESCRIPTION, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Textarea under worst-case data, in a 320px frame.
 *
 * | Value       | Source                               | Limit                |
 * | ----------- | ------------------------------------ | -------------------- |
 * | typed text  | the user                             | none (grows with it) |
 * | count       | docs: "{n}/200 characters"           | maxLength 200 (docs) |
 *
 * Stories: Demo (default, field, error, count, disabled; also at 200% text
 * and RTL), WorstCase (a pasted 2,000-character description with an
 * unbroken URL, and the same with a height cap).
 */
const meta = {
  title: "Testing/Worst case/Textarea",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <TextareaDefault />
      <TextareaWithField />
      <TextareaWithError />
      <TextareaCharacterCount />
      <TextareaDisabled />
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

const PASTED = `${LONG_DESCRIPTION}\n\n${URLS.long}`;

/**
 * A pasted description grows the field to its full height, by design (the
 * docs: "grows to fit its content"). Text wraps, an unbroken URL included,
 * so nothing scrolls sideways.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Field>
        <FieldLabel htmlFor="wc-notes">Notes</FieldLabel>
        <Textarea defaultValue={PASTED} id="wc-notes" />
        <FieldDescription>
          Visible to everyone in the workspace.
        </FieldDescription>
      </Field>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    const field = root.querySelector("textarea") as HTMLTextAreaElement;
    await expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
  },
};

/** Capped with a class, the field scrolls inside past the cap. */
export const WorstCaseCapped: Story = {
  render: () => (
    <WorstCaseFrame>
      <Textarea className="max-h-48" defaultValue={PASTED} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await check(root);
    const field = root.querySelector("textarea") as HTMLTextAreaElement;
    await expect(field.clientHeight).toBeLessThanOrEqual(192);
    await expect(field.scrollHeight).toBeGreaterThan(field.clientHeight);
  },
};
