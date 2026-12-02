import { Button } from "@keystoneui/react/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { stripAnsi } from "@keystoneui/react/code-highlight";
import { useHighlightedCode } from "@keystoneui/react/use-highlighted-code";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useId, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/CodeBlock",
  component: CodeBlock,
  parameters: {
    docs: {
      description: {
        component:
          "Code, terminal output, logs and diffs, with an optional header, footer and copy button. Plain text by default; useHighlightedCode (a separate subpath) adds Shiki colours from the theme tokens.",
      },
    },
  },
  tags: ["autodocs"],
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A focused part's outline as the user sees it: the computed style, and any
 * ancestor that hides overflow and would clip it. The library's outline is
 * Button's: 2px solid at offset 2px (the browser's own ring is `auto` 1px).
 */
function readFocusOutline(el: HTMLElement) {
  const style = getComputedStyle(el);
  const reach =
    Number.parseFloat(style.outlineOffset) +
    Number.parseFloat(style.outlineWidth);
  const box = el.getBoundingClientRect();
  const clippedBy: string[] = [];
  for (let a = el.parentElement; a; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (s.overflowX === "visible" && s.overflowY === "visible") {
      continue;
    }
    const b = a.getBoundingClientRect();
    const left = b.left + a.clientLeft;
    const top = b.top + a.clientTop;
    if (
      box.left - reach < left - 0.5 ||
      box.top - reach < top - 0.5 ||
      box.right + reach > left + a.clientWidth + 0.5 ||
      box.bottom + reach > top + a.clientHeight + 0.5
    ) {
      clippedBy.push(a.dataset.slot ?? a.tagName.toLowerCase());
    }
  }
  return {
    focusVisible: el.matches(":focus-visible"),
    style: style.outlineStyle,
    width: style.outlineWidth,
    offset: style.outlineOffset,
    clippedBy,
  };
}

/** Focus `el`, let its colour transition settle, read, and blur. */
async function focusAndRead(el: HTMLElement) {
  el.focus();
  await new Promise((r) => setTimeout(r, 300));
  const outline = readFocusOutline(el);
  el.blur();
  return outline;
}

const LIBRARY_OUTLINE = {
  focusVisible: true,
  style: "solid",
  width: "2px",
  offset: "2px",
  clippedBy: [],
};

/** Corner radii, clockwise from top-left. */
function cornerRadii(el: HTMLElement) {
  const s = getComputedStyle(el);
  return [
    s.borderTopLeftRadius,
    s.borderTopRightRadius,
    s.borderBottomRightRadius,
    s.borderBottomLeftRadius,
  ];
}

const SOURCE = `import { Button } from "@/components/ui/button";

export function SaveButton() {
  return <Button>Save changes</Button>;
}`;

export const Default: Story = {
  args: { code: SOURCE },
  render: (args) => (
    <CodeBlock {...args} className="max-w-lg">
      <CodeBlockHeader>
        <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent />
    </CodeBlock>
  ),
  // The scroll region draws the library's keyboard focus outline, not the
  // browser's 1px `auto` ring. The root clips overflow, so the outline sits
  // inside the region (offset -2px) where it can be seen.
  play: async ({ canvasElement }) => {
    const region = canvasElement.querySelector(
      "[data-slot='code-block-content']"
    ) as HTMLElement;
    await expect(await focusAndRead(region)).toEqual({
      ...LIBRARY_OUTLINE,
      offset: "-2px",
    });
    // The inset outline follows the root's corners where the region meets
    // them, so the root's rounding does not cut it; the edge under the
    // header stays square.
    const [, , rootBottom] = cornerRadii(
      region.closest("[data-slot='code-block']") as HTMLElement
    );
    await expect(rootBottom).not.toBe("0px");
    await expect(cornerRadii(region)).toEqual([
      "0px",
      "0px",
      rootBottom,
      rootBottom,
    ]);
  },
};

