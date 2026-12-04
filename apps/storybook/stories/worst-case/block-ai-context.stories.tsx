import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Checkpoint } from "../../../docs/demos/blocks/checkpoint-01";
import Context01 from "../../../docs/demos/blocks/context-01";
import FileTree01 from "../../../docs/demos/blocks/file-tree-01";
import InlineCitation01 from "../../../docs/demos/blocks/inline-citation-01";
import Sources01 from "../../../docs/demos/blocks/sources-01";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { expectContained, expectInViewport } from "./content-assertions";
import {
  COUNTS,
  FILE_NAMES,
  LABELS,
  LONG_DESCRIPTION,
  manyItems,
  URLS,
} from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished, atViewport } from "./geometry";
import { popupBySlot } from "./popups";
import {
  endIsVisible,
  expectNotClipped,
  expectReadableEllipsis,
  isCut,
} from "./readable";

/**
 * The context and sources AI blocks under worst-case data: sources-01,
 * inline-citation-01, context-01, checkpoint-01 and file-tree-01, at
 * 320px, in RTL and at 200% text. model-selector-01 is measured with the
 * other prompt toolbars in `block-ai-prompts.stories.tsx`.
 *
 * What the blocks render, and where it comes from:
 *
 * | Value                 | Source                               | Limit                  |
 * | --------------------- | ------------------------------------ | ---------------------- |
 * | source title          | `sources[].title`, model output      | none found             |
 * | source domain, letter | `new URL(url).hostname`              | none found             |
 * | source count          | `sources.length`, deduped by URL     | none found             |
 * | citation title        | `citations[].title`                  | none found             |
 * | citation snippet      | `citations[].snippet`                | 3 lines                |
 * | token counts          | `usage.input`, `output`, `cached`    | Intl compact           |
 * | checkpoint label      | `label`, the agent's summary         | none found             |
 * | removed messages      | `removes`                            | none found             |
 * | file and folder names | `files[].name`, `path`               | none found             |
 * | change counts         | files per change                     | none found             |
 *
 * The worst case: model-supplied pages with no title, a blank title, an
 * unbreakable URL for a title and a long host; a provider that leaves out
 * the cached count; a checkpoint named after a branch; a monorepo tree.
 */
const meta = {
  title: "Testing/Worst case/Blocks/AI context",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type RealUser = typeof import("vitest/browser").userEvent;

const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;

/** A value nobody should ever read on screen. */
const RAW_VALUE = /undefined|NaN|null|\[object Object\]/;

/** No raw `undefined`, `NaN` or `null` in the text or accessible names. */
async function expectNoRawValues(root: HTMLElement) {
  await expect(root.textContent ?? "").not.toMatch(RAW_VALUE);
  const labels = [...root.querySelectorAll("[aria-label]")].map(
    (element) => element.getAttribute("aria-label") ?? ""
  );
  await expect(labels.filter((label) => RAW_VALUE.test(label))).toEqual([]);
}

/** Everything a worst-case block must hold at its width. */
async function expectHolds(root: HTMLElement) {
  await layoutSettled();
  await animationsFinished(root);
  await expectNoRawValues(root);
  expectReadableEllipsis(root);
  expectNotClipped(root);
  expectNoOverflow(root);
}

// ---------------------------------------------------------------------------
// sources-01
// ---------------------------------------------------------------------------

const LONG_HOST = "https://docs.northwind-industries-holdings.example.com";

const WORST_SOURCES = [
  // A page the model cited with an empty title, and one with a blank one.
  { title: "", url: `${LONG_HOST}/billing/retries` },
  { title: "   ", url: "https://blog.example.org/queues" },
  // A long title on a long host: both share one line.
  {
    title:
      "Managing focus when a dialog opens and closes, and what each screen reader announces",
    url: `${LONG_HOST}/a11y/dialog-focus`,
  },
  // A title that is the page's own URL, which has nowhere to wrap.
  { title: URLS.long, url: URLS.long },
  // No host: the letter comes from the title, which starts with an emoji.
  { title: "🦊 Fox's field notes on focus traps", url: "notes/focus-traps" },
  // An internationalized host comes back from URL as punycode.
  { url: "https://münchen.example/stadtwerke/abrechnung" },
];

function sources(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Sources01 sources={WORST_SOURCES} />
    </WorstCaseFrame>
  );
}

