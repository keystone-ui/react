import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";

import { DeleteTicketsDialog } from "../../../docs/demos/blocks/tickets-01/delete-tickets-dialog";
import {
  SEED_TAGS,
  type Ticket,
  type TicketAssignee,
  ticketAssignees,
} from "../../../docs/demos/blocks/tickets-01/mock-tickets";
import { NewTicketModal } from "../../../docs/demos/blocks/tickets-01/new-ticket-modal";
import { TicketDetailDrawer } from "../../../docs/demos/blocks/tickets-01/ticket-detail-drawer";
import { ResultSummary } from "../../../docs/demos/blocks/tickets-01/tickets-page";
import {
  type TicketColumnId,
  TicketsTable,
  ticketColumns,
} from "../../../docs/demos/blocks/tickets-01/tickets-table";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, LABELS, NAMES, NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished, atViewport } from "./geometry";

/**
 * tickets-01 under worst-case data. The block's page takes no props (its
 * data is `mock-tickets.ts`), so these stories render the parts that do: the
 * table, the new-ticket modal, the detail drawer, the result summary and the
 * delete dialog.
 *
 * What the block renders, and where it comes from:
 *
 * | Value                | Source                         | Limit           |
 * | -------------------- | ------------------------------ | --------------- |
 * | subject              | `ticket.subject`               | none found      |
 * | assignee + initials  | `ticket.assignee.name`         | none found      |
 * | tags                 | `ticket.tags`, free entry      | none found      |
 * | status, priority, …  | enums, labels in mock-tickets  | fixed sets      |
 * | Select trigger text  | the draft's enum value         | fixed sets      |
 * | counts               | `tickets.length` and filters   | none found      |
 *
 * The worst case: a subject pasted from an email with a file name in it, an
 * assignee with a suffix, one whose name starts with an emoji, an all
 * lowercase one, a CJK one, a free-entry tag wider than the field, and a
 * queue of 1,284 tickets.
 */
const meta = {
  title: "Testing/Worst case/Blocks/Tickets01",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const LONG_SUBJECT = `Customer cannot open “${FILE_NAMES.document}” from the shared workspace after the SSO migration`;

const ASSIGNEES: TicketAssignee[] = [
  { name: NAMES.withSuffix },
  { name: NAMES.emojiFirst },
  { name: NAMES.lowercase },
  { name: NAMES.cjk },
  { name: NAMES.particles },
];

function ticket(index: number, patch: Partial<Ticket>): Ticket {
  return {
    category: "technical",
    channel: "email",
    health: "on-track",
    id: `wc-${index}`,
    priority: "medium",
    status: "open",
    subject: "Invoice PDF shows the wrong VAT number",
    ticketNumber: `#-${String(index).padStart(3, "0")}`,
    ...patch,
  };
}

const WORST_CASE_TICKETS: Ticket[] = [
  ticket(1, { assignee: ASSIGNEES[0], subject: LONG_SUBJECT }),
  ticket(2, { assignee: ASSIGNEES[1], priority: "urgent" }),
  ticket(3, { assignee: ASSIGNEES[2], health: "breached" }),
  ticket(4, { assignee: ASSIGNEES[3], status: "pending" }),
  ticket(5, { assignee: ASSIGNEES[4], priority: "todo" }),
  ticket(1000, { subject: LABELS.germanCompound }),
];

/** Every column the block shows by default. */
const ALL_COLUMNS = new Set<TicketColumnId>(ticketColumns.map((c) => c.id));

function Table({ tickets }: { tickets: Ticket[] }) {
  return (
    <TicketsTable
      assigneeOptions={ASSIGNEES}
      dragEnabled={false}
      onOpenTicket={() => undefined}
      onReorder={() => undefined}
      onSortChange={() => undefined}
      onToggleAllVisible={() => undefined}
      onToggleRow={() => undefined}
      onUpdateTicket={() => undefined}
      selectedIds={new Set()}
      sort={null}
      tickets={tickets}
      visibleColumns={ALL_COLUMNS}
    />
  );
}

/** Avatar initials in the Assignee column, in row order. */
function initialsIn(root: HTMLElement) {
  return [...root.querySelectorAll('[data-slot="avatar-fallback"]')].map(
    (el) => el.textContent
  );
}

export const TablePhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <Table tickets={WORST_CASE_TICKETS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 800, async () => {
      await layoutSettled();
      const root = worstCaseRoot(canvasElement);
      expectNoOverflow(root);
      // First and last word, suffix skipped, one grapheme each, upper case.
      await expect(initialsIn(root)).toEqual(["CM", "🦊", "D", "王", "MF"]);
    });
  },
};

