import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  type TraceStatus,
  TraceTitle,
} from "@keystoneui/react/trace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArrowUpRight,
  Bot,
  FileText,
  Globe,
  Search,
  Terminal,
  TestTube,
} from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS, NAMES, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot, worstCaseRoots } from "./frame";
import {
  expectNotClipped,
  expectReadableEllipsis,
  isCut,
  visibleText,
} from "./readable";

/**
 * Trace under worst-case data, at 320px.
 *
 * What Trace renders, and where it comes from:
 *
 * | Value       | Source                                   | Limit                  |
 * | ----------- | ---------------------------------------- | ---------------------- |
 * | step title  | `TraceTitle` children (tool, command, path) | none found; one line |
 * | description | `TraceDescription` (count, duration, diff) | none found; never shrinks |
 * | status      | `TraceLine` `status`                     | running, error, pending |
 * | link title  | `TraceTitle` in an `a` (a page title)    | none found             |
 * | detail      | `TraceCollapsibleContent` children       | none found; wraps      |
 *
 * The title is one line by design, so a long command, path or test name is
 * cut. Every cut title must still be readable in full: its `title` holds the
 * whole sentence. Detail and lines sit in Collapsible panels, which clip, so
 * the plays also check nothing is cut off at a panel edge.
 *
 * Each open row indents its detail. Three levels deep (as test-results-01
 * nests a failure: the run, a test file, the failed test) at 200% text, the
 * indent must still leave the detail a usable width.
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text, sidebar), Empty, One,
 * NestedDemo and WorstCaseNestedLargeText (three levels deep).
 */
const meta = {
  title: "Testing/Worst case/Trace",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Step {
  description?: string;
  icon: typeof Terminal;
  status?: TraceStatus;
  title: string;
}

/** What an agent's run really logs: commands, paths, test names. */
const WORST_STEPS: Step[] = [
  {
    icon: FileText,
    title:
      "Read packages/ui/src/components/data-table/data-table-column-header.tsx",
  },
  {
    icon: Terminal,
    title:
      "Ran pnpm --filter @keystoneui/react exec vitest run src/use-highlighted-code.test.tsx",
    description: "2m 14s",
  },
  {
    icon: Terminal,
    status: "error",
    title: "Failed to run pnpm prisma db seed",
    description: "PrismaClientKnownRequestError",
  },
  {
    icon: TestTube,
    title:
      "Passed renders the Select all 1,284 link when every row on the page is selected",
  },
  {
    icon: Search,
    status: "running",
    title: `Searching for ${LABELS.germanCompound} in 1,284 files`,
  },
  {
    icon: FileText,
    status: "pending",
    title: "Edit apps/docs/content/docs/guides/connect-the-ai-sdk.mdx",
    description: "+1,284 −312",
  },
];

const DEMO_STEPS: Step[] = [
  { icon: Search, title: "Searched for frozen-lockfile" },
  { icon: FileText, title: "Read .github/workflows/ci.yml" },
  { icon: Terminal, title: "Ran pnpm install", description: "12s" },
];

const LINKS = [
  {
    href: URLS.long,
    title:
      "Continuous integration and deployment with GitHub Actions, GitLab CI and CircleCI | pnpm.io",
  },
];

function StepLine({ step }: { step: Step }) {
  const Icon = step.icon;
  return (
    <TraceLine status={step.status}>
      <TraceIcon>
        <Icon />
      </TraceIcon>
      <TraceTitle>{step.title}</TraceTitle>
      {step.description ? (
        <TraceDescription>{step.description}</TraceDescription>
      ) : null}
    </TraceLine>
  );
}

/**
 * The nested composition a chat uses: a subagent row that opens to its
 * steps, one of which opens to its output, and a sources row of links.
 */
function AgentRun({ steps, title }: { steps: Step[]; title: string }) {
  return (
    <Trace>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Bot />
            </TraceIcon>
            <TraceTitle>{title}</TraceTitle>
            <TraceDescription>{steps.length} steps</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {steps.map((step) => (
              <StepLine key={step.title} step={step} />
            ))}
            <TraceCollapsible defaultOpen>
              <TraceCollapsibleTrigger>
                <StepLine
                  step={{
                    icon: Terminal,
                    title: `Ran curl -sS ${URLS.long}`,
                  }}
                />
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent className="font-mono text-xs">
                {URLS.long}
              </TraceCollapsibleContent>
            </TraceCollapsible>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <Globe />
            </TraceIcon>
            <TraceTitle>
              Used {LINKS.length} {LINKS.length === 1 ? "source" : "sources"}
            </TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            {LINKS.map((link) => (
              <a
                href={link.href}
                key={link.href}
                onClick={(event) => event.preventDefault()}
              >
                <TraceLine>
                  <TraceIcon>
                    <Globe />
                  </TraceIcon>
                  <TraceTitle>
                    {link.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </TraceTitle>
                  <TraceIcon>
                    <ArrowUpRight className="rtl:-scale-x-100" />
                  </TraceIcon>
                </TraceLine>
              </a>
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

const titles = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot="trace-title"]'),
];

/**
 * Every title carries its full visible sentence as `title`, at least one of
 * them is really cut (so the check is not vacuous), and nothing spills,
 * clips at a panel edge or is cut unreadably.
 */
async function expectReadableTrace(root: HTMLElement, expectCut: boolean) {
  await layoutSettled();
  const all = titles(root);
  await expect(all.map((title) => title.getAttribute("title"))).toEqual(
    all.map((title) => visibleText(title).replace(/\s+/g, " ").trim())
  );
  if (expectCut) {
    await expect(titles(root).some((title) => isCut(title))).toBe(true);
  }
  expectReadableEllipsis(root);
  expectNotClipped(root, '[data-slot="trace-line"]');
  expectNoOverflow(root);
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <AgentRun
        steps={DEMO_STEPS}
        title="Explored the CI failure with a subagent"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTrace(worstCaseRoot(canvasElement), false);
  },
};

/**
 * Long commands, paths and test names, every status, a description beside
 * a long title, a page title in a link, and an unbreakable URL in the
 * detail, two Collapsible panels deep.
 */
export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <AgentRun
        steps={WORST_STEPS}
        title="Explored why the EU billing workers retried every invoice 47 times"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableTrace(root, true);
    // At 100% text every description, the error name included, is whole:
    // the title gives way first.
    const descriptions = [
      ...root.querySelectorAll('[data-slot="trace-description"]'),
    ];
    await expect(
      descriptions.filter((part) => isCut(part)).map((part) => part.textContent)
    ).toEqual([]);
    // The detail wraps the unbreakable URL rather than cutting it.
    const detail = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="trace-collapsible-content-inner"]'
      ),
    ].find((inner) => inner.textContent === URLS.long);
    await expect(detail).toBeDefined();
    await expect(detail?.scrollWidth).toBeLessThanOrEqual(
      (detail?.clientWidth ?? 0) + 1
    );
  },
};