export const LineNumbers: Story = {
  args: { code: SOURCE, highlightLines: [4], lineNumbers: true },
  render: (args) => (
    <CodeBlock {...args} className="max-w-lg">
      <CodeBlockContent />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    // Without a header the region shares all four corners with the root.
    const region = canvasElement.querySelector(
      "[data-slot='code-block-content']"
    ) as HTMLElement;
    const root = region.closest("[data-slot='code-block']") as HTMLElement;
    await expect(cornerRadii(root)[0]).not.toBe("0px");
    await expect(cornerRadii(region)).toEqual(cornerRadii(root));

    const lines = canvasElement.querySelectorAll<HTMLElement>("[data-line]");
    // The number is generated content, so the line's own text never holds it
    // and a copy of the selection never includes it.
    const marker = getComputedStyle(lines[0], "::before").content;
    await expect(marker).not.toBe("none");
    await expect(lines[0].textContent?.startsWith("1")).toBe(false);
    await expect(getComputedStyle(lines[3]).backgroundColor).not.toBe(
      getComputedStyle(lines[2]).backgroundColor
    );
  },
};

export const Diff: Story = {
  args: {
    code: " function a() {\n-  return 1;\n+  return 2;\n }",
    diff: true,
  },
  render: (args) => (
    <CodeBlock {...args} className="max-w-lg">
      <CodeBlockContent />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const [, removed, added] =
      canvasElement.querySelectorAll<HTMLElement>("[data-line]");
    await expect(removed.dataset.diff).toBe("remove");
    await expect(added.dataset.diff).toBe("add");
    await expect(getComputedStyle(added).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    );
  },
};

export const Terminal: Story = {
  args: {
    code: "$ pnpm smoke:install\n✔ vite-src / ui\n\nOK — 54 install(s) typechecked.",
    size: "sm",
    wrap: true,
  },
  render: (args) => (
    <CodeBlock {...args} className="max-w-sm">
      <CodeBlockHeader>
        <CodeBlockTitle>Terminal</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const pre = within(canvasElement).getByText(
      (_, el) => el?.tagName === "PRE"
    );
    await expect(getComputedStyle(pre).whiteSpace).toBe("pre-wrap");
    // The scroll region is reachable by keyboard.
    await expect(pre.tabIndex).toBe(0);
  },
};

/** A token with no break opportunity: a URL, a hash or a base64 string. */
const LONG_TOKEN = `https://example.com/${"a".repeat(180)}`;

/** The top of a line's first character, relative to the line's own box. */
function firstCharTop(line: HTMLElement) {
  const text = document
    .createTreeWalker(line, NodeFilter.SHOW_TEXT)
    .nextNode() as Text;
  const range = document.createRange();
  range.setStart(text, 0);
  range.setEnd(text, 1);
  const charBox = range.getBoundingClientRect();
  const lineBox = line.getBoundingClientRect();
  // Two empty rectangles would compare equal; the line must be rendered.
  expect(charBox.width).toBeGreaterThan(0);
  expect(charBox.height).toBeGreaterThan(0);
  expect(lineBox.height).toBeGreaterThan(0);
  return charBox.top - lineBox.top;
}

/**
 * `wrap` wraps a line that has no break opportunity instead of scrolling, and
 * a wrapped line keeps its number beside its first row and its background on
 * every row. Without `wrap` the same line still scrolls, and its highlight
 * still reaches the end of the scroll.
 */