/** Opens the list and checks every row. */
async function expectSourcesHold(root: HTMLElement) {
  const trigger = within(root).getByRole("button", { name: /^Used / });
  await userEvent.click(trigger);
  await animationsFinished(root);
  await expectHolds(root);
  const rows = [
    ...root.querySelectorAll<HTMLElement>(
      '[data-slot="trace-collapsible-content"] [data-slot="trace-line"]'
    ),
  ];
  // Every row names its page: a title, or else its domain or URL.
  await expect(
    rows.filter(
      (row) =>
        !row.querySelector('[data-slot="trace-title"]')?.textContent?.trim()
    ).length
  ).toBe(0);
  // Each letter is a whole character, never half an emoji.
  await expect(
    [...root.querySelectorAll('[data-slot="source-favicon"]')]
      .map((letter) => letter.textContent ?? "")
      .filter((letter) => !(letter.length > 0 && letter.isWellFormed()))
  ).toEqual([]);
  // A long host never squeezes the title out: a title that is cut keeps at
  // least as much room as the domain beside it.
  for (const row of rows) {
    const title = row.querySelector('[data-slot="trace-title"]');
    const domain = row.querySelector('[data-slot="trace-description"]');
    if (title && domain && isCut(title)) {
      // biome-ignore lint/performance/noAwaitInLoops: one row at a time
      await expect(title.getBoundingClientRect().width).toBeGreaterThanOrEqual(
        domain.getBoundingClientRect().width
      );
    }
  }
}

export const SourcesDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Sources01 />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectSourcesHold(worstCaseRoot(canvasElement));
  },
};

export const SourcesWorstCase: Story = {
  render: sources("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectSourcesHold(root);
    // An empty or blank title falls back to the domain.
    await expect(
      within(root).getByText("docs.northwind-industries-holdings.example.com", {
        selector: '[data-slot="trace-title"]',
      })
    ).toBeVisible();
    await expect(
      within(root).getByText("blog.example.org", {
        selector: '[data-slot="trace-title"]',
      })
    ).toBeVisible();
  },
};

export const SourcesWorstCaseRtl: Story = {
  render: sources("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectSourcesHold(worstCaseRoot(canvasElement));
  },
};

export const SourcesWorstCaseLargeText: Story = {
  render: sources("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectSourcesHold(worstCaseRoot(canvasElement));
  },
};

export const SourcesOne: Story = {
  render: () => (
    <WorstCaseFrame>
      <Sources01 sources={[WORST_SOURCES[2]]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByRole("button", { name: "Used 1 source" })
    ).toBeVisible();
    await expectSourcesHold(root);
  },
};

/** No sources: the line is not rendered at all. */
export const SourcesEmpty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Sources01 sources={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(within(root).queryByRole("button")).toBeNull();
    await expectHolds(root);
  },
};

/** 1,284 pages: the count reads with a separator. */
export const SourcesHuge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Sources01
        sources={manyItems(COUNTS.huge, (index) => ({
          title: `Result ${index + 1}`,
          url: `https://search.example.com/r/${index + 1}`,
        }))}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByRole("button", { name: "Used 1,284 sources" })
    ).toBeVisible();
    await expectHolds(root);
  },
};

// ---------------------------------------------------------------------------
// inline-citation-01
// ---------------------------------------------------------------------------

const WORST_CITATIONS: Parameters<typeof InlineCitation01>[0]["citations"] = [
  {
    // A page with no title: the card names it by its host.
    snippet: LONG_DESCRIPTION.split("\n\n")[0],
    title: "",
    url: `${LONG_HOST}/billing/retries`,
  },
  {
    // The page's own URL as its title, and no snippet.
    snippet: "",
    title: URLS.long,
    url: URLS.long,
  },
  {
    snippet: "Stadtwerke München: Abrechnung und Zählerstand.",
    title: "🦊 Abrechnung verstehen",
    url: "https://münchen.example/stadtwerke/abrechnung",
  },
];

