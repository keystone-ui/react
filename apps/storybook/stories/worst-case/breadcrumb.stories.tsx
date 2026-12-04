import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@keystoneui/react/breadcrumb";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";

/**
 * Breadcrumb with a record's name as the current page, on a 320px phone,
 * in RTL and at 200% text.
 *
 * What Breadcrumb renders, and where it comes from:
 *
 * | Value     | Source                          | Limit                       |
 * | --------- | ------------------------------- | --------------------------- |
 * | links     | `BreadcrumbLink` children       | list wraps, `wrap-anywhere` |
 * | page      | `BreadcrumbPage` children       | as above                    |
 * | separator | a chevron, or children          | 14px                        |
 * | ellipsis  | built in, sr-only "More"        | 36px                        |
 */
const meta = {
  title: "Testing/Worst case/Breadcrumb",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Trail({ links, page }: { links: string[]; page: string }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        {links.map((link) => (
          <Fragment key={link}>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#">{link}</BreadcrumbLink>
            </BreadcrumbItem>
          </Fragment>
        ))}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{page}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/**
 * No spill, and each separator's chevron points along the reading
 * direction: right in LTR, left in RTL.
 */
async function expectTrailHolds(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    const rtl = root.closest("[dir]")?.getAttribute("dir") === "rtl";
    const chevron = root.querySelector(
      '[data-slot="breadcrumb-separator"] svg'
    ) as SVGElement;
    // lucide's chevron-right is "m9 18 6-6-6-6": its tip is half way along.
    const path = chevron.querySelector("path") as SVGPathElement;
    const point = path.getPointAtLength(path.getTotalLength() / 2);
    const matrix = (chevron as SVGGraphicsElement).getScreenCTM() as DOMMatrix;
    const tip = new DOMPoint(point.x, point.y).matrixTransform(matrix);
    const box = chevron.getBoundingClientRect();
    const pointsRight = tip.x > box.left + box.width / 2;
    // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
    await expect(pointsRight).toBe(!rtl);
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Trail links={["Users"]} page="Ana Moreno" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTrailHolds(canvasElement);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Trail
          links={["Workspaces", NAMES.withSuffix]}
          page={FILE_NAMES.camera}
        />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Trail
          links={["Workspaces", NAMES.withSuffix]}
          page={FILE_NAMES.camera}
        />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectTrailHolds(canvasElement);
  },
};

// Its own story: the root font size is page-wide, so a 200% frame beside
// the others would scale them too.
export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Trail
        links={["Workspaces", NAMES.withSuffix]}
        page={FILE_NAMES.camera}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectTrailHolds(canvasElement);
  },
};