export const WrapLongToken: Story = {
  args: { code: `${LONG_TOKEN}\nshort`, highlightLines: [1] },
  render: (args) => (
    // A block parent, so the width is fixed and no grid or flex item minimum
    // stretches the blocks.
    <div style={{ width: 320 }}>
      <CodeBlock {...args} data-testid="wrap" wrap>
        <CodeBlockContent />
      </CodeBlock>
      <CodeBlock
        {...args}
        className="mt-4"
        data-testid="numbered"
        lineNumbers
        wrap
      >
        <CodeBlockContent />
      </CodeBlock>
      <CodeBlock {...args} className="mt-4" data-testid="scroll">
        <CodeBlockContent />
      </CodeBlock>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const parts = (id: string) => {
      const root = canvasElement.querySelector(
        `[data-testid='${id}']`
      ) as HTMLElement;
      const pre = root.querySelector("pre") as HTMLElement;
      const [long, short] = root.querySelectorAll<HTMLElement>("[data-line]");
      return { pre, long, short };
    };

    // Wrapped: nothing overflows sideways, the long line takes several rows,
    // and its highlight spans the region's width on all of them.
    const wrap = parts("wrap");
    await expect(wrap.pre.scrollWidth).toBeLessThanOrEqual(
      wrap.pre.clientWidth
    );
    const longBox = wrap.long.getBoundingClientRect();
    await expect(longBox.height).toBeGreaterThan(
      wrap.short.getBoundingClientRect().height * 2
    );
    // `clientWidth` is rounded, so allow a pixel.
    await expect(
      Math.abs(longBox.width - wrap.pre.clientWidth)
    ).toBeLessThanOrEqual(1);
    await expect(getComputedStyle(wrap.long).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    );

    // Numbered and wrapped: the code starts on the same row as its number,
    // as it does on a short line.
    const numbered = parts("numbered");
    await expect(numbered.pre.scrollWidth).toBeLessThanOrEqual(
      numbered.pre.clientWidth
    );
    await expect(firstCharTop(numbered.long)).toBe(
      firstCharTop(numbered.short)
    );

    // Not wrapped: the line scrolls, and at the end of the scroll the
    // highlight still reaches the region's right edge.
    const scroll = parts("scroll");
    await expect(scroll.pre.scrollWidth).toBeGreaterThan(
      scroll.pre.clientWidth
    );
    scroll.pre.scrollLeft = scroll.pre.scrollWidth;
    const preBox = scroll.pre.getBoundingClientRect();
    await expect(
      Math.round(scroll.long.getBoundingClientRect().right)
    ).toBeGreaterThanOrEqual(
      Math.round(preBox.left + scroll.pre.clientLeft + scroll.pre.clientWidth)
    );
    scroll.pre.scrollLeft = 0;
  },
};

/** Spaces only, a tab only, then a truly empty line (highlighted). */
const WHITESPACE_LINES = "alpha\n   \n\t\n\nomega";

/** What a user's drag-select over the block's code would copy. */
function selectedText(root: HTMLElement) {
  const selection = window.getSelection() as Selection;
  selection.selectAllChildren(root.querySelector("code") as HTMLElement);
  const text = selection.toString();
  selection.removeAllRanges();
  return text;
}

/**
 * Wrapped and numbered, a line of only spaces or only a tab still selects and
 * copies its white space, exactly as the same block does unwrapped, and a
 * truly empty highlighted line keeps its height and background.
 */
export const WrapWhitespaceLines: Story = {
  args: { code: WHITESPACE_LINES, highlightLines: [4] },
  render: (args) => (
    <div style={{ width: 320 }}>
      <CodeBlock {...args} data-testid="wrapped" lineNumbers wrap>
        <CodeBlockContent />
      </CodeBlock>
      <CodeBlock {...args} className="mt-4" data-testid="unwrapped" lineNumbers>
        <CodeBlockContent />
      </CodeBlock>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const root = (id: string) =>
      canvasElement.querySelector(`[data-testid='${id}']`) as HTMLElement;
    const wrapped = selectedText(root("wrapped"));
    const unwrapped = selectedText(root("unwrapped"));

    await expect(JSON.stringify(wrapped)).toBe(JSON.stringify(unwrapped));
    await expect(wrapped).toContain("   ");
    await expect(wrapped).toContain("\t");
    await expect(wrapped).not.toMatch(/\d/);

    const empty = root("wrapped").querySelector<HTMLElement>(
      "[data-line='4']"
    ) as HTMLElement;
    await expect(empty.getBoundingClientRect().height).toBeGreaterThan(0);
    await expect(getComputedStyle(empty).backgroundColor).not.toBe(
      "rgba(0, 0, 0, 0)"
    );
  },
};

/** The tokens a highlighted line renders, once Shiki has loaded. */
function highlightedTokens(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>("code span[style]")];
}

