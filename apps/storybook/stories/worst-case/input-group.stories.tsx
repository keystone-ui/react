import { Button } from "@keystoneui/react/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@keystoneui/react/input-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Search as SearchIcon, X as XIcon } from "lucide-react";
import { expect } from "storybook/test";
import InputGroupPromptForm from "../../../docs/demos/input-group/prompt-form";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained } from "./content-assertions";
import { EMAILS, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * InputGroup under worst-case data, in a 320px frame.
 *
 * | Value           | Source                          | Limit      |
 * | --------------- | ------------------------------- | ---------- |
 * | prefix / suffix | `InputGroupText` children       | none found |
 * | typed value     | `InputGroupInput` value         | none found |
 * | button label    | `InputGroupButton` children     | none found |
 *
 * Stories: Demo, WorstCase (a long unit and a long domain, a typed URL),
 * InScroller (a group inside a Modal-like scrolling body), PromptForm (the
 * docs' mention chips).
 */
const meta = {
  title: "Testing/Worst case/InputGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const groups = (root: HTMLElement) =>
  root.querySelectorAll('[data-slot="input-group"]');

/** Every input keeps room to type in: a third of its group, at least. */
async function expectRoomToType(root: HTMLElement) {
  const cramped = [...groups(root)].filter((group) => {
    const input = group.querySelector("input") as HTMLElement;
    const share =
      input.getBoundingClientRect().width / group.getBoundingClientRect().width;
    return share < 1 / 3;
  });
  await expect(cramped.map((group) => group.textContent)).toEqual([]);
}

function Fields({
  domain,
  unit,
  url,
}: {
  domain: string;
  unit: string;
  url: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Site" defaultValue={url} />
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Mailbox" defaultValue="billing" />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{domain}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupInput aria-label="Limit" defaultValue="1284" />
        <InputGroupAddon align="inline-end">
          <InputGroupText>{unit}</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput aria-label="Search" defaultValue={EMAILS.long} />
        <InputGroupAddon align="inline-end">
          <InputGroupButton aria-label="Clear" size="icon-xs">
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(groups(root));
  await expectRoomToType(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Fields domain="@gmail.com" unit="USD" url="example.com" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/** A company's long mail domain and a translated unit as suffixes. */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Fields
        domain={`@${EMAILS.long.split("@")[1]}`}
        unit={LABELS.germanCompound}
        url={URLS.long}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/**
 * A full-width group with a button addon inside a scrolling body, as in a
 * Modal or Drawer on a phone: the body must not scroll sideways.
 */
export const InScroller: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="max-h-40 overflow-y-auto py-4" data-testid="body">
        <Fields domain="@gmail.com" unit="USD" url="example.com" />
        <Button className="mt-3 w-full">Save</Button>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    const body = root.querySelector('[data-testid="body"]') as HTMLElement;
    await expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);
    expectNoOverflow(root);
  },
};

/** The docs' prompt form at 320px. */
export const PromptForm: Story = {
  render: () => (
    <WorstCaseFrame>
      <InputGroupPromptForm />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    expectNoOverflow(worstCaseRoot(canvasElement));
  },
};