/** The same run in a right-to-left chat, with an Arabic step. */
export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <AgentRun
        steps={[
          ...WORST_STEPS,
          {
            icon: Search,
            title: `بحث عن سياسة الاسترداد للخطط السنوية بواسطة ${NAMES.rtl}`,
          },
        ]}
        title="استكشاف سبب إعادة محاولة كل فاتورة 47 مرة"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTrace(worstCaseRoot(canvasElement), true);
  },
};

/** 200% text: the icon and description boxes grow, the frame does not. */
export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <AgentRun
        steps={WORST_STEPS}
        title="Explored why the EU billing workers retried every invoice 47 times"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTrace(worstCaseRoot(canvasElement), true);
  },
};

/** A 280px sidebar, the narrowest column a plan or queue sits in. */
export const WorstCaseSidebar: Story = {
  render: () => (
    <WorstCaseFrame width="sidebar">
      <AgentRun
        steps={WORST_STEPS}
        title="Explored why the EU billing workers retried every invoice 47 times"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableTrace(worstCaseRoot(canvasElement), true);
  },
};

/**
 * No steps yet: an empty Trace takes no height, and a title with no text
 * gets no empty `title` attribute.
 */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Trace data-testid="empty" />
      <Trace>
        <TraceLine status="running">
          <TraceTitle>{LABELS.empty}</TraceTitle>
        </TraceLine>
      </Trace>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const root = worstCaseRoot(canvasElement);
    const empty = root.querySelector('[data-testid="empty"]') as HTMLElement;
    await expect(empty.getBoundingClientRect().height).toBe(0);
    await expect(titles(root)[0]).not.toHaveAttribute("title");
    expectNoOverflow(root);
  },
};

/** One source: "Used 1 source", read in full. */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Trace>
        <TraceLine>
          <TraceIcon>
            <Globe />
          </TraceIcon>
          <TraceTitle>Used {1} source</TraceTitle>
          <TraceDescription>1 step</TraceDescription>
        </TraceLine>
      </Trace>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableTrace(root, false);
    await expect(titles(root)[0]).toHaveAttribute("title", "Used 1 source");
  },
};