/**
 * A selection's text with each blank line's no-break space dropped: an empty
 * line holds one so it keeps its height.
 */
function copiedText(root: HTMLElement) {
  return selectedText(root).replaceAll(NBSP, "");
}

const NBSP = String.fromCharCode(0xa0);

/** The colour a CSS value computes to inside `root`. */
function computedColor(root: HTMLElement, value: string) {
  const probe = document.createElement("span");
  probe.style.color = value;
  root.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const TSX_SOURCE = `import { Button } from "@/components/ui/button";

export function SaveButton({ pending }: { pending: boolean }) {
  // Keep the label while the request runs.
  return <Button loading={pending}>Save changes</Button>;
}`;

function HighlightedExample() {
  const lines = useHighlightedCode(TSX_SOURCE, "tsx");
  return (
    <CodeBlock
      className="max-w-lg"
      code={TSX_SOURCE}
      highlightLines={[4, 5]}
      lineNumbers
    >
      <CodeBlockHeader>
        <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}

const LEADING_DIGIT_LINE = /^\d/m;
// Regular expressions, not strings: the stories-vs-demos lint reads every
// string `name:` in this file as a story name.
const SHOW_MORE = /^Show more$/;
const SHOW_LESS = /^Show less$/;
const COPY_CODE = /^Copy code$/;

/**
 * Shiki colours resolve from the theme's tokens: a keyword paints
 * `--destructive`, a comment `--muted-foreground`. Copying a selection still
 * skips the line numbers.
 */
export const Highlighting: Story = {
  args: { code: TSX_SOURCE },
  render: () => <HighlightedExample />,
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(highlightedTokens(canvasElement).length).toBeGreaterThan(10)
    );
    const tokens = highlightedTokens(canvasElement);
    const keyword = tokens.find((t) => t.textContent === "import");
    const comment = tokens.find((t) => t.textContent?.includes("Keep the"));
    const root = canvasElement.querySelector(
      "[data-slot='code-block']"
    ) as HTMLElement;

    await expect(getComputedStyle(keyword as HTMLElement).color).toBe(
      computedColor(root, "var(--destructive)")
    );
    await expect(getComputedStyle(comment as HTMLElement).color).toBe(
      computedColor(root, "var(--muted-foreground)")
    );
    await expect(copiedText(root)).toBe(TSX_SOURCE);
    await expect(selectedText(root)).not.toMatch(LEADING_DIGIT_LINE);
  },
};

const ANSI_OUTPUT = `$ pnpm test
\u001b[32m✓\u001b[39m src/format.test.ts \u001b[2m(4 tests)\u001b[22m
\u001b[31m✗\u001b[39m src/stream.test.ts \u001b[2m(3 tests | 1 failed)\u001b[22m

Tests  \u001b[31m1 failed\u001b[39m | \u001b[32m13 passed\u001b[39m (14)`;

function AnsiExample() {
  const lines = useHighlightedCode(ANSI_OUTPUT, "ansi");
  return (
    <CodeBlock
      className="max-w-lg"
      code={stripAnsi(ANSI_OUTPUT)}
      size="sm"
      wrap
    >
      <CodeBlockHeader>
        <CodeBlockTitle>Terminal</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}

/** Terminal colours render, and the escape codes never reach a copy. */
export const Ansi: Story = {
  args: { code: stripAnsi(ANSI_OUTPUT) },
  render: () => <AnsiExample />,
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(highlightedTokens(canvasElement).length).toBeGreaterThan(5)
    );
    const root = canvasElement.querySelector(
      "[data-slot='code-block']"
    ) as HTMLElement;
    await expect(copiedText(root)).toBe(stripAnsi(ANSI_OUTPUT));
    const tokens = highlightedTokens(canvasElement);
    const failed = tokens.find((t) => t.textContent === "1 failed");
    const passed = tokens.find((t) => t.textContent === "13 passed");
    await expect(getComputedStyle(failed as HTMLElement).color).toBe(
      computedColor(root, "var(--destructive)")
    );
    await expect(getComputedStyle(passed as HTMLElement).color).not.toBe(
      getComputedStyle(failed as HTMLElement).color
    );
  },
};