function citations(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <InlineCitation01 citations={WORST_CITATIONS} />
    </WorstCaseFrame>
  );
}

/** Hovers each chip in turn and checks the card it opens, at 320px. */
async function expectCitationsHold(root: HTMLElement) {
  await expectHolds(root);
  const user = realUser();
  if (!user) {
    return;
  }
  const chips = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="hover-card-trigger"]'),
  ];
  // Every chip has a name beyond its number.
  await expect(
    chips
      .map((chip) => chip.querySelector(".sr-only")?.textContent ?? "")
      .filter((name) => /^Source \d+:\s*(\(|$)/.test(name.trim()))
  ).toEqual([]);
  await atViewport(320, 640, async () => {
    for (const chip of chips) {
      // biome-ignore lint/performance/noAwaitInLoops: cards open in turn
      await user.hover(chip);
      const card = await popupBySlot("hover-card-content");
      await layoutSettled();
      await expectNoRawValues(card);
      expectReadableEllipsis(card);
      expectNoOverflow(card);
      expectInViewport(card);
      expectContained([card]);
      await user.unhover(chip);
      await user.keyboard("{Escape}");
      await waitFor(
        () =>
          expect(
            document.querySelector('[data-slot="hover-card-content"]')
          ).toBeNull(),
        { timeout: 3000 }
      );
    }
  });
}

export const InlineCitationDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <InlineCitation01 />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectCitationsHold(worstCaseRoot(canvasElement));
  },
};

export const InlineCitationWorstCase: Story = {
  render: citations("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectCitationsHold(root);
    // The untitled page is named by its host, on the chip and in the card.
    await expect(
      within(root).getByRole("link", {
        name: /^Source 1: docs\.northwind-industries-holdings\.example\.com/,
      })
    ).toBeInTheDocument();
  },
};

export const InlineCitationWorstCaseRtl: Story = {
  render: citations("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectCitationsHold(worstCaseRoot(canvasElement));
  },
};

export const InlineCitationWorstCaseLargeText: Story = {
  render: citations("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectCitationsHold(worstCaseRoot(canvasElement));
  },
};

// ---------------------------------------------------------------------------
// context-01
// ---------------------------------------------------------------------------

/**
 * A provider that leaves out the cached count (undefined at runtime), one
 * past its window, and a two-million-token window nearly full.
 */
const WORST_USAGE = {
  ok: { input: 18_400, limit: 128_000, output: 4200 },
  warning: { cached: 0, input: 2_000_000, limit: 128_000, output: 9800 },
  critical: {
    cached: 1_234_567,
    input: 654_321,
    limit: 2_000_000,
    output: 98_765,
  },
} as unknown as NonNullable<Parameters<typeof Context01>[0]["samples"]>;

function context(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Context01 samples={WORST_USAGE} />
    </WorstCaseFrame>
  );
}

/** Each sample in turn: the trigger, and its card at 320px. */
async function expectContextHolds(root: HTMLElement) {
  const levels = ["Early", "Long", "Near the limit"].map((name) =>
    within(root).getByRole("button", { name })
  );
  for (const level of levels) {
    // biome-ignore lint/performance/noAwaitInLoops: one sample at a time
    await userEvent.click(level);
    await layoutSettled();
    await expectHolds(root);
    const ring = root.querySelectorAll("svg circle")[1];
    await expect(
      Number.isFinite(Number(ring?.getAttribute("stroke-dashoffset")))
    ).toBe(true);
    const user = realUser();
    if (!user) {
      continue;
    }
    const trigger = within(root).getByRole("button", {
      name: /of context used/,
    });
    await atViewport(320, 640, async () => {
      await user.hover(trigger);
      const card = await popupBySlot("hover-card-content");
      await layoutSettled();
      await expectNoRawValues(card);
      expectNoOverflow(card);
      expectInViewport(card);
      await user.unhover(trigger);
      await user.keyboard("{Escape}");
      await waitFor(
        () =>
          expect(
            document.querySelector('[data-slot="hover-card-content"]')
          ).toBeNull(),
        { timeout: 3000 }
      );
    });
  }
}

