import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentRemove,
  type AttachmentState,
  AttachmentTitle,
  formatFileSize,
} from "@keystoneui/react/attachment";
import { Message, MessageContent } from "@keystoneui/react/message";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { endIsVisible, expectReadableEllipsis, isCut } from "./readable";

/**
 * Attachment under worst-case data: a file card in a message, at 320px.
 *
 * What an attachment renders, and where it comes from:
 *
 * | Value       | Source                                  | Limit                  |
 * | ----------- | --------------------------------------- | ---------------------- |
 * | file name   | `AttachmentTitle` children (File.name)  | one line               |
 * | size        | `formatFileSize(file.size)`             | one line               |
 * | error       | `AttachmentDescription` in `error` state | one line              |
 * | progress    | `AttachmentProgress value` (loaded/total) | 0 to 100             |
 * | remove name | `AttachmentRemove name`                 | accessible name only   |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One.
 */
const meta = {
  title: "Testing/Worst case/Attachment",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two photos whose names differ only at the end. */
const CAMERA_SIBLING = FILE_NAMES.camera.replace("_edited_edited", "_edited");
const ERROR_REASON = "Upload failed: file exceeds the 25 MB workspace limit";

interface CardFile {
  description?: string;
  name: string;
  progress?: number;
  size: number;
  state?: AttachmentState;
  type: string;
}

const WORST_FILES: CardFile[] = [
  { name: FILE_NAMES.document, size: 18_400_000, type: "application/pdf" },
  { name: FILE_NAMES.camera, size: 4_812_000, type: "image/heic" },
  { name: CAMERA_SIBLING, size: 4_790_000, type: "image/heic" },
  {
    name: "warehouse-export-2026-12-04T15-31-22Z.csv",
    size: 1_284_000_000_000,
    type: "text/csv",
  },
  { name: "empty.txt", size: 0, type: "text/plain" },
  {
    description: ERROR_REASON,
    name: "board-recording.mp4",
    size: 31_000_000,
    state: "error",
    type: "video/mp4",
  },
  {
    // loaded / total with total 0: what a progress handler computes before
    // the length is known.
    name: "contract-scan.pdf",
    progress: 0 / 0,
    size: 2_400_000,
    state: "uploading",
    type: "application/pdf",
  },
];

function FileCard({
  file,
  orientation,
}: {
  file: CardFile;
  orientation?: "horizontal" | "vertical";
}) {
  return (
    <Attachment
      // A cap of its own still has to give way to a narrower container.
      className={
        orientation === "vertical" ? undefined : "max-w-[min(16rem,100%)]"
      }
      orientation={orientation}
      state={file.state}
    >
      <AttachmentMedia>
        <AttachmentFileIcon file={file} />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.name}</AttachmentTitle>
        <AttachmentDescription>
          {file.description ?? formatFileSize(file.size, "en-US")}
        </AttachmentDescription>
        {file.state === "uploading" ? (
          <AttachmentProgress
            aria-label={`Uploading ${file.name}`}
            value={file.progress}
          />
        ) : null}
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentRemove name={file.name} />
      </AttachmentActions>
    </Attachment>
  );
}

function Cards({ files }: { files: CardFile[] }) {
  return (
    <div className="flex flex-col gap-3 p-3">
      {files.map((file) => (
        <FileCard file={file} key={file.name} />
      ))}
      <AttachmentGroup>
        {files.slice(0, 3).map((file) => (
          <FileCard file={file} key={file.name} orientation="vertical" />
        ))}
      </AttachmentGroup>
    </div>
  );
}

/**
 * Every cut file name keeps its extension and its full name in a title,
 * the error reason reads in full, and a progress value that is not a
 * number reads as an upload of unknown length, not a finished one.
 */
async function expectReadableAttachments(root: HTMLElement) {
  await layoutSettled();
  const titles = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="attachment-title"]'),
  ];
  await expect(
    titles
      .filter((title) => !endIsVisible(title))
      .map((title) => title.textContent)
  ).toEqual([]);
  await expect(
    [
      ...root.querySelectorAll<HTMLElement>(
        '[data-state="error"] [data-slot="attachment-description"]'
      ),
    ]
      .filter((description) => isCut(description))
      .map((description) => description.textContent)
  ).toEqual([]);
  await expect(
    [...root.querySelectorAll<HTMLElement>('[role="progressbar"]')].map((bar) =>
      bar.getAttribute("aria-valuenow")
    )
  ).not.toContain("NaN");
  expectReadableEllipsis(root);
  expectNoOverflow(root);
}

function render(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <Cards files={WORST_FILES} />
    </WorstCaseFrame>
  );
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Cards
        files={[
          { name: "invoice-4821.pdf", size: 218_000, type: "application/pdf" },
          { name: "orders.csv", size: 18_400, type: "text/csv" },
        ]}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectReadableAttachments(worstCaseRoot(canvasElement));
  },
};

/**
 * A long document name, two photos whose names differ only before the
 * extension, a 1.3 TB export, an empty file, an error with its reason and
 * an upload whose progress is NaN.
 */
/**
 * The two photos read differently on the card, not only in their titles:
 * the end of each base stays whole before the extension. At 200% text the
 * card is narrower than that end, so it is cut too; the title still holds
 * the name.
 */
async function expectSiblingsDiffer(root: HTMLElement) {
  const cards = [
    ...root.querySelectorAll<HTMLElement>('[data-slot="attachment-title"]'),
  ];
  const titles = cards.map((title) => title.getAttribute("title"));
  await expect(titles).toContain(FILE_NAMES.camera);
  await expect(titles).toContain(CAMERA_SIBLING);
  const ends = [FILE_NAMES.camera, CAMERA_SIBLING].map((name) => {
    const card = cards[titles.indexOf(name)];
    const leaves = [...card.querySelectorAll<HTMLElement>("span")].filter(
      (span) => span.children.length === 0
    );
    // [head, tail, extension]
    return leaves.at(-2) as HTMLElement;
  });
  await expect(ends.map((end) => isCut(end))).toEqual([false, false]);
  await expect(ends[0].textContent).not.toBe(ends[1].textContent);
}

async function expectWorstCase(root: HTMLElement) {
  await expectReadableAttachments(root);
  const bar = root.querySelector('[role="progressbar"]');
  await expect(bar).toHaveAttribute("data-indeterminate");
  await expect(bar).not.toHaveAttribute("aria-valuenow");
}

export const WorstCase: Story = {
  render: render("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectWorstCase(root);
    await expectSiblingsDiffer(root);
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: render("phone", "rtl"),
};

export const WorstCaseLargeText: Story = {
  render: render("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectWorstCase(worstCaseRoot(canvasElement));
  },
};

/**
 * One file with a one-letter name and a one-byte size, also in a sent
 * message: the card keeps its 10rem floor in both. (In a wrapper that
 * shrinks to fit, such as `w-fit`, the floor resolves against the wrapper
 * and the card hugs its content.)
 */
export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <Cards files={[{ name: "a", size: 1, type: "" }]} />
      <Message align="end">
        <MessageContent>
          <FileCard file={{ name: "a.txt", size: 1, type: "text/plain" }} />
        </MessageContent>
      </Message>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectReadableAttachments(root);
    await expect(
      root.querySelector('[data-slot="attachment-description"]')
    ).toHaveTextContent("1 B");
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize
    );
    await expect(
      [
        ...root.querySelectorAll<HTMLElement>(
          '[data-slot="attachment"][data-orientation="horizontal"]'
        ),
      ].map((card) => card.getBoundingClientRect().width >= 10 * rem - 0.5)
    ).toEqual([true, true]);
  },
};
