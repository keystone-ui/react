import { Badge } from "@keystoneui/react/badge";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { X as XIcon } from "lucide-react";
import { expect, within } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NAMES, TAGS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectNotClipped, expectReadableEllipsis } from "./readable";

/**
 * Badge under worst-case data, at 320px: user-entered tags with a remove
 * button (the removable demo), status labels, and tall scripts in the 20px
 * and 16px boxes.
 *
 * | Value | Source                   | Limit                                 |
 * | ----- | ------------------------ | ------------------------------------- |
 * | label | the app or the user      | none; cap it with max-w and a title    |
 * | X     | the app (removable demo) | named "Remove <tag>"                  |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), TallScripts, One,
 * Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/Badge",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The removable demo's markup (demos/badge/removable.tsx): the label is cut
 * at the row's width with the tag as its title, and the X is named.
 */
function RemovableTags({ tags }: { tags: readonly string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.map((tag) => (
        <Badge className="max-w-full gap-0" key={tag} variant="outline">
          <span className="min-w-0 truncate" title={tag}>
            {tag}
          </span>
          <button
            aria-label={`Remove ${tag}`}
            className="-my-px -ms-px -me-1.5 inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[inherit] p-0 text-foreground/60 outline-none transition-[color,box-shadow] duration-(--duration-fast) ease-(--ease-ks-out) hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            type="button"
          >
            <XIcon aria-hidden="true" size={12} />
          </button>
        </Badge>
      ))}
    </div>
  );
}

/** Every tag's X is inside the frame and named after its tag. */
async function expectTags(root: HTMLElement, tags: readonly string[]) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
  const canvas = within(root);
  for (const tag of tags) {
    // biome-ignore lint/performance/noAwaitInLoops: one tag at a time
    await expect(
      canvas.getByRole("button", { name: `Remove ${tag}` })
    ).toBeVisible();
  }
}

const DEMO = ["React", "TypeScript", "Tailwind", "Next.js"];

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <RemovableTags tags={DEMO} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement), DEMO);
  },
};

const WORST = [LABELS.longTag, LABELS.germanCompound, "q3", NAMES.cjk];

function worst(dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <RemovableTags tags={WORST} />
    </WorstCaseFrame>
  );
}

export const WorstCase: Story = {
  render: worst(),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement), WORST);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: worst("rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: worst(undefined, 2),
};

/**
 * Stacked Vietnamese diacritics and Thai in the 20px and 16px boxes, which
 * hide what overflows them: no glyph is clipped at the top or bottom.
 */
export const TallScripts: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <div className="flex flex-wrap items-center gap-2">
        {[NAMES.stackedDiacritics, "ภาษาไทย", LABELS.longStatus].map(
          (label) => (
            <Badge key={label} variant="secondary">
              {label}
            </Badge>
          )
        )}
        {[NAMES.stackedDiacritics, "ภาษาไทย"].map((label) => (
          <Badge key={label} size="sm" variant="secondary">
            {label}
          </Badge>
        ))}
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    // Vertical clipping: every glyph box inside its badge's box.
    const clipped = [
      ...root.querySelectorAll<HTMLElement>('[data-slot="badge"]'),
    ].filter((badge) => {
      const range = document.createRange();
      range.selectNodeContents(badge);
      const text = range.getBoundingClientRect();
      const box = badge.getBoundingClientRect();
      return text.top < box.top - 0.5 || text.bottom > box.bottom + 0.5;
    });
    await expect(clipped.map((badge) => badge.textContent)).toEqual([]);
    expectNotClipped(root);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <RemovableTags tags={[LABELS.longTag]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement), [LABELS.longTag]);
  },
};

export const Empty: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <RemovableTags tags={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement), []);
  },
};

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <RemovableTags tags={TAGS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTags(worstCaseRoot(canvasElement), TAGS);
  },
};
