import { Button } from "@keystoneui/react/button";
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemError,
  FileUploadItemName,
  FileUploadItemProgress,
  FileUploadItemRemove,
  FileUploadItemSize,
  FileUploadList,
  type FileUploadStatus,
  FileUploadTrigger,
} from "@keystoneui/react/file-upload";
import { ItemActions, ItemContent, ItemMedia } from "@keystoneui/react/item";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileText, Upload } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, IDS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import {
  endIsVisible,
  expectNotClipped,
  expectReadableEllipsis,
  isCut,
} from "./readable";

/**
 * FileUpload under worst-case data, at 320px: the rows a person's own files
 * produce, with the statuses an upload goes through.
 *
 * | Value     | Source                          | Limit                                  |
 * | --------- | ------------------------------- | -------------------------------------- |
 * | file name | `File.name`                     | one line, cut before the extension, full name as title |
 * | size      | `formatBytes(File.size)`        | one line                               |
 * | progress  | `progress` (non-finite = indeterminate) | 0 to 100                       |
 * | error     | `error` (often names the file)  | wraps, breaking a long token anywhere  |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/FileUpload",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A file of `size` bytes without allocating them. */
function makeFile(name: string, size = 2048) {
  const file = new File(["x"], name, { lastModified: 1, type: "text/plain" });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

interface Row {
  error?: string;
  file: File;
  progress?: number;
  status?: FileUploadStatus;
}

const CAMERA_SIBLING = FILE_NAMES.camera.replace("_edited_edited", "_edited");

/** What a server sends back: the file name and a request id, no spaces to break at. */
const SERVER_ERROR = `${FILE_NAMES.camera} could not be processed (request ${IDS.uuid})`;

function Uploader({ rows }: { rows: readonly Row[] }) {
  return (
    <FileUpload
      aria-label="Attachments"
      multiple
      value={rows.map((row) => row.file)}
    >
      <FileUploadDropzone>
        <Upload aria-hidden className="size-5" />
        <p>Drag files here, or</p>
        <FileUploadTrigger render={<Button size="sm" variant="outline" />}>
          Choose files
        </FileUploadTrigger>
      </FileUploadDropzone>
      <FileUploadList>
        {rows.map((row) => (
          <FileUploadItem
            error={row.error}
            file={row.file}
            key={row.file.name}
            progress={row.progress}
            status={row.status}
          >
            <ItemMedia variant="icon">
              <FileText aria-hidden />
            </ItemMedia>
            <ItemContent>
              <FileUploadItemName />
              <FileUploadItemSize />
            </ItemContent>
            <ItemActions>
              <FileUploadItemRemove />
            </ItemActions>
            <FileUploadItemProgress />
            <FileUploadItemError />
          </FileUploadItem>
        ))}
      </FileUploadList>
    </FileUpload>
  );
}

function frame(rows: readonly Row[], dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width="phone">
      <Uploader rows={rows} />
    </WorstCaseFrame>
  );
}

const names = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>('[data-slot="file-upload-item-name"]'),
];

/**
 * Nothing spills or is clipped, a cut name has its full text as a title,
 * and every name keeps its extension in view.
 */
async function expectRows(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  // An indeterminate bar slides its indicator through the track, which
  // clips it on purpose.
  expectNotClipped(root, ':not([data-slot="progress-indicator"])');
  expectReadableEllipsis(root);
  const hidden = names(root)
    .filter((name) => !endIsVisible(name))
    .map((name) => name.title);
  await expect(hidden).toEqual([]);
}

export const Demo: Story = {
  render: frame([
    { file: makeFile("invoice-4821.pdf", 184_000) },
    { file: makeFile("logo.png", 12_400), progress: 40, status: "uploading" },
  ]),
  play: async ({ canvasElement }) => {
    await expectRows(worstCaseRoot(canvasElement));
  },
};

const WORST: Row[] = [
  { file: makeFile(FILE_NAMES.document, 18_400_000) },
  { file: makeFile(FILE_NAMES.camera, 4_812_000) },
  { file: makeFile(CAMERA_SIBLING, 4_790_000) },
  {
    file: makeFile("warehouse-export-2026-12-04T15-31-22Z.csv", 1.284e12),
    progress: Number.NaN,
    status: "uploading",
  },
  { file: makeFile("empty.txt", 0) },
  {
    error: SERVER_ERROR,
    file: makeFile("board-recording.mp4", 31_000_000),
    progress: 60,
    status: "error",
  },
  // No `error`: the row falls back to the default message, which names the file.
  { file: makeFile(`${"a".repeat(80)}.zip`, 5000), status: "error" },
];

export const WorstCase: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectRows(root);
    // Each name is its title, so a cut name can be read in full.
    await expect(names(root).map((name) => name.title)).toEqual(
      WORST.map((row) => row.file.name)
    );
    // The server's error is shown in full, wrapped, not cut.
    const errors = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-slot="file-upload-item-error"]'
      ),
    ];
    await expect(errors[0]?.textContent).toBe(SERVER_ERROR);
  },
};

/** The innermost spans of a name, in order: [head, tail, extension]. */
const leaves = (name: HTMLElement) =>
  [...name.querySelectorAll<HTMLElement>("span")].filter(
    (span) => span.children.length === 0
  );

/**
 * Two photos whose names differ only near the end still read as two files:
 * the part before the extension that stays in view is whole and differs.
 */
async function expectSiblingsDiffer(root: HTMLElement) {
  const [camera, sibling] = names(root).slice(1, 3);
  const [cameraEnd, siblingEnd] = [camera, sibling].map(
    (name) => leaves(name).at(-2) as HTMLElement
  );
  await expect([isCut(cameraEnd), isCut(siblingEnd)]).toEqual([false, false]);
  await expect(cameraEnd.textContent).not.toBe(siblingEnd.textContent);
  // The start is what gives way.
  await expect(isCut(leaves(camera)[0])).toBe(true);
}

export const Siblings: Story = {
  render: frame(WORST),
  play: async ({ canvasElement }) => {
    await expectSiblingsDiffer(worstCaseRoot(canvasElement));
  },
};

export const SiblingsRtl: Story = {
  render: frame(WORST, "rtl"),
  play: Siblings.play,
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: frame(WORST, "rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: frame(WORST, undefined, 2),
};

export const One: Story = {
  render: frame([{ file: makeFile("a", 1) }]),
  play: async ({ canvasElement }) => {
    await expectRows(worstCaseRoot(canvasElement));
  },
};

export const Empty: Story = {
  render: frame([]),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectRows(root);
    await expect(names(root)).toHaveLength(0);
  },
};

export const Huge: Story = {
  render: frame(
    Array.from({ length: 120 }, (_, index) => ({
      file: makeFile(
        `IMG_20250914_${String(183_000 + index).padStart(6, "0")}_HDR.HEIC`,
        4_000_000 + index
      ),
    }))
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectRows(root);
    await expect(names(root)).toHaveLength(120);
  },
};