const FAILURE = `AssertionError: expected "Select all 1,284" to be visible. See ${URLS.long}`;

/**
 * Three rows deep, as test-results-01 nests a failure: the run opens to a
 * test file, which opens to the failed test, which opens to its assertion.
 */
function ThreeDeep() {
  return (
    <Trace>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <StepLine
            step={{
              icon: TestTube,
              status: "error",
              title: "Ran 1,284 tests, 1,283 passed, 1 failed",
              description: "2m 14s",
            }}
          />
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            <TraceCollapsible defaultOpen>
              <TraceCollapsibleTrigger>
                <StepLine
                  step={{
                    icon: FileText,
                    status: "error",
                    title:
                      "packages/ui/src/components/data-table/data-table-column-header.test.tsx",
                  }}
                />
              </TraceCollapsibleTrigger>
              <TraceCollapsibleContent>
                <Trace>
                  <TraceCollapsible defaultOpen>
                    <TraceCollapsibleTrigger>
                      <StepLine
                        step={{
                          icon: TestTube,
                          status: "error",
                          title:
                            "Failed renders the Select all 1,284 link when every row on the page is selected",
                        }}
                      />
                    </TraceCollapsibleTrigger>
                    <TraceCollapsibleContent className="font-mono text-xs">
                      <p data-testid="deepest">{FAILURE}</p>
                    </TraceCollapsibleContent>
                  </TraceCollapsible>
                </Trace>
              </TraceCollapsibleContent>
            </TraceCollapsible>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

const details = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(
    '[data-slot="trace-collapsible-content-inner"]'
  ),
];

/** The indent of each detail column, as computed. */
const indentOf = (inner: HTMLElement) => {
  const style = getComputedStyle(inner);
  return {
    marginInlineStart: style.marginInlineStart,
    borderInlineStartWidth: style.borderInlineStartWidth,
    paddingInlineStart: style.paddingInlineStart,
    paddingInlineEnd: style.paddingInlineEnd,
  };
};

/**
 * How far each detail column's content starts inside the panel it sits in
 * (its margin, guide line and start padding), left to right.
 */
const contentStarts = (root: HTMLElement) =>
  details(root).map((inner) => {
    const panel = inner.parentElement as HTMLElement;
    const contentLeft =
      inner.getBoundingClientRect().left +
      inner.clientLeft +
      Number.parseFloat(getComputedStyle(inner).paddingInlineStart);
    return contentLeft - panel.getBoundingClientRect().left;
  });

/**
 * At 100% text in a wide column, the indent keeps its design size at every
 * level: the guide line under the row's icon (7px and a 1px line), 16px
 * before the detail and 4px after it.
 */
export const NestedDemo: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <ThreeDeep />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableTrace(root, false);
    await expect(details(root).map(indentOf)).toEqual(
      new Array(3).fill({
        marginInlineStart: "7px",
        borderInlineStartWidth: "1px",
        paddingInlineStart: "16px",
        paddingInlineEnd: "4px",
      })
    );
  },
};

/**
 * Three levels deep at 200% text. In a 320px phone frame each level's
 * indent stops growing with the text, so the deepest detail keeps at least
 * half the frame: at 200% text, 160px still holds about a dozen characters
 * of its monospace text a line, and a code block there keeps room for its
 * header. Each level still starts at least 16px in, so the nesting reads.
 * In a 1280px frame there is room, and the indent grows with the text.
 */
export const WorstCaseNestedLargeText: Story = {
  render: () => (
    <>
      <WorstCaseFrame textScale={2}>
        <ThreeDeep />
      </WorstCaseFrame>
      <WorstCaseFrame textScale={2} width="wide">
        <ThreeDeep />
      </WorstCaseFrame>
    </>
  ),
  play: async ({ canvasElement }) => {
    const [phone, wide] = worstCaseRoots(canvasElement);
    await expectReadableTrace(phone, true);
    expectNotClipped(phone);
    const deepest = phone.querySelector<HTMLElement>('[data-testid="deepest"]');
    await expect(details(phone).length).toBe(3);
    await expect(
      deepest?.getBoundingClientRect().width ?? 0
    ).toBeGreaterThanOrEqual(phone.getBoundingClientRect().width / 2);
    const shallow = contentStarts(phone).filter((start) => start < 16);
    await expect(shallow).toEqual([]);

    await expectReadableTrace(wide, false);
    await expect(details(wide).map(indentOf)).toEqual(
      new Array(3).fill({
        marginInlineStart: "15px",
        borderInlineStartWidth: "1px",
        paddingInlineStart: "32px",
        paddingInlineEnd: "8px",
      })
    );
  },
};
