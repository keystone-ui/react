import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileCodeIcon, TerminalIcon } from "lucide-react";
import type * as React from "react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { endIsVisible, expectReadableEllipsis, isCut } from "./readable";

/**
 * CodeBlock under worst-case data, at 320px: file paths in the title, an
 * unbreakable token in the code, a five-digit line number, and terminal
 * output with colour codes.
 *
 * | Value        | Source                      | Limit                                   |
 * | ------------ | --------------------------- | --------------------------------------- |
 * | title (path) | `CodeBlockTitle` children   | one line, the file name kept, full path as title |
 * | title (label)| `CodeBlockTitle` children   | one line, full text as title            |
 * | code         | `CodeBlock code`            | scrolls sideways, or wraps under `wrap` |
 * | line numbers | `startLine` + line count    | the gutter fits the widest number       |
 * | footer       | `CodeBlockFooter` children  | wraps                                   |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/CodeBlock",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const SOURCE = `export function total(items: Item[]) {
  return items.reduce((sum, item) => sum + item.amount, 0);
}`;

/** One line holding a token with no break opportunity. */
const LONG_TOKEN = `const endpoint = "${URLS.long}";`;

const ANSI =
  "\u001b[32m✓\u001b[39m src/format.test.ts \u001b[2m(4 tests)\u001b[22m";

/** Paths whose file name, the end, tells them apart. */
const PATHS = {
  deep: "apps/web/src/features/billing/invoices/components/line-items/route.ts",
  sibling:
    "apps/web/src/features/billing/invoices/components/line-items/page.tsx",
  location: "packages/ui/src/features/stream/use-stream.test.ts:103:17",
  windows: "C:\\Users\\runner\\work\\keystone\\packages\\ui\\src\\table.tsx",
} as const;

const LABEL = "readFile failed: ENOENT, no such file or directory";

interface Block {
  code: string;
  icon?: React.ReactNode;
  lineNumbers?: boolean;
  startLine?: number;
  title: React.ReactNode;
  wrap?: boolean;
}

function Example({ block }: { block: Block }) {
  return (
    <CodeBlock
      code={block.code}
      lineNumbers={block.lineNumbers}
      size="sm"
      startLine={block.startLine}
      wrap={block.wrap}
    >
      <CodeBlockHeader>
        <CodeBlockTitle>
          {block.icon}
          {block.title}
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent />
    </CodeBlock>
  );
}

/** Terminal output, highlighted once Shiki loads. */
function AnsiExample() {
  const lines = useHighlightedCode(ANSI, "ansi");
  return (
    <CodeBlock code={ANSI} size="sm">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <TerminalIcon aria-hidden="true" />
          Terminal
        </CodeBlockTitle>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}

const count = new Intl.NumberFormat("en-US");

function frame(
  blocks: readonly Block[],
  options: { dir?: "rtl"; footer?: string; textScale?: 1 | 2 } = {}
) {
  return () => (
    <WorstCaseFrame
      dir={options.dir}
      textScale={options.textScale}
      width="phone"
    >
      <div className="flex flex-col gap-3">
        {blocks.map((block) => (
          <Example block={block} key={`${block.title}:${block.code}`} />
        ))}
        {options.footer === undefined ? null : (
          <CodeBlock code={SOURCE} size="sm">
            <CodeBlockContent />
            <CodeBlockFooter>{options.footer}</CodeBlockFooter>
          </CodeBlock>
        )}
      </div>
    </WorstCaseFrame>
  );
}

const titles = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot="code-block-title"]'),
];

/**
 * Nothing spills, every cut title has its full text as a title, and a path
 * keeps its file name in view when the file name alone fits.
 */
async function expectBlocks(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
  // Every title, cut or not, carries its text: [text, title attribute].
  const pairs = titles(root).map((title) => {
    const text = (title.textContent ?? "").trim();
    return [text || null, title.getAttribute("title")];
  });
  await expect(pairs).toEqual(pairs.map(([text]) => [text, text]));
}

const PATH_SEPARATOR = /[/\\]/;

/** The titles that are paths keep their last character (the file name) in view. */
async function expectFileNamesShow(root: HTMLElement) {
  const hidden = titles(root)
    .filter(
      (title) =>
        PATH_SEPARATOR.test(title.textContent ?? "") && !endIsVisible(title)
    )
    .map((title) => (title.textContent ?? "").trim());
  await expect(hidden).toEqual([]);
}

export const Demo: Story = {
  render: frame([{ code: SOURCE, title: "total.ts" }]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBlocks(root);
    const [title] = titles(root);
    await expect(isCut(title)).toBe(false);
  },
};

const WORST: Block[] = [
  { code: SOURCE, title: PATHS.deep },
  { code: SOURCE, title: PATHS.sibling },
  {
    code: SOURCE,
    icon: <FileCodeIcon aria-hidden="true" />,
    title: PATHS.location,
  },
  { code: SOURCE, title: PATHS.windows },
  { code: LONG_TOKEN, title: LABEL },
  { code: LONG_TOKEN, lineNumbers: true, title: "wrapped.ts", wrap: true },
  {
    code: SOURCE,
    lineNumbers: true,
    startLine: 99_998,
    title: "generated/schema.ts",
  },
];

const FOOTER = `Showing ${count.format(1284)} of ${count.format(12_840)} lines from ${URLS.long}`;

export const WorstCase: Story = {
  render: frame(WORST, { footer: FOOTER }),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBlocks(root);
    await expectFileNamesShow(root);
    // The two siblings differ only in the file name, which shows in both.
    const [deep, sibling] = titles(root);
    await expect(deep.getAttribute("title")).toBe(PATHS.deep);
    await expect(sibling.getAttribute("title")).toBe(PATHS.sibling);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, { dir: "rtl", footer: FOOTER }),
};

export const WorstCaseLargeText: Story = {
  render: frame(WORST, { footer: FOOTER, textScale: 2 }),
  play: async ({ canvasElement }) => {
    // At 200% text a long file name can be wider than the header on its own,
    // so it is cut too; its full path is still the title.
    await expectBlocks(worstCaseRoot(canvasElement));
  },
};

/** Terminal output paints no escape sequences, before and after Shiki. */
export const Ansi: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <AnsiExample />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBlocks(root);
    const content = root.querySelector('[data-slot="code-block-content"]');
    await expect(content?.textContent).not.toContain("[32m");
    await expect(content?.textContent).toContain("src/format.test.ts");
  },
};

export const One: Story = {
  render: frame([{ code: "x", title: "a" }]),
  play: async ({ canvasElement }) => {
    await expectBlocks(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: frame([{ code: "", title: "" }]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBlocks(root);
    // An empty block still shows one line of its height.
    const lines = root.querySelectorAll('[data-slot="code-block-line"]');
    await expect(lines).toHaveLength(1);
    await expect(lines[0].getBoundingClientRect().height).toBeGreaterThan(0);
  },
};

const MANY_LINES = Array.from(
  { length: 1000 },
  (_, index) => `log("line ${index + 1}");`
).join("\n");

export const Huge: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <CodeBlock code={MANY_LINES} lineNumbers size="sm" startLine={9001}>
        <CodeBlockHeader>
          <CodeBlockTitle>{PATHS.deep}</CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockContent className="max-h-64 overflow-y-auto" />
      </CodeBlock>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectBlocks(root);
    await expectFileNamesShow(root);
    await expect(
      root.querySelectorAll('[data-slot="code-block-line"]')
    ).toHaveLength(1000);
  },
};
