import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@keystoneui/react/native-select";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { Slider } from "@keystoneui/react/slider";
import { Switch } from "@keystoneui/react/switch";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import CheckboxDefault from "../../../docs/demos/checkbox/default";
import FieldHorizontal from "../../../docs/demos/field/horizontal";
import FieldWithSwitch from "../../../docs/demos/field/with-switch";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, NAMES, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectNoOverlap } from "./geometry";

/**
 * Field under worst-case data, in a 320px frame.
 *
 * | Value        | Source                         | Limit      |
 * | ------------ | ------------------------------ | ---------- |
 * | label        | `FieldLabel` children          | none found |
 * | description  | `FieldDescription` children    | none found |
 * | error        | `FieldError` children / errors | none found |
 * | legend       | `FieldLegend` children         | none found |
 * | separator    | `FieldSeparator` children      | none found |
 *
 * Stories: Demo (three docs demos), WorstCase (LTR, RTL, 200% text),
 * HorizontalInput (an unbreakable label and a short one beside an input, at
 * 100% and 200% text), ActionRow (German Cancel and Submit at 200% text,
 * LTR and RTL), Separator (one line at 100% text; a long translation and a
 * narrow column at 200% text).
 */
const meta = {
  title: "Testing/Worst case/Field",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The top of the first line of text inside `element`. */
function firstLineTop(element: Element): number {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const text = walker.nextNode();
  if (!text) {
    return element.getBoundingClientRect().top;
  }
  const range = document.createRange();
  range.selectNodeContents(text);
  return range.getClientRects()[0].top;
}

/**
 * Every control (checkbox, radio, switch) sits beside the first line of its
 * label, not halfway down a label that wraps: their centres are within one
 * line of each other.
 */
async function expectControlsOnFirstLine(root: HTMLElement) {
  const adrift: string[] = [];
  for (const field of root.querySelectorAll('[data-slot="field"]')) {
    const control = field.querySelector(
      ':scope > [role="checkbox"], :scope > [role="radio"], :scope > [role="switch"]'
    );
    const label = field.querySelector('[data-slot="field-label"]');
    if (!(control && label)) {
      continue;
    }
    const box = control.getBoundingClientRect();
    const lineTop = firstLineTop(label);
    const lineHeight = Number.parseFloat(getComputedStyle(label).lineHeight);
    const controlCentre = box.top + box.height / 2;
    const lineCentre = lineTop + lineHeight / 2;
    if (Math.abs(controlCentre - lineCentre) > lineHeight / 2) {
      adrift.push(
        `${label.textContent?.slice(0, 30)}: control centre ${Math.round(controlCentre)}, first line centre ${Math.round(lineCentre)}`
      );
    }
  }
  await expect(adrift).toEqual([]);
}

function WorstFields() {
  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend>{LABELS.frenchExpansion}</FieldLegend>
        <FieldDescription>
          Notifications go to {EMAILS.long}, and the audit log to {URLS.long}.
        </FieldDescription>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor="wc-switch">{LABELS.germanCompound}</FieldLabel>
            <FieldDescription>
              Forward every mention to {EMAILS.long}
            </FieldDescription>
          </FieldContent>
          <Switch id="wc-switch" />
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="wc-terms" />
          <FieldLabel htmlFor="wc-terms">
            I accept the terms for {NAMES.longHyphenated} and every member of
            the Northwind Industries Holdings workspace
          </FieldLabel>
        </Field>
        <Field orientation="horizontal">
          <Switch id="wc-share" />
          <FieldLabel htmlFor="wc-share">{LABELS.frenchExpansion}</FieldLabel>
        </Field>
      </FieldSet>
      <RadioGroup defaultValue="a">
        <Field orientation="horizontal">
          <RadioGroupItem id="wc-ra" value="a" />
          <FieldLabel htmlFor="wc-ra">{LABELS.longJobTitle}</FieldLabel>
        </Field>
      </RadioGroup>
      <Field data-invalid="true">
        <FieldLabel htmlFor="wc-email">Email</FieldLabel>
        <Input aria-invalid defaultValue={EMAILS.long} id="wc-email" />
        <FieldError>
          {EMAILS.long} is already a member of this workspace.
        </FieldError>
      </Field>
    </FieldGroup>
  );
}

async function check(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await expectControlsOnFirstLine(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <FieldWithSwitch />
        <FieldHorizontal />
        <CheckboxDefault />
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
      <WorstFields />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <WorstFields />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <WorstFields />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await check(worstCaseRoot(canvasElement));
  },
};

function LabelBesideInput({ id, label }: { id: string; label: string }) {
  return (
    <Field className="max-w-xs" orientation="horizontal">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} placeholder="Evil Rabbit" />
    </Field>
  );
}

