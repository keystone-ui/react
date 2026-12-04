import { Card, CardContent } from "@keystoneui/react/card";
import { RollingNumber } from "@keystoneui/react/rolling-number";
import { StatValue } from "@keystoneui/react/stat";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * RollingNumber in the documented stat tile (StatValue in a small Card), on
 * a 320px phone, in a 280px sidebar, in RTL and at 200% text.
 *
 * What RollingNumber renders, and where it comes from:
 *
 * | Value   | Source                                       | Limit         |
 * | ------- | -------------------------------------------- | ------------- |
 * | text    | `Intl.NumberFormat(locale, format)` of value | none          |
 * | digits  | one column per digit, `formatToParts`        | never breaks  |
 * | sr-only | the same text                                | none          |
 *
 * The text is Intl's by contract (the `format` prop doc), so NaN prints
 * "NaN" and Infinity "∞": guarding a ratio that divides by zero is the
 * consumer's. The root is `whitespace-nowrap` by design: a number never
 * breaks between two digits.
 */
const meta = {
  title: "Testing/Worst case/RollingNumber",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Case {
  format?: Intl.NumberFormatOptions;
  label: string;
  locale?: string;
  value: number;
}

const USD: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };

/** The stat demo's tile. */
const DEMO: Case[] = [
  {
    label: "Revenue this month",
    value: 48_210,
    format: { ...USD, maximumFractionDigits: 0 },
  },
];

/**
 * An eight-figure balance, a refund, German and Egyptian Arabic grouping, a
 * float sum, a compact million, and a ratio that divided by zero.
 */
const WORST: Case[] = [
  { label: "Balance", value: NUMBERS.currency, format: USD },
  { label: "Refunds", value: NUMBERS.negative, format: USD },
  {
    label: "Umsatz",
    value: NUMBERS.thousands,
    locale: "de-DE",
    format: { style: "currency", currency: "EUR" },
  },
  { label: "اللاعبون", value: NUMBERS.thousands, locale: "ar-EG" },
  { label: "Conversion", value: NUMBERS.floatSum },
  {
    label: "Followers",
    value: NUMBERS.million,
    format: { notation: "compact" },
  },
  { label: "Win rate", value: Number.NaN, format: { style: "percent" } },
];

function Tiles({ cases }: { cases: Case[] }) {
  return (
    <div className="flex flex-col gap-4">
      {cases.map((item) => (
        <Card key={item.label} size="sm">
          <CardContent className="flex flex-col gap-1">
            <div className="font-medium text-muted-foreground text-xs">
              {item.label}
            </div>
            <StatValue>
              <RollingNumber
                format={item.format}
                locale={item.locale}
                value={item.value}
              />
            </StatValue>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/**
 * No spill, each number on one line (the root is as tall as one digit
 * column), and the text Intl gives for the value, read out in full.
 */
async function expectNumbersHold(canvasElement: HTMLElement, cases: Case[]) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const numbers = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="rolling-number"]'),
    ];
    const spoken = numbers.map(
      (number) => number.querySelector(".sr-only")?.textContent
    );
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await expect(spoken).toEqual(
      cases.map((item) =>
        new Intl.NumberFormat(item.locale ?? "en-US", item.format).format(
          item.value
        )
      )
    );
    for (const number of numbers) {
      const column = number.querySelector('[data-slot="rolling-number-digit"]');
      if (column) {
        // biome-ignore lint/performance/noAwaitInLoops: one number at a time
        await expect(
          Math.abs(
            number.getBoundingClientRect().height -
              column.getBoundingClientRect().height
          )
        ).toBeLessThanOrEqual(0.5);
      }
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Tiles cases={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectNumbersHold(canvasElement, DEMO);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Tiles cases={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Tiles cases={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Tiles cases={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectNumbersHold(canvasElement, WORST);
    // NaN is Intl's text, by contract: a percent prints "NaN%".
    const [root] = worstCaseRoots(canvasElement);
    const last = [
      ...root.querySelectorAll('[data-slot="rolling-number"] .sr-only'),
    ].at(-1);
    await expect(last?.textContent).toBe("NaN%");
  },
};

/**
 * At 200% text the stat demo's figure still fits a phone tile. An
 * eight-figure amount does not: the digits never break, so a headline that
 * can grow that large takes compact notation ("$12M").
 */
const LARGE: Case[] = [
  ...DEMO,
  {
    label: "Balance",
    value: NUMBERS.currency,
    format: { ...USD, notation: "compact" },
  },
];

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Tiles cases={LARGE} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectNumbersHold(canvasElement, LARGE);
  },
};
