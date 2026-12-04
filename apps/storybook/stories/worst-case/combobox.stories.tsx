import { Button } from "@keystoneui/react/button";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
} from "@keystoneui/react/combobox";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus as PlusIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { expect, userEvent } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
} from "./content-assertions";
import { COUNTS, EMAILS, LABELS, manyItems, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup, popupBySlot } from "./popups";

/**
 * Combobox under worst-case data, in a 320px frame and a 320px viewport.
 *
 * | Value             | Source                                  | Limit      |
 * | ----------------- | --------------------------------------- | ---------- |
 * | typed query       | `ComboboxInput`                         | none found |
 * | selected label    | `ComboboxValue` in a Button trigger     | none found |
 * | option label      | `ComboboxItem` children (text, or a flag and a `<span>`) | none found |
 * | custom item       | title and description in one item       | none found |
 * | chip labels       | `ComboboxChip` children                 | none found |
 * | create row        | "Add "{typed}"" from the query          | none found |
 * | empty text        | `ComboboxEmpty`                         | none found |
 *
 * Stories: Demo, WorstCase (LTR, RTL, 200% text), Trigger (a Button
 * trigger), CustomItems (two lines per item), Chips, CreateRow, Empty, One,
 * Huge (1,284 options).
 */
const meta = {
  title: "Testing/Worst case/Combobox",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Country {
  code: string;
  flag: string;
  label: string;
}

const DEMO: Country[] = [
  { code: "us", flag: "🇺🇸", label: "United States" },
  { code: "de", flag: "🇩🇪", label: "Germany" },
  { code: "jp", flag: "🇯🇵", label: "Japan" },
];

/** Real country names: the longest in ISO 3166, two that differ at the end. */
const WORST: Country[] = [
  {
    code: "gs",
    flag: "🇬🇸",
    label: "South Georgia and the South Sandwich Islands",
  },
  { code: "vc", flag: "🇻🇨", label: "Saint Vincent and the Grenadines" },
  { code: "um", flag: "🇺🇲", label: "United States Minor Outlying Islands" },
  { code: "us", flag: "🇺🇸", label: "United States of America" },
  { code: "ci", flag: "🇨🇮", label: "Côte d’Ivoire" },
  { code: "cn", flag: "🇨🇳", label: "中华人民共和国" },
  { code: "td", flag: "🇹🇩", label: "Chad" },
];

const label = (country: Country) => country.label;

/** The docs' countries pattern: a flag, then the name in a `<span>`. */
function Countries({
  items,
  defaultValue,
}: {
  items: Country[];
  defaultValue?: Country;
}) {
  return (
    <Combobox
      defaultValue={defaultValue}
      items={items}
      itemToStringValue={label}
    >
      <ComboboxInput className="w-64" placeholder="Search countries…" />
      <ComboboxContent>
        <ComboboxEmpty>No countries found.</ComboboxEmpty>
        <ComboboxList>
          {(country: Country) => (
            <ComboboxItem key={country.code} value={country}>
              <span aria-hidden="true" className="text-base">
                {country.flag}
              </span>
              <span>{country.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

const input = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(
    '[data-slot="input-group-control"]'
  ) as HTMLElement;

async function checkList(popup: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(popup);
  expectInViewport(popup);
  expectContained(popup.querySelectorAll('[data-slot="combobox-item"]'));
  expectReadableEllipses(popup);
}

/** Opens the list from the input and checks it at a 320px viewport. */
async function checkCountries(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await atViewport(320, 640, async () => {
    const popup = await openPopup(input(root), "combobox-content");
    await checkList(popup);
    await closePopup("combobox-content");
  });
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Countries items={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCountries(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <Countries items={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCountries(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <Countries items={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCountries(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Countries items={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCountries(worstCaseRoot(canvasElement));
  },
};

/** The docs' popup pattern: the value in a 256px Button, then a chevron. */
export const Trigger: Story = {
  render: () => (
    <WorstCaseFrame>
      <Combobox defaultValue={WORST[0]} items={WORST} itemToStringValue={label}>
        <ComboboxTrigger
          render={
            <Button
              className="w-64 justify-between font-normal"
              variant="outline"
            >
              <span className="min-w-0 truncate">
                <ComboboxValue placeholder="Select a country" />
              </span>
            </Button>
          }
        />
        <ComboboxContent>
          <ComboboxList>
            {(country: Country) => (
              <ComboboxItem key={country.code} value={country}>
                {country.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    const button = root.querySelector("button") as HTMLElement;
    await expect(button).toHaveTextContent(WORST[0].label);
    expectNoOverflow(root);
    // The chevron stays inside the button; the label gives way instead.
    expectContained([button]);
  },
};

interface Plan {
  description: string;
  label: string;
  value: string;
}

const PLANS: Plan[] = [
  { value: "team", label: "Team", description: LABELS.longJobTitle },
  {
    value: "enterprise",
    label: LABELS.frenchExpansion,
    description: `Billed to ${EMAILS.long}`,
  },
  { value: "free", label: "Free", description: "1 seat" },
];

/** The docs' custom-items pattern: a title and a description per item. */
export const CustomItems: Story = {
  render: () => (
    <WorstCaseFrame>
      <Combobox items={PLANS} itemToStringValue={(plan: Plan) => plan.label}>
        <ComboboxInput placeholder="Select a plan" />
        <ComboboxContent>
          <ComboboxList>
            {(plan: Plan) => (
              <ComboboxItem
                className="h-auto py-2"
                key={plan.value}
                value={plan}
              >
                <div className="wrap-anywhere flex min-w-0 flex-col">
                  <span className="font-medium">{plan.label}</span>
                  <span className="text-muted-foreground text-xs">
                    {plan.description}
                  </span>
                </div>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(input(root), "combobox-content");
      await checkList(popup);
      await closePopup("combobox-content");
    });
  },
};

const CHIPS = [LABELS.longTag, EMAILS.long, "q3", ...TAGS.slice(0, 5)];

function Chips({
  initial,
  pool,
}: {
  initial: string[];
  pool: readonly string[];
}) {
  const anchor = useComboboxAnchor();
  const [selected, setSelected] = useState<string[]>(initial);
  const [query, setQuery] = useState("");
  const items =
    query.trim() && !pool.includes(query.trim())
      ? [...pool, query.trim()]
      : pool;
  return (
    <Combobox
      items={items}
      multiple
      onInputValueChange={setQuery}
      onValueChange={(next) => {
        setSelected(next as string[]);
        setQuery("");
      }}
      value={selected}
    >
      <ComboboxChips className="w-full" ref={anchor}>
        <ComboboxValue>
          {(values: string[]) => (
            <>
              {values.map((value) => (
                <ComboboxChip key={value}>{value}</ComboboxChip>
              ))}
              <ComboboxChipsInput aria-label="Tags" />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxList>
          {(item: string) => {
            const isCreate = !pool.includes(item);
            return (
              <Fragment key={item}>
                <ComboboxItem value={item}>
                  {isCreate ? (
                    <>
                      <PlusIcon className="size-3.5" />
                      <span>Add &quot;{item}&quot;</span>
                    </>
                  ) : (
                    item
                  )}
                </ComboboxItem>
              </Fragment>
            );
          }}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

/** A tag wider than the field and an email chip: each ends readable. */
export const ChipLabels: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chips initial={CHIPS.slice(0, 3)} pool={CHIPS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectContained(root.querySelectorAll('[data-slot="combobox-chip"]'));
    expectReadableEllipses(root);
  },
};

/** A long typed value becomes the "Add …" row, which must stay in its row. */
export const CreateRow: Story = {
  render: () => (
    <WorstCaseFrame>
      <Chips initial={[]} pool={TAGS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const field = root.querySelector(
        '[data-slot="combobox-chips-input"]'
      ) as HTMLElement;
      await userEvent.click(field);
      await userEvent.type(field, LABELS.frenchExpansion);
      const popup = await popupBySlot("combobox-content");
      await expect(popup).toHaveTextContent(LABELS.frenchExpansion);
      await checkList(popup);
      await closePopup("combobox-content");
    });
  },
};

export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Countries items={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(input(root), "combobox-content");
      await expect(popup).toHaveTextContent("No countries found.");
      expectNoOverflow(popup);
      await closePopup("combobox-content");
    });
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Countries items={WORST.slice(0, 1)} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkCountries(worstCaseRoot(canvasElement));
  },
};

const HUGE = manyItems(COUNTS.huge, (index) => ({
  ...WORST[index % WORST.length],
  code: `c${index}`,
  label: `${WORST[index % WORST.length].label} ${index + 1}`,
}));

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Countries items={HUGE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await atViewport(320, 640, async () => {
      const popup = await openPopup(input(root), "combobox-content");
      await expect(
        popup.querySelectorAll('[data-slot="combobox-item"]').length
      ).toBe(COUNTS.huge);
      expectInViewport(popup);
      expectNoOverflow(popup);
      await closePopup("combobox-content");
    });
  },
};
