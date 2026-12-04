import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
} from "./content-assertions";
import { COUNTS, EMAILS, LABELS, manyItems, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * Select under worst-case data, in a 320px frame and a 320px viewport.
 *
 * | Value              | Source                         | Limit      |
 * | ------------------ | ------------------------------ | ---------- |
 * | selected label     | `SelectValue` (from `items`)   | none found |
 * | option labels      | `SelectItem` children          | none found |
 * | group label        | `SelectLabel` children         | none found |
 * | multiple summary   | `SelectValue` children (fn)    | none found |
 * | the list itself    | `SelectItem`s                  | none found |
 *
 * Stories: Demo, WorstCase (LTR, RTL and 200% text), Multiple (the docs'
 * "first (+N more)" summary), Empty, One, Huge (1,284 options).
 */
const meta = {
  title: "Testing/Worst case/Select",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const DEMO: Record<string, string> = {
  apple: "Apple",
  banana: "Banana",
  blueberry: "Blueberry",
};

/** Two workspaces that differ only at the end, as region suffixes do. */
const REGIONS = {
  frankfurt: "Northwind Industries Holdings — Frankfurt (eu-central-1)",
  zurich: "Northwind Industries Holdings — Zurich (eu-central-2)",
};

const WORST: Record<string, string> = {
  email: EMAILS.long,
  plus: EMAILS.plusAddressed,
  ...REGIONS,
  french: LABELS.frenchExpansion,
  german: LABELS.germanCompound,
  cjk: NAMES.cjk,
  jo: NAMES.twoLetters,
  one: "1 member",
};

function Picker({
  items,
  defaultValue,
  label,
}: {
  items: Record<string, string>;
  defaultValue?: string;
  label?: string;
}) {
  return (
    <Select defaultValue={defaultValue} items={items}>
      <SelectTrigger aria-label="Workspace" className="w-48">
        <SelectValue placeholder="Select a workspace" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {label ? <SelectLabel>{label}</SelectLabel> : null}
          {Object.entries(items).map(([value, text]) => (
            <SelectItem key={value} value={value}>
              {text}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

const trigger = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(
    '[data-slot="select-trigger"]'
  ) as HTMLElement;

/** The frame, the trigger and the open list all hold at a 320px viewport. */
async function checkOpen(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectContained([trigger(root)]);
  await atViewport(320, 640, async () => {
    const popup = await openPopup(trigger(root), "select-content");
    await layoutSettled();
    expectNoOverflow(popup);
    expectInViewport(popup);
    expectContained(popup.querySelectorAll('[data-slot="select-item"]'));
    expectReadableEllipses(popup);
    await closePopup("select-content");
  });
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker defaultValue="apple" items={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/**
 * An unbreakable email selected in a 192px trigger, options that differ only
 * at the end, a German compound and a French expansion, CJK, "Jo", and a
 * long group label.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker
        defaultValue="email"
        items={WORST}
        label={LABELS.frenchExpansion}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(trigger(root)).toHaveTextContent(EMAILS.long);
    await checkOpen(root);
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Picker defaultValue="frankfurt" items={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Picker defaultValue="plus" items={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkOpen(worstCaseRoot(canvasElement));
  },
};

/** The docs' multiple-select summary: the first label, then "(+N more)". */
function MultipleSummary({ values }: { values: string[] }) {
  return (
    <Select defaultValue={values} items={WORST} multiple>
      <SelectTrigger aria-label="Workspaces" className="w-56">
        <SelectValue className="flex gap-1">
          {(value: string[]) => {
            if (value.length === 0) {
              return "Select workspaces…";
            }
            return (
              <>
                <span className="min-w-0 truncate">{WORST[value[0]]}</span>
                {value.length > 1 ? (
                  <span className="shrink-0">(+{value.length - 1} more)</span>
                ) : null}
              </>
            );
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {Object.entries(WORST).map(([value, text]) => (
          <SelectItem key={value} value={value}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A long first label must not hide that more are selected. */
export const Multiple: Story = {
  render: () => (
    <WorstCaseFrame>
      <MultipleSummary values={["email", "plus", "jo"]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    const box = trigger(root).getBoundingClientRect();
    const count = [...root.querySelectorAll("span")].find(
      (span) => span.textContent === "(+2 more)"
    );
    await expect(count).toBeDefined();
    const countBox = (count as HTMLElement).getBoundingClientRect();
    // The count is whole and inside the trigger: never cut by the ellipsis.
    await expect(countBox.right).toBeLessThanOrEqual(box.right);
    await expect((count as HTMLElement).scrollWidth).toBeLessThanOrEqual(
      (count as HTMLElement).clientWidth
    );
    expectNoOverflow(root);
    expectContained([trigger(root)]);
  },
};

export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker items={{}} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(trigger(root)).toHaveTextContent("Select a workspace");
    await layoutSettled();
    expectNoOverflow(root);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker defaultValue="one" items={{ one: "1 member" }} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(trigger(root)).toHaveTextContent("1 member");
    await checkOpen(root);
  },
};

const HUGE = Object.fromEntries(
  manyItems(COUNTS.huge, (index) => [
    `w${index}`,
    `${index % 2 ? REGIONS.zurich : REGIONS.frankfurt} #${index + 1}`,
  ])
);

/** 1,284 options: the list is capped at the viewport and scrolls. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Picker defaultValue="w0" items={HUGE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(trigger(root), "select-content");
      await expect(
        popup.querySelectorAll('[data-slot="select-item"]')
      ).toHaveLength(COUNTS.huge);
      expectInViewport(popup);
      expectNoOverflow(popup);
      await closePopup("select-content");
    });
  },
};