export const ContextDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Context01 />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectContextHolds(worstCaseRoot(canvasElement));
  },
};

export const ContextWorstCase: Story = {
  render: context("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectContextHolds(root);
    // Without a cached count, the early sample still adds up.
    await userEvent.click(within(root).getByRole("button", { name: "Early" }));
    await expect(
      within(root).getByRole("button", { name: /of context used/ })
    ).toHaveAccessibleName("18% of context used, 22.6K of 128K tokens");
  },
};

export const ContextWorstCaseRtl: Story = {
  render: context("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectContextHolds(worstCaseRoot(canvasElement));
  },
};

export const ContextWorstCaseLargeText: Story = {
  render: context("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectContextHolds(worstCaseRoot(canvasElement));
  },
};

// ---------------------------------------------------------------------------
// checkpoint-01
// ---------------------------------------------------------------------------

/** A label naming an identifier: one word, nowhere to break. */
const BRANCH_LABEL = "Renamed useHighlightedCodeWorkerWithFallbackAndRetry";

function Checkpoints({ restored = false }: { restored?: boolean }) {
  const noop = () => undefined;
  return (
    <div className="flex flex-col gap-4 p-3 text-sm">
      <Checkpoint
        label={BRANCH_LABEL}
        onRestore={noop}
        onUndo={noop}
        removes={COUNTS.huge}
        restored={restored}
      />
      <Checkpoint
        label={LABELS.frenchExpansion}
        onRestore={noop}
        onUndo={noop}
        removes={1}
      />
      <Checkpoint
        label={FILE_NAMES.document}
        onRestore={noop}
        onUndo={noop}
        removes={0}
      />
    </div>
  );
}

function checkpoints(
  width: FrameWidth,
  dir?: "rtl",
  textScale?: 1 | 2,
  restored?: boolean
) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Checkpoints restored={restored} />
    </WorstCaseFrame>
  );
}

export const CheckpointWorstCase: Story = {
  render: checkpoints("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectHolds(root);
    // Nothing after the last checkpoint: no Restore button for it.
    await expect(
      within(root).getAllByRole("button", { name: "Restore checkpoint" })
    ).toHaveLength(2);
    await userEvent.click(
      within(root).getAllByRole("button", { name: "Restore checkpoint" })[0]
    );
    const dialog = await popupBySlot("alert-dialog-content");
    await expect(dialog).toHaveTextContent(
      "The 1,284 messages after it are removed."
    );
    await layoutSettled();
    expectNoOverflow(dialog);
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" })
    );
  },
};

export const CheckpointWorstCaseRtl: Story = {
  render: checkpoints("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectHolds(worstCaseRoot(canvasElement));
  },
};

export const CheckpointWorstCaseLargeText: Story = {
  render: checkpoints("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectHolds(worstCaseRoot(canvasElement));
  },
};

export const CheckpointRestored: Story = {
  render: checkpoints("phone", undefined, 1, true),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(
      within(root).getByText(`Restored to ${BRANCH_LABEL}`)
    ).toBeVisible();
    await expectHolds(root);
  },
};

// ---------------------------------------------------------------------------
// file-tree-01
// ---------------------------------------------------------------------------

type Change = "added" | "modified" | "deleted";
type TreeNode = NonNullable<Parameters<typeof FileTree01>[0]["files"]>[number];

/** A tree from flat paths, as a diff lists them. */
function treeOf(paths: [string, Change][]): TreeNode[] {
  const root: TreeNode[] = [];
  for (const [path, change] of paths) {
    const parts = path.split("/");
    let level = root;
    parts.forEach((name, index) => {
      const at = parts.slice(0, index + 1).join("/");
      if (index === parts.length - 1) {
        level.push({ change, name, path: at, type: "file" });
        return;
      }
      let folder = level.find(
        (node) => node.type === "folder" && node.path === at
      );
      if (!folder) {
        folder = { children: [], name, path: at, type: "folder" };
        level.push(folder);
      }
      level = (folder as Extract<TreeNode, { type: "folder" }>).children;
    });
  }
  return root;
}

