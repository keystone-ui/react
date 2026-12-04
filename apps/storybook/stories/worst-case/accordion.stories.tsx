import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@keystoneui/react/accordion";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LONG_DESCRIPTION, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { expectNoOverlap, textRects } from "./geometry";

/**
 * Accordion in the default demo's box variant, on a 320px phone, in RTL and
 * at 200% text, with the default chevron and a custom icon.
 *
 * What Accordion renders, and where it comes from:
 *
 * | Value    | Source                    | Limit              |
 * | -------- | ------------------------- | ------------------ |
 * | question | `AccordionTrigger` text   | none found         |
 * | answer   | `AccordionPanel` children | none found         |
 * | chevron  | built in, or `chevronIcon` | 12px               |
 *
 * An FAQ question wraps to two or three lines on a phone, and a support
 * question can quote a URL.
 */
const meta = {
  title: "Testing/Worst case/Accordion",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Entry {
  answer: string;
  question: string;
}

const DEMO: Entry[] = [
  {
    question: "What makes our UI different?",
    answer: "Our UI focuses on developer experience and performance.",
  },
  {
    question: "How can I customize the components?",
    answer: "Use our CSS variables for global styling.",
  },
];

const WORST: Entry[] = [
  {
    question:
      "Why does my invoice show a different amount from the one in the order confirmation email I received last week?",
    answer: LONG_DESCRIPTION,
  },
  {
    question: `Why can't I open ${URLS.long}?`,
    answer: "Check that the link has not expired.",
  },
];

function Faq({ custom, entries }: { custom?: boolean; entries: Entry[] }) {
  return (
    <Accordion defaultValue={["0"]} variant="box">
      {entries.map((entry, index) => (
        <AccordionItem key={entry.question} value={String(index)}>
          <AccordionHeader>
            <AccordionTrigger
              chevronIcon={
                custom ? (
                  <Plus aria-hidden="true" className="size-3 shrink-0" />
                ) : undefined
              }
            >
              {entry.question}
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel>{entry.answer}</AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

/**
 * No spill; the question never runs under its chevron; and the chevron sits
 * on the question's first line, not adrift in the middle of three.
 */
async function expectFaqHolds(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const trigger of root.querySelectorAll(
      '[data-slot="accordion-trigger"]'
    )) {
      const icon = trigger.querySelector(":scope > svg, :scope > span");
      if (!icon) {
        continue;
      }
      expectNoOverlap(trigger, icon);
      const [first] = textRects(trigger).sort((a, b) => a.top - b.top);
      const svg = (icon.querySelector("svg") ?? icon).getBoundingClientRect();
      // biome-ignore lint/performance/noAwaitInLoops: one trigger at a time
      await expect(
        Math.abs(svg.top + svg.height / 2 - (first.top + first.height / 2))
      ).toBeLessThanOrEqual(2);
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Faq entries={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectFaqHolds(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Faq entries={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame>
        <Faq custom entries={WORST} />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Faq entries={WORST} />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectFaqHolds(canvasElement);
    // In RTL the question starts at the right and the chevron is at the left.
    const rtl = worstCaseRoots(canvasElement)[2];
    const trigger = rtl.querySelector(
      '[data-slot="accordion-trigger"]'
    ) as HTMLElement;
    const icon = trigger.querySelector(":scope > svg") as Element;
    await expect(icon.getBoundingClientRect().left).toBeLessThan(
      trigger.getBoundingClientRect().left + trigger.offsetWidth / 2
    );
    await expect(getComputedStyle(trigger).textAlign).toMatch(/start|right/);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Faq entries={WORST} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectFaqHolds(canvasElement);
  },
};