function LabelsBesideInputs() {
  return (
    <div className="flex flex-col gap-6">
      <LabelBesideInput id="hz-long" label={LABELS.germanCompound} />
      <div data-short>
        <LabelBesideInput id="hz-short" label="Username" />
      </div>
    </div>
  );
}

/**
 * Every input keeps room to type (at least a third of its row), and a
 * label short enough to fit keeps its whole word on one line.
 */
async function checkLabelsBesideInputs(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const squeezed = [...root.querySelectorAll('[data-slot="field"]')].flatMap(
    (field) => {
      const input = field.querySelector("input") as HTMLElement;
      const share =
        input.getBoundingClientRect().width /
        field.getBoundingClientRect().width;
      return share < 1 / 3
        ? [`input is ${Math.round(share * 100)}% of its row`]
        : [];
    }
  );
  await expect(squeezed).toEqual([]);
  const short = root.querySelector(
    '[data-short] [data-slot="field-label"]'
  ) as HTMLElement;
  const lineHeight = Number.parseFloat(getComputedStyle(short).lineHeight);
  await expect(short.getBoundingClientRect().height).toBeLessThan(
    lineHeight * 1.5
  );
}

/** The docs' horizontal label and input: an unbreakable label, a short one. */
export const HorizontalInput: Story = {
  render: () => (
    <WorstCaseFrame>
      <LabelsBesideInputs />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkLabelsBesideInputs(worstCaseRoot(canvasElement));
  },
};

export const HorizontalInputLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <LabelsBesideInputs />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkLabelsBesideInputs(worstCaseRoot(canvasElement));
  },
};

const PLANS = [{ label: LABELS.frenchExpansion, value: "plan" }];

/**
 * A short label and an unbreakable one beside each other kind of control:
 * a select showing a long value, a native select, a slider.
 */
function LabelsBesideControls() {
  const rows = [
    { label: "Username", short: true },
    { label: LABELS.germanCompound, short: false },
  ];
  return (
    <div className="flex flex-col gap-6">
      {rows.map(({ label, short }) => (
        <div
          className="flex flex-col gap-6"
          data-short={short || undefined}
          key={label}
        >
          <Field className="max-w-xs" orientation="horizontal">
            <FieldLabel>{label}</FieldLabel>
            <Select defaultValue="plan" items={PLANS}>
              <SelectTrigger aria-label={label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PLANS.map((plan) => (
                  <SelectItem key={plan.value} value={plan.value}>
                    {plan.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field className="max-w-xs" orientation="horizontal">
            <FieldLabel>{label}</FieldLabel>
            <NativeSelect aria-label={label} defaultValue="plan">
              <NativeSelectOption value="plan">
                {LABELS.frenchExpansion}
              </NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field className="max-w-xs" orientation="horizontal">
            <FieldLabel>{label}</FieldLabel>
            <Slider aria-label={label} defaultValue={40} />
          </Field>
        </div>
      ))}
    </div>
  );
}

/**
 * Every short label keeps its whole word on one line, and the control
 * beside it still ends at the row's end edge.
 */
async function checkLabelsBesideControls(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const broken = [
    ...root.querySelectorAll<HTMLElement>(
      '[data-short] [data-slot="field-label"]'
    ),
  ].flatMap((label) => {
    const lineHeight = Number.parseFloat(getComputedStyle(label).lineHeight);
    const control = label.nextElementSibling as HTMLElement;
    const slot = control.getAttribute("data-slot");
    const row = (label.parentElement as HTMLElement).getBoundingClientRect();
    const box = control.getBoundingClientRect();
    const endGap =
      getComputedStyle(root).direction === "rtl"
        ? box.left - row.left
        : row.right - box.right;
    return [
      ...(label.getBoundingClientRect().height >= lineHeight * 1.5
        ? [`"${label.textContent}" wraps beside ${slot}`]
        : []),
      ...(endGap > 1 ? [`${slot} ends ${Math.round(endGap)}px short`] : []),
    ];
  });
  await expect(broken).toEqual([]);
}

export const HorizontalControls: Story = {
  render: () => (
    <WorstCaseFrame>
      <LabelsBesideControls />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkLabelsBesideControls(worstCaseRoot(canvasElement));
  },
};

export const HorizontalControlsLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <LabelsBesideControls />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkLabelsBesideControls(worstCaseRoot(canvasElement));
  },
};

/**
 * A form's own action row, the docs' `<Field orientation="horizontal">`
 * holding Cancel then Save, in German. At 200% text on a phone the two
 * buttons together are wider than the row, so the row wraps, Save on top.
 * Each label still fits a row alone: a Button label is one line by design
 * (see the Button worst case).
 */
function ActionRow() {
  return (
    <Field orientation="horizontal">
      <Button type="button" variant="outline">
        Abbrechen
      </Button>
      <Button type="submit">Speichern</Button>
    </Field>
  );
}

async function checkActionRow(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  const [cancel, submit] = [...root.querySelectorAll("button")].map((button) =>
    button.getBoundingClientRect()
  );
  const rtl = getComputedStyle(root).direction === "rtl";
  // The primary still comes last on one line, after Cancel. Wrapped, it
  // stacks on top, as the Modal, Drawer and AlertDialog footers stack theirs.
  const wrapped = Math.abs(submit.top - cancel.top) > 1;
  await expect(
    wrapped
      ? submit.bottom <= cancel.top
      : rtl
        ? submit.right <= cancel.left
        : submit.left >= cancel.right
  ).toBe(true);
}

export const ActionRowLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <ActionRow />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkActionRow(worstCaseRoot(canvasElement));
  },
};