/**
 * A monorepo change: a deep app folder, a component package, a pasted
 * board deck at the root and a file whose name differs from its neighbour
 * only at the end.
 */
const WORST_TREE = treeOf([
  ["apps/docs/demos/blocks/agent-01/agent-steps.tsx", "modified"],
  ["apps/docs/demos/blocks/agent-01/agent-session-script.ts", "modified"],
  ["apps/docs/demos/blocks/chat-01/chat-turn.tsx", "modified"],
  ["apps/docs/e2e/overflow.spec.ts", "modified"],
  [
    "packages/ui/src/components/data-table/cells/currency-cell-formatter.test.tsx",
    "added",
  ],
  [
    "packages/ui/src/components/data-table/cells/currency-cell-formatter.tsx",
    "added",
  ],
  ["packages/ui/src/use-highlighted-code-worker-with-fallback.ts", "deleted"],
  [FILE_NAMES.document, "added"],
]);

function fileTree(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <FileTree01 files={WORST_TREE} />
    </WorstCaseFrame>
  );
}

/**
 * Every name has its path as a `title` and keeps its end in view (the
 * extension, the last folder). At 200% text a 320px tree has room for only
 * a few characters of a deep name, so `ends: false` checks the titles only.
 */
async function expectFileTreeHolds(root: HTMLElement, { ends = true } = {}) {
  await expectHolds(root);
  // A folder is named by its labelling span; a file by the first visible
  // span, before the change word.
  const names = [...root.querySelectorAll('[role="treeitem"]')].map((row) => {
    const labelledBy = row.getAttribute("aria-labelledby");
    const name = labelledBy
      ? document.getElementById(labelledBy)
      : [...row.children].find(
          (child) =>
            child.tagName === "SPAN" &&
            child.getAttribute("aria-hidden") !== "true" &&
            child !== row.lastElementChild
        );
    return { name, row };
  });
  await expect(
    names
      .filter(({ name, row }) => row.getAttribute("data-path") && !name)
      .map(({ row }) => row.getAttribute("data-path"))
  ).toEqual([]);
  await expect(
    names
      .filter(
        ({ name, row }) =>
          name?.getAttribute("title") !== row.getAttribute("data-path")
      )
      .map(({ row }) => row.getAttribute("data-path"))
  ).toEqual([]);
  if (ends) {
    await expect(
      names
        .filter(({ name }) => name && !endIsVisible(name))
        .map(({ row }) => row.getAttribute("data-path"))
    ).toEqual([]);
  }
}

export const FileTreeDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <FileTree01 />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectFileTreeHolds(worstCaseRoot(canvasElement));
  },
};

export const FileTreeWorstCase: Story = {
  render: fileTree("phone"),
  play: async ({ canvasElement }) => {
    await expectFileTreeHolds(worstCaseRoot(canvasElement));
  },
};

export const FileTreeWorstCaseRtl: Story = {
  render: fileTree("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectFileTreeHolds(worstCaseRoot(canvasElement));
  },
};

export const FileTreeWorstCaseLargeText: Story = {
  render: fileTree("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectFileTreeHolds(worstCaseRoot(canvasElement), { ends: false });
  },
};

/** A generated migration: 1,284 added files in one folder. */
export const FileTreeHuge: Story = {
  render: () => (
    <WorstCaseFrame>
      <FileTree01
        files={treeOf(
          manyItems(COUNTS.huge, (index) => [
            `db/migrations/${String(index + 1).padStart(4, "0")}_backfill.sql`,
            "added",
          ])
        )}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expect(within(root).getByText("1,284 added")).toBeVisible();
    await expectHolds(root);
  },
};

/** No changed files: the tree says so instead of an empty box. */
export const FileTreeEmpty: Story = {
  render: () => (
    <WorstCaseFrame>
      <FileTree01 files={[]} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectHolds(root);
    await expect(within(root).getByText("No changed files")).toBeVisible();
  },
};
