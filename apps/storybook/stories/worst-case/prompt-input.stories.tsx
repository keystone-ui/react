import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChevronDown, Globe, Mic } from "lucide-react";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, LONG_DESCRIPTION, manyItems } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { endIsVisible, expectReadableEllipsis } from "./readable";

/**
 * PromptInput under worst-case data: the field a person messages from, at
 * 320px, with every file they could pick or paste.
 *
 * What the prompt renders, and where it comes from:
 *
 * | Value        | Source                                 | Limit                  |
 * | ------------ | -------------------------------------- | ---------------------- |
 * | file chips   | picked or pasted `File`s               | `maxFiles`, default ∞  |
 * | file name    | `File.name` in `AttachmentTitle`       | chip 14rem             |
 * | thumbnail    | an object URL of an `image/*` file     | 40px                   |
 * | text         | the textarea                           | max-h-48, then scrolls |
 * | tool labels  | `PromptInputButton` children           | none found             |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/PromptInput",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function file(name: string, type: string, size = 2048) {
  return new File([new Uint8Array(size)], name, { type });
}

/**
 * Pasted screenshots that differ only before the extension, a long
 * document, and a HEIC photo, which Chrome cannot decode: its bytes here are
 * not an image at all, so the thumbnail fails the same way.
 */
const WORST_FILES = () => [
  file(FILE_NAMES.camera, "image/heic", 4_812_000),
  file("Screenshot 2026-12-04 at 15.31.22.png", "image/png"),
  file("Screenshot 2026-12-04 at 15.31.48.png", "image/png"),
  file(FILE_NAMES.document, "application/pdf", 18_400_000),
  file("Invoice-2026-11-0042.pdf", "application/pdf"),
  file("Invoice-2026-11-0043.pdf", "application/pdf"),
];

/** 24 files, the most anyone has pasted in one go here. */
const HUGE_FILES = () =>
  manyItems(24, (index) =>
    file(`export-part-${String(index + 1).padStart(2, "0")}.csv`, "text/csv")
  );

function Prompt({ files, value }: { files: () => File[]; value?: string }) {
  return (
    <div className="p-3">
      <PromptInput defaultFiles={files()} defaultValue={value}>
        <PromptInputAttachments />
        <PromptInputTextarea placeholder="Ask anything" />
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputAttachButton />
            <PromptInputButton>
              Claude Sonnet 4.5
              <ChevronDown />
            </PromptInputButton>
            <PromptInputButton>Medium effort</PromptInputButton>
            <PromptInputButton>
              <Globe />
              Websuche
            </PromptInputButton>
            <PromptInputButton aria-label="Dictate" size="icon-sm">
              <Mic />
            </PromptInputButton>
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

/** Whether two boxes overlap by more than a pixel. */
function overlaps(a: DOMRect, b: DOMRect) {
  return (
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
  );
}

/**
 * No tool sits under Send, every chip keeps its extension and full name,
 * an image the browser cannot show falls back to its file icon, and the
 * chips never push the textarea further than a couple of rows down.
 */
async function expectReadablePrompt(root: HTMLElement) {
  await layoutSettled();
  // An undecodable image fails on its own schedule; wait for every
  // thumbnail to have settled before measuring.
  await waitFor(() =>
    expect(
      [...root.querySelectorAll("img")].filter((img) => !img.complete)
    ).toEqual([])
  );
  await layoutSettled();
  const send = root.querySelector('[data-slot="prompt-input-submit"]');
  if (!send) {
    throw new Error("no send button");
  }
  const sendBox = send.getBoundingClientRect();
  await expect(
    [...root.querySelectorAll('[data-slot="prompt-input-tools"] > *')]
      .filter((tool) => overlaps(tool.getBoundingClientRect(), sendBox))
      .map((tool) => tool.textContent || tool.getAttribute("aria-label"))
  ).toEqual([]);
  // A tool is only cut when it has a whole row to itself: Send does not
  // narrow the column the tools wrap in.
  const toolbar = root.querySelector<HTMLElement>(
    '[data-slot="prompt-input-toolbar"]'
  );
  if (toolbar) {
    const style = getComputedStyle(toolbar);
    const row =
      toolbar.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight);
    await expect(
      [
        ...root.querySelectorAll<HTMLElement>(
          '[data-slot="prompt-input-tools"] span[title]'
        ),
      ]
        .filter((label) => label.scrollWidth > label.clientWidth + 1)
        .filter(
          (label) =>
            (label.closest("button")?.getBoundingClientRect().width ?? 0) <
            row - 1
        )
        .map((label) => label.title)
    ).toEqual([]);
  }
  await expect(
    [...root.querySelectorAll<HTMLElement>('[data-slot="attachment-title"]')]
      .filter((title) => !endIsVisible(title))
      .map((title) => title.title)
  ).toEqual([]);
  await expect(
    [...root.querySelectorAll("img")]
      .filter((img) => img.naturalWidth === 0)
      .map(
        (img) =>
          img.closest('[data-slot="prompt-input-attachment"]')?.textContent
      )
  ).toEqual([]);
  const chips = root.querySelector<HTMLElement>(
    '[data-slot="prompt-input-attachments"]'
  );
  const chip = root.querySelector<HTMLElement>(
    '[data-slot="prompt-input-attachment"]'
  );
  if (chips && chip) {
    // Two rows and part of a third, then the chips scroll.
    await expect(chips.clientHeight).toBeLessThanOrEqual(
      chip.offsetHeight * 3 + 40
    );
  }
  expectReadableEllipsis(root);
  expectNoOverflow(root);
}

function render(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Prompt files={WORST_FILES} value={LONG_DESCRIPTION.split("\n\n")[0]} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Prompt
        files={() => [
          file("invoice-4821.pdf", "application/pdf", 218_000),
          file("orders.csv", "text/csv", 18_400),
        ]}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadablePrompt(worstCaseRoot(canvasElement));
  },
};

/**
 * Six files with names that differ only at the end, a HEIC photo, a pasted
 * paragraph, and a toolbar with a model picker, an effort picker and a
 * translated "Search".
 */
export const WorstCase: Story = {
  render: render("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadablePrompt(root);
    await expect(
      root.querySelectorAll('[data-slot="attachment-file-icon"]')
    ).toHaveLength(WORST_FILES().length);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: render("phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: render("phone", undefined, 2),
};

/** No files and no text: the toolbar alone. */
export const Empty: Story = {
  render: () => (
    <WorstCaseFrame>
      <Prompt files={() => []} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadablePrompt(root);
    await expect(
      root.querySelector('[data-slot="prompt-input-attachments"]')
    ).toBeNull();
  },
};

/** 24 files: the chips scroll instead of pushing the textarea away. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame>
      <Prompt files={HUGE_FILES} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadablePrompt(root);
    const chips = root.querySelector<HTMLElement>(
      '[data-slot="prompt-input-attachments"]'
    );
    await expect(chips?.scrollHeight).toBeGreaterThan(chips?.clientHeight ?? 0);
    // The cut-off row fades, so the chips read as a list that scrolls.
    if (!chips) {
      throw new Error("no chips");
    }
    await expect(
      getComputedStyle(chips).getPropertyValue("--ks-scroll-fade-end")
    ).toBe("1");
    await expect(getComputedStyle(chips).maskImage).not.toBe("none");
  },
};
