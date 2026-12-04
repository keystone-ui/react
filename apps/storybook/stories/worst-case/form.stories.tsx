import { Button } from "@keystoneui/react/button";
import { Description, ErrorMessage, Form, Label } from "@keystoneui/react/form";
import { Input } from "@keystoneui/react/input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import FormWithValidation from "../../../docs/demos/form/with-validation";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * Form (re-exported from label.tsx) under worst-case data, in a 320px frame.
 *
 * | Value       | Source                   | Limit      |
 * | ----------- | ------------------------ | ---------- |
 * | label       | `Label` children         | none found |
 * | description | `Description` children   | none found |
 * | error       | `ErrorMessage` children  | none found |
 *
 * Stories: Demo (the validation demo), WorstCase (server errors that echo an
 * email and an unbreakable file name, a description with a URL, a German
 * compound label), LargeText.
 */
const meta = {
  title: "Testing/Worst case/Form",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function ServerErrors() {
  return (
    <Form onSubmit={(event) => event.preventDefault()}>
      <div className="space-y-1.5">
        <Label htmlFor="form-email">Email</Label>
        <Input aria-invalid defaultValue={EMAILS.long} id="form-email" />
        <ErrorMessage>{EMAILS.long} is already in use.</ErrorMessage>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="form-site">Website</Label>
        <Input defaultValue={URLS.long} id="form-site" />
        <Description>We link to {URLS.long} from your profile.</Description>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="form-file">{LABELS.germanCompound}</Label>
        <Input id="form-file" type="file" />
        <ErrorMessage>{FILE_NAMES.camera} is larger than 10 MB.</ErrorMessage>
      </div>
      <Button type="submit">Save</Button>
    </Form>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <FormWithValidation />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <ServerErrors />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <ServerErrors />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};