/** Numbers start at `startLine`, and the gutter widens for three digits. */
export const StartLine: Story = {
  args: {
    code: "  const result = streamText({\n    model,\n    messages,\n  });\n\n  return result.toUIMessageStreamResponse();",
    highlightLines: [100],
    lineNumbers: true,
    startLine: 96,
  },
  render: (args) => (
    <CodeBlock {...args} className="max-w-lg">
      <CodeBlockContent />
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const lines = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-line]"),
    ];
    await expect(lines.map((l) => l.dataset.line)).toEqual([
      "96",
      "97",
      "98",
      "99",
      "100",
      "101",
    ]);
    await expect(lines[4].dataset.highlighted).toBe("true");
    // Every number gets the same gutter, wide enough for three digits, so the
    // code stays in one column.
    const widths = lines.map((l) => getComputedStyle(l, "::before").width);
    await expect(new Set(widths).size).toBe(1);
    const fontSize = Number.parseFloat(getComputedStyle(lines[0]).fontSize);
    await expect(Number.parseFloat(widths[0])).toBeGreaterThan(fontSize);
  },
};

/** Failed tool output: the block, its header and its title take the destructive token. */
export const Destructive: Story = {
  args: {
    code: "Error: ENOENT: no such file or directory, open 'src/config.json'\n    at readConfig (src/load.ts:12:20)",
    size: "sm",
    variant: "destructive",
    wrap: true,
  },
  render: (args) => (
    <div className="flex max-w-lg flex-col gap-4">
      <CodeBlock {...args}>
        <CodeBlockHeader>
          <CodeBlockTitle>readFile failed</CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockContent />
      </CodeBlock>
      <CodeBlock {...args} variant="default">
        <CodeBlockHeader>
          <CodeBlockTitle>readFile output</CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockContent />
      </CodeBlock>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const [failed, ok] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot='code-block']"
    );
    await expect(failed.dataset.variant).toBe("destructive");
    const title = (root: HTMLElement) =>
      root.querySelector("[data-slot='code-block-title']") as HTMLElement;
    const destructive = computedColor(failed, "var(--destructive)");
    await expect(getComputedStyle(title(failed)).color).toBe(destructive);
    await expect(
      getComputedStyle(failed.querySelector("pre") as HTMLElement).color
    ).toBe(destructive);
    await expect(getComputedStyle(title(ok)).color).not.toBe(destructive);
    await expect(getComputedStyle(failed).borderTopColor).not.toBe(
      getComputedStyle(ok).borderTopColor
    );
  },
};

const LONG_SOURCE = Array.from(
  { length: 30 },
  (_, index) => `const line${index + 1} = ${index + 1};`
).join("\n");

function ShowMoreExample() {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <CodeBlock className="max-w-lg" code={LONG_SOURCE} lineNumbers>
      <CodeBlockContent
        className={
          expanded ? undefined : "ks-scroll-fade max-h-64 overflow-y-hidden"
        }
        id={id}
      />
      <CodeBlockFooter className="justify-center">
        <Button
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          size="xs"
          variant="ghost"
        >
          {expanded ? "Show less" : "Show more"}
        </Button>
      </CodeBlockFooter>
    </CodeBlock>
  );
}