/**
 * From `md` up nothing is pinned and every column shows, so a pasted subject
 * must stop at its cap and ellipsize instead of widening its column until the
 * status, assignee and row actions scroll out of view. (With every column on,
 * the table is wider than 1280px and scrolls in its own container even with
 * the demo data; the cap keeps a subject from adding to that.)
 */
export const TableDesktop: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <Table tickets={WORST_CASE_TICKETS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1440, 900, async () => {
      await layoutSettled();
      const root = worstCaseRoot(canvasElement);
      expectNoOverflow(root);
      const subject = [...root.querySelectorAll("button")].find(
        (button) => button.textContent === LONG_SUBJECT
      ) as HTMLButtonElement;
      // 28rem plus the cell's own padding, at most.
      await expect(subject.getBoundingClientRect().width).toBeLessThanOrEqual(
        28 * 16
      );
      await expect(subject.scrollWidth).toBeGreaterThan(subject.clientWidth);
      await expect(subject.title).toBe(LONG_SUBJECT);
    });
  },
};

/** The value text each closed Select trigger shows. */
function triggerTexts(container: ParentNode) {
  return [...container.querySelectorAll('[data-slot="select-value"]')].map(
    (el) => el.textContent?.trim()
  );
}

async function openPopup(slot: string) {
  const popup = await waitFor(() => {
    const el = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
    expect(el).not.toBeNull();
    return el as HTMLElement;
  });
  await animationsFinished(popup);
  await layoutSettled();
  return popup;
}

/** The modal opens on a draft of enum values; each trigger shows its label. */
export const NewTicketTriggers: Story = {
  render: () => (
    <NewTicketModal
      assigneeOptions={ticketAssignees}
      onOpenChange={() => undefined}
      onSubmit={() => undefined}
      open
    />
  ),
  play: async () => {
    await atViewport(320, 800, async () => {
      const popup = await openPopup("modal-content");
      await expect(triggerTexts(popup)).toEqual([
        "Open",
        "Medium",
        "Other",
        "Email",
        "Unassigned",
      ]);
      expectNoOverflow(popup);
    });
  },
};

function Drawer({ initial }: { initial: Ticket }) {
  const [shown, setShown] = useState<Ticket | null>(initial);
  return (
    <TicketDetailDrawer
      assigneeOptions={ASSIGNEES}
      availableTags={[...SEED_TAGS, LABELS.longTag]}
      onClose={() => setShown(null)}
      onSave={() => undefined}
      ticket={shown}
    />
  );
}

/** An unassigned, urgent ticket with a free-entry tag wider than the field. */
export const DetailDrawer: Story = {
  render: () => (
    <Drawer
      initial={ticket(5, {
        health: "warning",
        priority: "urgent",
        subject: LONG_SUBJECT,
        tags: [LABELS.longTag, "p0"],
      })}
    />
  ),
  play: async () => {
    await atViewport(320, 800, async () => {
      const popup = await openPopup("drawer-content");
      await expect(triggerTexts(popup)).toEqual([
        "Urgent",
        "Open",
        "Warning",
        "Technical",
        "Email",
        "Unassigned",
      ]);
      expectNoOverflow(popup);
      // The long tag ellipsizes inside its chip and can be read in full.
      const chip = [
        ...popup.querySelectorAll('[data-slot="combobox-chip"]'),
      ].find((el) => el.textContent?.includes(LABELS.longTag)) as HTMLElement;
      const text = chip.querySelector("[title]") as HTMLElement;
      await expect(text.title).toBe(LABELS.longTag);
    });
  },
};

/** A queue of 1,284: counts carry separators, and one is singular. */
export const Counts: Story = {
  render: () => (
    <WorstCaseFrame>
      <p data-testid="huge">
        <ResultSummary
          pageIndex={0}
          pageSize={10}
          rowCount={10}
          totalCount={NUMBERS.thousands}
        />
      </p>
      <p data-testid="one">
        <ResultSummary
          pageIndex={0}
          pageSize={10}
          rowCount={1}
          totalCount={NUMBERS.one}
        />
      </p>
      <DeleteTicketsDialog
        count={NUMBERS.thousands}
        onConfirm={() => undefined}
        onOpenChange={() => undefined}
        open
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    const text = (id: string) =>
      root.querySelector(`[data-testid="${id}"]`)?.textContent;
    await expect(text("huge")).toBe("Showing 1–10 of 1,284 tickets");
    await expect(text("one")).toBe("Showing 1–1 of 1 ticket");
    const dialog = await openPopup("alert-dialog-content");
    await expect(
      dialog.querySelector('[data-slot="alert-dialog-title"]')?.textContent
    ).toBe("Delete 1,284 tickets?");
  },
};
