import { Field, FieldDescription, FieldLabel } from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import InputDefault from "../../../docs/demos/input/default";
import InputFile from "../../../docs/demos/input/file";
import InputFormExample from "../../../docs/demos/input/form-example";
import InputSizes from "../../../docs/demos/input/sizes";
import InputTypes from "../../../docs/demos/input/types";
import InputWithButton from "../../../docs/demos/input/with-button";
import InputWithError from "../../../docs/demos/input/with-error";
import InputWithField from "../../../docs/demos/input/with-field";
import InputWithHelperText from "../../../docs/demos/input/with-helper-text";
import InputWithIcon from "../../../docs/demos/input/with-icon";
import InputWithLabel from "../../../docs/demos/input/with-label";
import InputWithPasswordToggle from "../../../docs/demos/input/with-password-toggle";
import InputWithPrefix from "../../../docs/demos/input/with-prefix";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Input under worst-case data, in a 320px frame. The field scrolls its own
 * text, so the risk is what sits around it.
 *
 * | Value       | Source                          | Limit      |
 * | ----------- | ------------------------------- | ---------- |
 * | typed value | the user                        | none found |
 * | file name   | drawn by the browser            | browser    |
 *
 * Stories: Demo (every docs demo; also at 200% text and RTL), WorstCase (an
 * unbroken URL and email as values, a German label and a URL in the
 * description; LTR, RTL, 200% text).
 */
const meta = {
  title: "Testing/Worst case/Input",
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
      <InputDefault />
      <InputWithLabel />
      <InputWithHelperText />
      <InputWithError />
      <InputWithField />
      <InputWithIcon />
      <InputWithPrefix />
      <InputWithButton />
      <InputWithPasswordToggle />
      <InputTypes />
      <InputSizes />
      <InputFile />
      <InputFormExample />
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

function Filled() {
  return (
    <div className="flex flex-col gap-6">
      <Field>
        <FieldLabel htmlFor="wc-url">{LABELS.germanCompound}</FieldLabel>
        <Input defaultValue={URLS.long} id="wc-url" type="url" />
        <FieldDescription>{`Links to ${URLS.long}`}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="wc-email">{LABELS.frenchExpansion}</FieldLabel>
        <Input defaultValue={EMAILS.long} id="wc-email" type="email" />
      </Field>
    </div>
  );
}

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Filled />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Filled />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Filled />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
