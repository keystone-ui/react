import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, LABELS, manyItems, NUMBERS, URLS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { expectReadableEllipsis } from "./readable";

/**
 * Table under worst-case data, at 320px.
 *
 * What a row renders, and where it comes from:
 *
 * | Value  | Source               | Limit                                   |
 * | ------ | -------------------- | --------------------------------------- |
 * | owner  | a name or an email   | `truncate` cuts it, the row passes title |
 * | note   | free text, often URL | `wrap` wraps it                         |
 * | amount | a number, formatted  | `numeric` aligns it                     |
 * | head   | a column label       | one line                                |
 *
 * Stories: Demo, WorstCase (320px, RTL, 200% text), FixedHeads (a label
 * longer than its column under `layout="fixed"`), One, Empty, Huge.
 */
const meta = {
  title: "Testing/Worst case/Table",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Note {
  amount: number;
  date: string;
  id: string;
  note: string;
  owner: string;
}

/** The wrap demo's rows (demos/table/wrap.tsx). */
const DEMO_NOTES: Note[] = [
  {
    amount: 1250,
    date: "Nov 28",
    id: "n1",
    note: "Renewal call booked for next week.",
    owner: "Ada Okonkwo",
  },
  {
    amount: 18_400,
    date: "Nov 26",
    id: "n2",
    note: "Asked for a revised quote with annual billing and a separate seat count for the contractors who join in the spring.",
    owner: "Chen Wei",
  },
  {
    amount: 960,
    date: "Nov 21",
    id: "n3",
    note: "Security review passed. Legal is checking the data processing terms before signature.",
    owner: "Dana Fischer",
  },
];

/** A pasted link as the note, an email as the owner, eight figures. */
const WORST_NOTE: Note = {
  amount: NUMBERS.currency,
  date: "Nov 19",
  id: "n4",
  note: `Shared the thread: ${URLS.long}`,
  owner: EMAILS.long,
};

const MONEY = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

function NotesTable({ notes, testId }: { notes: Note[]; testId: string }) {
  return (
    <Table data-testid={testId}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-20">Date</TableHead>
          <TableHead className="w-28">Owner</TableHead>
          <TableHead>Note</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {notes.map((row) => (
          <TableRow key={row.id}>
            <TableCell>{row.date}</TableCell>
            <TableCell title={row.owner} truncate>
              {row.owner}
            </TableCell>
            <TableCell wrap>{row.note}</TableCell>
            <TableCell numeric>{MONEY.format(row.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const WORD_RE = /\S+/g;
const LINK_RE = /:\/\//;

/**
 * Words in the wrap cells that break across two lines. Links are left out:
 * a link longer than its column has to break somewhere.
 */
function splitWords(root: HTMLElement): string[] {
  const split: string[] = [];
  for (const cell of root.querySelectorAll("td[data-wrap]")) {
    const text = cell.firstChild;
    if (!(text instanceof Text)) {
      continue;
    }
    for (const match of (text.textContent ?? "").matchAll(WORD_RE)) {
      if (LINK_RE.test(match[0])) {
        continue;
      }
      const range = document.createRange();
      range.setStart(text, match.index);
      range.setEnd(text, match.index + match[0].length);
      const lines = new Set(
        [...range.getClientRects()].map((rect) => Math.round(rect.top))
      );
      if (lines.size > 1) {
        split.push(match[0]);
      }
    }
  }
  return split;
}

const tableWidth = (root: HTMLElement, testId: string) =>
  Math.round(
    root.querySelector(`[data-testid=${testId}]`)?.getBoundingClientRect()
      .width ?? Number.NaN
  );

/**
 * Nothing spills out of a cell, every cut owner has a title, no word in a
 * note breaks in two, and a link in a note wraps instead of widening the
 * table: the table with the link row is no wider than the one without.
 */
async function expectNotes(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  expectReadableEllipsis(root);
  await expect(splitWords(root)).toEqual([]);
  await expect(tableWidth(root, "with-link")).toBeLessThanOrEqual(
    tableWidth(root, "without-link") + 1
  );
}

function notesFrame(dir?: "rtl", textScale?: 1 | 2, width?: FrameWidth) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <div className="flex flex-col gap-8">
        {/* The same rows but for the link, so only the note can differ. */}
        <NotesTable
          notes={[...DEMO_NOTES, { ...WORST_NOTE, note: "Shared the thread." }]}
          testId="without-link"
        />
        <NotesTable notes={[...DEMO_NOTES, WORST_NOTE]} testId="with-link" />
      </div>
    </WorstCaseFrame>
  );
}

/** The demo's rows: nothing spills and no word in a note breaks in two. */
export const Demo: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <NotesTable notes={DEMO_NOTES} testId="demo" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    await expect(splitWords(root)).toEqual([]);
  },
};

export const WorstCase: Story = {
  render: notesFrame(),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectNotes(root);
    const amounts = [
      ...root.querySelectorAll("[data-testid=with-link] td[data-numeric]"),
    ].map((cell) => cell.textContent);
    await expect(amounts.at(-1)).toBe("$12,345,678.90");
  },
};

export const WorstCaseRtl: Story = {
  ...WorstCase,
  render: notesFrame("rtl"),
};

export const WorstCaseLargeText: Story = {
  ...WorstCase,
  render: notesFrame(undefined, 2),
};

const LEADS = [
  {
    company: "Halcyon Research Partners International",
    owner: "Bartholomew Fitzgerald-Wiśniewska",
    stage: LABELS.germanCompound,
  },
  { company: "Acme", owner: "Ada Okonkwo", stage: "Qualified" },
];

/**
 * Under `layout="fixed"` the columns keep their widths, so a head label
 * longer than its column (a resized column, a translated label) is cut with
 * an ellipsis, and the head passes its label as `title`, as the docs say.
 */
export const FixedHeads: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <Table layout="fixed" style={{ width: 400 }}>
        <TableHeader>
          <TableRow>
            <TableHead style={{ width: 96 }} title="Revenue operations owner">
              Revenue operations owner
            </TableHead>
            <TableHead style={{ width: 160 }} title={LABELS.frenchExpansion}>
              {LABELS.frenchExpansion}
            </TableHead>
            <TableHead style={{ width: 144 }} title="Stage">
              Stage
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {LEADS.map((lead) => (
            <TableRow key={lead.company}>
              <TableCell title={lead.owner} truncate>
                {lead.owner}
              </TableCell>
              <TableCell title={lead.company} truncate>
                {lead.company}
              </TableCell>
              <TableCell title={lead.stage} truncate>
                {lead.stage}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectReadableEllipsis(root);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <NotesTable notes={[WORST_NOTE]} testId="one" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectReadableEllipsis(root);
  },
};

export const Empty: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <NotesTable notes={[]} testId="empty" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    await expect(root.querySelectorAll("tbody tr")).toHaveLength(0);
  },
};

/** A page and one more of the worst row. */
export const Huge: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <NotesTable
        notes={manyItems(41, (index) => ({
          ...WORST_NOTE,
          id: `n${index}`,
        }))}
        testId="huge"
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectReadableEllipsis(root);
  },
};