export const ActionRowRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl" textScale={2}>
      <ActionRow />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkActionRow(worstCaseRoot(canvasElement));
  },
};

/**
 * A separator between two actions, as the sign-in blocks place "Or continue
 * with": a bare `FieldSeparator`, no `className`.
 */
function SeparatorBetween({ label }: { label?: string }) {
  return (
    <FieldGroup>
      <Field>
        <Button type="submit">Log in</Button>
      </Field>
      <FieldSeparator>{label}</FieldSeparator>
      <Field>
        <Button type="button" variant="outline">
          Google
        </Button>
      </Field>
    </FieldGroup>
  );
}

/**
 * Every separator holds its text: the text stays inside the separator's
 * box, below included, so it never runs under the action after it; the
 * line runs through the middle of the text block; and wrapped lines stay
 * centred. Returns each separator's height.
 */
async function checkSeparators(root: HTMLElement): Promise<number[]> {
  await layoutSettled();
  const failures: string[] = [];
  const heights: number[] = [];
  const contents: HTMLElement[] = [];
  for (const separator of root.querySelectorAll<HTMLElement>(
    '[data-slot="field-separator"]'
  )) {
    const box = separator.getBoundingClientRect();
    heights.push(box.height);
    const content = separator.querySelector<HTMLElement>(
      '[data-slot="field-separator-content"]'
    );
    if (!content) {
      continue;
    }
    contents.push(content);
    const name = `"${content.textContent?.slice(0, 30)}"`;
    const text = content.getBoundingClientRect();
    if (text.bottom > box.bottom + 1 || text.top < box.top - 1) {
      const by = Math.max(text.bottom - box.bottom, box.top - text.top);
      failures.push(`${name} runs ${Math.round(by)}px past its separator`);
    }
    const line = (
      separator.querySelector('[data-slot="separator"]') as Element
    ).getBoundingClientRect();
    const off = line.top + line.height / 2 - (text.top + text.height / 2);
    if (Math.abs(off) > 1) {
      failures.push(`${name}: the line is ${Math.round(off)}px off its centre`);
    }
    const range = document.createRange();
    range.selectNodeContents(content);
    const centre = text.left + text.width / 2;
    for (const row of range.getClientRects()) {
      if (Math.abs(row.left + row.width / 2 - centre) > 1) {
        failures.push(`${name}: a wrapped line is not centred`);
        break;
      }
    }
  }
  await expect(failures).toEqual([]);
  expectNoOverflow(root);
  const buttons = [...root.querySelectorAll('[data-slot="button"]')];
  for (const content of contents) {
    expectNoOverlap(content, buttons);
  }
  return heights;
}

/**
 * One line at 100% text keeps the separator's 20px, and so does a
 * separator with no text.
 */
export const SeparatorOneLine: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-6">
        <SeparatorBetween label="Or continue with" />
        <SeparatorBetween />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const heights = await checkSeparators(worstCaseRoot(canvasElement));
    await expect(heights).toEqual([20, 20]);
  },
};

/**
 * 200% text on a phone: a long German translation across the frame, and
 * "Or continue with" in the 128px column a sign-in card leaves its form
 * there, where "continue" alone is wider than the column.
 */
export const SeparatorLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <div className="flex flex-col gap-6">
        <SeparatorBetween label="Oder fahren Sie mit einem dieser Konten fort" />
        <div style={{ width: 128 }}>
          <SeparatorBetween label="Or continue with" />
        </div>
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const heights = await checkSeparators(worstCaseRoot(canvasElement));
    // Both wrap, so both grew past one 40px line.
    await expect(heights.every((height) => height > 40)).toBe(true);
  },
};
