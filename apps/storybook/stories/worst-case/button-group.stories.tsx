import { Button } from "@keystoneui/react/button";
import { ButtonGroup, ButtonGroupText } from "@keystoneui/react/button-group";
import { Input } from "@keystoneui/react/input";
import { Reel } from "@keystoneui/react/reel";
import type { Meta, StoryObj } from "@storybook/react-vite";
import ButtonGroupEmailToolbar from "../../../docs/demos/button-group/email-toolbar";
import ButtonGroupToolbar from "../../../docs/demos/button-group/toolbar";
import ButtonGroupWithSelect from "../../../docs/demos/button-group/with-select";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectReadableEllipses } from "./content-assertions";
import { WorstCaseFrame, worstCaseRoot } from "./frame";

/**
 * ButtonGroup under worst-case data, in a 320px frame.
 *
 * | Value       | Source                     | Limit      |
 * | ----------- | -------------------------- | ---------- |
 * | button text | `Button` children          | none found |
 * | group text  | `ButtonGroupText` children | none found |
 *
 * Joined buttons share edges, so one group cannot wrap; a toolbar of
 * nested groups can. Stories: Demo (email toolbar, formatting toolbar,
 * currency input; also at 200% text), WorstCase (a German toolbar of
 * nested groups and a long unit beside an input; LTR, RTL, and 200% text
 * with the toolbar in a Reel).
 */
const meta = {
  title: "Testing/Worst case/ButtonGroup",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The email toolbar's nested groups, with German labels. */
function Toolbar() {
  return (
    <ButtonGroup aria-label="Nachricht">
      <ButtonGroup>
        <Button size="sm" variant="outline">
          Archivieren
        </Button>
        <Button size="sm" variant="outline">
          Melden
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button size="sm" variant="outline">
          Zurückstellen
        </Button>
        <Button size="sm" variant="outline">
          Weiterleiten
        </Button>
      </ButtonGroup>
    </ButtonGroup>
  );
}

/** A long unit beside an input (the with-input pattern). */
function UnitInput() {
  return (
    <ButtonGroup>
      <ButtonGroupText>Kilowattstunden</ButtonGroupText>
      <Input aria-label="Verbrauch" placeholder="0" />
    </ButtonGroup>
  );
}

function GermanToolbar() {
  return (
    <div className="flex flex-col gap-6">
      <Toolbar />
      <UnitInput />
    </div>
  );
}

function groups(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-slot=button-group]")];
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained(groups(root));
}

function Demos() {
  return (
    <div className="flex flex-col gap-6">
      <ButtonGroupEmailToolbar />
      <ButtonGroupToolbar />
      <ButtonGroupWithSelect />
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

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <GermanToolbar />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <GermanToolbar />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

/**
 * At 200% text one joined pair ("Zurückstellen", "Weiterleiten") is wider
 * than the phone, and joined buttons cannot wrap: that is the documented
 * limit, so the toolbar scrolls in a Reel. The unit group needs no help.
 */
export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <Reel>
          <Toolbar />
        </Reel>
        <UnitInput />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectContained([
      root.querySelector("[data-slot=button-group-text]") as HTMLElement,
    ]);
    expectReadableEllipses(root);
  },
};