/** The footer's toggle caps and uncaps the content. */
export const ShowMore: Story = {
  args: { code: LONG_SOURCE },
  render: () => <ShowMoreExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pre = canvasElement.querySelector("pre") as HTMLElement;
    const toggle = canvas.getByRole("button", { name: SHOW_MORE });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-controls", pre.id);
    await expect(pre.clientHeight).toBeLessThanOrEqual(256);
    await expect(pre.scrollHeight).toBeGreaterThan(pre.clientHeight);
    // The footer sits below the capped content, inside the block.
    const footer = canvasElement.querySelector(
      "[data-slot='code-block-footer']"
    ) as HTMLElement;
    await expect(footer.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      Math.floor(pre.getBoundingClientRect().bottom)
    );

    await userEvent.click(toggle);
    const expandedToggle = canvas.getByRole("button", { name: SHOW_LESS });
    await expect(expandedToggle).toHaveAttribute("aria-expanded", "true");
    await expect(pre.clientHeight).toBeGreaterThan(256);
    await expect(pre.scrollHeight).toBeLessThanOrEqual(pre.clientHeight + 1);

    await userEvent.click(expandedToggle);
    await expect(
      canvas.getByRole("button", { name: SHOW_MORE })
    ).toHaveAttribute("aria-expanded", "false");
    await expect(pre.clientHeight).toBeLessThanOrEqual(256);
  },
};

const STREAM_SOURCE = `export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return debounced;
}`;

function StreamingExample() {
  const [length, setLength] = useState(0);
  const streaming = length < STREAM_SOURCE.length;
  useEffect(() => {
    if (!streaming) {
      return;
    }
    const timeout = setTimeout(() => setLength(length + 6), 16);
    return () => clearTimeout(timeout);
  }, [length, streaming]);
  const partial = STREAM_SOURCE.slice(0, length);
  const lines = useHighlightedCode(partial, "ts");
  return (
    <CodeBlock
      className="max-w-lg"
      code={partial}
      data-streaming={streaming || undefined}
      lineNumbers
    >
      <CodeBlockHeader>
        <CodeBlockTitle>hooks/use-debounce.ts</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton disabled={streaming} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lines={lines} />
    </CodeBlock>
  );
}

/** Code that arrives a few characters at a time ends fully highlighted. */
export const Streaming: Story = {
  args: { code: STREAM_SOURCE },
  render: () => <StreamingExample />,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector(
      "[data-slot='code-block']"
    ) as HTMLElement;
    await waitFor(
      () => expect(root.hasAttribute("data-streaming")).toBe(false),
      { timeout: 5000 }
    );
    await waitFor(() =>
      expect(highlightedTokens(canvasElement).length).toBeGreaterThan(20)
    );
    await expect(root.querySelectorAll("[data-line]")).toHaveLength(10);
    await expect(copiedText(root)).toBe(STREAM_SOURCE);
    await expect(
      within(root).getByRole("button", { name: COPY_CODE })
    ).toBeEnabled();
  },
};

const CHANGE = [
  { text: "export function Search() {", variant: "default" },
  { text: "  const results = useSearch(query);", variant: "removed" },
  { text: "  const debounced = useDebounce(query, 300);", variant: "added" },
  { text: "  const results = useSearch(debounced);", variant: "added" },
  { text: "", variant: "default" },
  {
    text: "  return <SearchResults results={results} />;",
    variant: "highlighted",
  },
  { text: "}", variant: "default" },
] as const;

/**
 * Lines built with `CodeBlockLine`: a selection copies the code alone, with
 * no line numbers and no `+` or `−` markers, and keeps the blank line.
 */
export const Lines: Story = {
  args: { code: CHANGE.map((line) => line.text).join("\n") },
  render: (args) => (
    <CodeBlock {...args} className="max-w-lg" lineNumbers>
      <CodeBlockContent>
        {CHANGE.map((line, index) => (
          <CodeBlockLine key={index} variant={line.variant}>
            {line.text}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector(
      "[data-slot='code-block']"
    ) as HTMLElement;
    // Exactly the source: no numbers, no markers, the blank line kept.
    await expect(copiedText(root)).toBe(
      CHANGE.map((line) => line.text).join("\n")
    );

    const [, removed, added] = root.querySelectorAll<HTMLElement>(
      "[data-slot='code-block-line']"
    );
    // The markers are drawn, so the change does not rely on colour.
    await expect(getComputedStyle(added, "::after").content).toBe('"+"');
    await expect(getComputedStyle(removed, "::after").content).toBe('"−"');
    await expect(getComputedStyle(added).backgroundColor).not.toBe(
      getComputedStyle(removed).backgroundColor
    );
  },
};
