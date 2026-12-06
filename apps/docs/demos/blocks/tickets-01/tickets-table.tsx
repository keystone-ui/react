"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Avatar, AvatarFallback, AvatarImage } from "@keystoneui/react/avatar";
import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Input } from "@keystoneui/react/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
} from "@keystoneui/react/table";
import { cn } from "@keystoneui/react/utils";
import {
  ChevronsUpDown as ChevronsUpDownIcon,
  Copy as CopyIcon,
  Eye as EyeIcon,
  GripVertical as GripVerticalIcon,
  Hash as HashIcon,
  Mail as MailIcon,
  MessageSquare as MessageSquareIcon,
  Minus as MinusIcon,
  Ellipsis as MoreHorizontalIcon,
  Tag as TagIcon,
  TriangleAlert as TriangleAlertIcon,
} from "lucide-react";
import { useId, useMemo } from "react";

import {
  categoryLabels,
  channelLabels,
  healthLabels,
  priorityLabels,
  statusLabels,
  type Ticket,
  type TicketAssignee,
  type TicketCategory,
  type TicketChannel,
  type TicketHealth,
  type TicketPriority,
  type TicketStatus,
} from "./mock-tickets";
import { TicketChannelCell } from "./ticket-channel-cell";
import { TicketHealthBadge } from "./ticket-health-badge";
import { TicketPriorityCell } from "./ticket-priority-cell";
import { TicketStatusBadge } from "./ticket-status-badge";
import { useCellEditing } from "./use-cell-editing";

export type TicketColumnId =
  | "ticketNumber"
  | "subject"
  | "status"
  | "priority"
  | "assignee"
  | "category"
  | "channel"
  | "health";

interface ColumnDef {
  icon: React.ComponentType<{ className?: string }>;
  id: TicketColumnId;
  label: string;
  /** Whether this column is hidden on small screens. */
  responsive?: boolean;
  /**
   * Classes for the column's cells: its width. Every column but the subject
   * declares one, as both `w-*` and `min-w-*` (a table wider than its card
   * shrinks a column to its content without the minimum), wide enough for
   * its header with a sort arrow and the widest value in the data. So the
   * columns stay put across a page, a sort or an edit, and the subject takes
   * the rest.
   */
  width?: string;
}

/**
 * On a phone the row keeps its subject in view: the drag handle, checkbox
 * and subject are pinned below `md`, the subject stops at 40% of the screen,
 * and the ID gives up its room. Wider screens show every column, so nothing
 * pins there. Each offset is the width of the pinned columns before it as
 * the grid draws them, a 1px divider included: the handle column is 37px
 * (its 28px button and padding), the checkbox column 41px.
 */
const PINNED_BELOW_MD = "md:static";
const PHONE_COLUMN: Partial<Record<TicketColumnId, string>> = {
  subject: `${PINNED_BELOW_MD} max-md:[--ks-pin-offset:78px]`,
  ticketNumber: "max-md:hidden",
};
const AFTER_HANDLE = `${PINNED_BELOW_MD} max-md:[--ks-pin-offset:37px]`;

export const ticketColumns: ColumnDef[] = [
  {
    id: "ticketNumber",
    label: "ID",
    icon: HashIcon,
    width: "w-[88px] min-w-[88px]",
  },
  // Never narrower than 14rem from md up, however many columns are shown.
  { id: "subject", label: "Subject", icon: TagIcon, width: "md:min-w-56" },
  {
    id: "status",
    label: "Status",
    icon: ChevronsUpDownIcon,
    width: "w-28 min-w-28",
  },
  {
    id: "priority",
    label: "Priority",
    icon: TriangleAlertIcon,
    width: "w-30 min-w-30",
  },
  { id: "assignee", label: "Assignee", icon: UserDot, width: "w-36 min-w-36" },
  {
    id: "category",
    label: "Category",
    icon: TagIcon,
    width: "w-32 min-w-32",
    responsive: true,
  },
  {
    id: "channel",
    label: "Channel",
    icon: MailIcon,
    width: "w-32 min-w-32",
    responsive: true,
  },
  {
    id: "health",
    label: "Health",
    icon: TimerIcon,
    width: "w-28 min-w-28",
    responsive: true,
  },
];

const count = new Intl.NumberFormat("en-US");

const NAME_SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);
const WHITESPACE = /\s+/;
const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("en", { granularity: "grapheme" })
    : null;

/** The first user-perceived character: a whole emoji, never half of one. */
function firstGrapheme(word: string): string {
  if (graphemes) {
    for (const { segment } of graphemes.segment(word)) {
      return segment;
    }
  }
  return Array.from(word)[0] ?? "";
}

/**
 * Avatar initials: the first and last word, skipping a suffix, so
 * "Christopher Alexander Montgomery III" is "CM". A script without capitals
 * (CJK, Arabic) or an emoji takes one character, as people write them.
 */
function nameInitials(name: string): string {
  const words = name
    .trim()
    .split(WHITESPACE)
    .filter((word) => !NAME_SUFFIXES.has(word.toLowerCase().replace(".", "")));
  const first = firstGrapheme(words[0] ?? "");
  if (first.toUpperCase() === first.toLowerCase() || words.length < 2) {
    return first.toUpperCase();
  }
  return `${first}${firstGrapheme(words.at(-1) ?? "")}`.toUpperCase();
}

function UserDot({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <title>Assignee</title>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function TimerIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <title>Health</title>
      <circle cx="12" cy="13" r="7" />
      <path d="M12 9v4l2 2" />
    </svg>
  );
}

export type SortDirection = "asc" | "desc" | null;
export interface SortState {
  columnId: TicketColumnId;
  direction: SortDirection;
}

function nextSortDirection(current: SortDirection): SortDirection {
  if (current === null) {
    return "asc";
  }
  if (current === "asc") {
    return "desc";
  }
  return null;
}

const STATUS_OPTIONS: TicketStatus[] = [
  "open",
  "pending",
  "resolved",
  "closed",
];
const PRIORITY_OPTIONS: TicketPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
  "todo",
];
const CATEGORY_OPTIONS: TicketCategory[] = [
  "billing",
  "technical",
  "access",
  "subscription",
  "other",
];
const CHANNEL_OPTIONS: TicketChannel[] = ["email", "chat", "slack"];
const HEALTH_OPTIONS: TicketHealth[] = ["on-track", "warning", "breached"];

interface TicketsTableProps {
  assigneeOptions: TicketAssignee[];
  /** When false, drag handles render dimmed and listeners are not attached. */
  dragEnabled: boolean;
  onOpenTicket: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  onSortChange: (next: SortState | null) => void;
  onToggleAllVisible: (checked: boolean) => void;
  onToggleRow: (id: string, checked: boolean) => void;
  onUpdateTicket: (id: string, patch: Partial<Ticket>) => void;
  selectedIds: Set<string>;
  sort: SortState | null;
  tickets: Ticket[];
  visibleColumns: Set<TicketColumnId>;
}

export function TicketsTable({
  tickets,
  assigneeOptions,
  dragEnabled,
  onOpenTicket,
  onReorder,
  selectedIds,
  onToggleRow,
  onToggleAllVisible,
  visibleColumns,
  sort,
  onSortChange,
  onUpdateTicket,
}: TicketsTableProps) {
  const editing = useCellEditing();
  const visibleColumnDefs = ticketColumns.filter((col) =>
    visibleColumns.has(col.id)
  );

  const sortableId = useId();
  // A few pixels of travel before a row lifts, as Keystone's SortableList
  // does, so a press or a tap on the grip stays a press. The pointer sensor
  // follows the first finger only.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {})
  );
  const ticketIds = useMemo(() => tickets.map((t) => t.id), [tickets]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (active && over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  const visibleCount = tickets.length;
  const selectedVisibleCount = tickets.filter((t) =>
    selectedIds.has(t.id)
  ).length;
  const allVisibleSelected =
    visibleCount > 0 && selectedVisibleCount === visibleCount;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  const summary = {
    openCount: tickets.filter((t) => t.status === "open").length,
    urgentCount: tickets.filter((t) => t.priority === "urgent").length,
    unassignedCount: tickets.filter((t) => !t.assignee).length,
    breachedCount: tickets.filter((t) => t.health === "breached").length,
  };

  const handleSubjectCommit = (rowId: string) => {
    const value = editing.draftValue.trim();
    if (value.length > 0) {
      onUpdateTicket(rowId, { subject: value });
    }
    editing.cancel();
  };

  const handleSortClick = (columnId: TicketColumnId) => {
    if (sort?.columnId !== columnId) {
      onSortChange({ columnId, direction: "asc" });
      return;
    }
    const next = nextSortDirection(sort.direction);
    onSortChange(next === null ? null : { columnId, direction: next });
  };

  const renderRowCells = (ticket: Ticket) => (
    <>
      <TableCell className={AFTER_HANDLE} pinned>
        <Checkbox
          aria-label={`Select ticket ${ticket.ticketNumber}`}
          checked={selectedIds.has(ticket.id)}
          onCheckedChange={(c) => onToggleRow(ticket.id, Boolean(c))}
        />
      </TableCell>
      {visibleColumnDefs.map((column) => (
        <TableCell
          className={cn(
            column.width,
            column.responsive && "hidden lg:table-cell",
            PHONE_COLUMN[column.id]
          )}
          key={column.id}
          pinned={column.id === "subject"}
        >
          {renderCell({
            ticket,
            columnId: column.id,
            assigneeOptions,
            editing,
            onCommitSubject: () => handleSubjectCommit(ticket.id),
            onUpdateTicket,
          })}
        </TableCell>
      ))}
      <TableCell>
        <TicketRowActions
          onOpen={() => onOpenTicket(ticket.id)}
          ticketNumber={ticket.ticketNumber}
        />
      </TableCell>
    </>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <DndContext
        collisionDetection={closestCenter}
        id={sortableId}
        modifiers={[restrictToVerticalAxis]}
        onDragEnd={handleDragEnd}
        sensors={sensors}
      >
        <Table dividers="grid" hoverable>
          <TableHeader>
            <TableRow>
              <TableHead
                aria-hidden="true"
                className={`w-8 ${PINNED_BELOW_MD}`}
                pinned
              />
              <TableHead className={`w-10 ${AFTER_HANDLE}`} pinned>
                <SelectAllCheckbox
                  checked={allVisibleSelected}
                  indeterminate={someVisibleSelected}
                  onChange={(checked) => onToggleAllVisible(checked)}
                />
              </TableHead>
              {visibleColumnDefs.map((column) => (
                <TableHead
                  className={cn(
                    column.width,
                    column.responsive && "hidden lg:table-cell",
                    PHONE_COLUMN[column.id]
                  )}
                  key={column.id}
                  pinned={column.id === "subject"}
                  sortDirection={directionFor(column.id, sort)}
                >
                  <SortableHeader
                    column={column}
                    onClick={() => handleSortClick(column.id)}
                    sort={sort}
                  />
                </TableHead>
              ))}
              {/* No visible label: the column is one icon wide, and "Actions"
                  above it would size the column from the header rather than
                  from the control. */}
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {tickets.length === 0 ? (
              <TableRow>
                <TableCell
                  className="h-32 text-center text-muted-foreground"
                  colSpan={visibleColumnDefs.length + 3}
                >
                  No tickets match your filters.
                </TableCell>
              </TableRow>
            ) : (
              <SortableContext
                items={ticketIds}
                strategy={verticalListSortingStrategy}
              >
                {tickets.map((ticket) => (
                  <DraggableRow
                    dragEnabled={dragEnabled}
                    isSelected={selectedIds.has(ticket.id)}
                    key={ticket.id}
                    ticket={ticket}
                  >
                    {renderRowCells(ticket)}
                  </DraggableRow>
                ))}
              </SortableContext>
            )}
          </TableBody>

          <TableFooter>
            <TableRow>
              <TableCell
                aria-hidden="true"
                className={PINNED_BELOW_MD}
                pinned
              />
              <TableCell className={AFTER_HANDLE} pinned />
              {visibleColumnDefs.map((column) => (
                <TableCell
                  className={cn(
                    "font-normal text-muted-foreground",
                    column.responsive && "hidden lg:table-cell",
                    PHONE_COLUMN[column.id]
                  )}
                  key={column.id}
                  pinned={column.id === "subject"}
                >
                  {renderSummary(column.id, tickets.length, summary)}
                </TableCell>
              ))}
              {/* Empty, but present: a summary row one cell short of the
                  header pulls every column after it out of alignment. */}
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </DndContext>
    </div>
  );
}

function DragHandle({ id, disabled }: { id: string; disabled: boolean }) {
  const { attributes, listeners } = useSortable({ id });
  const handleAttrs = disabled ? {} : { ...attributes, ...listeners };

  return (
    <button
      aria-label={
        disabled ? "Switch to Manual sort to reorder" : "Drag to reorder"
      }
      className={cn(
        "inline-flex size-7 cursor-grab select-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 active:cursor-grabbing active:bg-muted/60",
        // A finger on the grip drags the row instead of scrolling the page.
        disabled
          ? "cursor-not-allowed touch-manipulation opacity-40 hover:bg-transparent"
          : "touch-none"
      )}
      disabled={disabled}
      type="button"
      {...handleAttrs}
    >
      <GripVerticalIcon className="size-3.5" />
    </button>
  );
}

function DraggableRow({
  ticket,
  isSelected,
  dragEnabled,
  children,
}: {
  ticket: Ticket;
  isSelected: boolean;
  dragEnabled: boolean;
  children: React.ReactNode;
}) {
  // The rows make way on the motion tokens rather than on dnd-kit's inline
  // 200ms ease: an inline transition is out of reach of the tokens and of
  // the reduced-motion rule that zeroes them. Only while a row is being
  // dragged, though: on the drop the rows move to their new places in the
  // list and lose their offsets in the same frame, so they are already where
  // they look. A transition there would slide each one back from a row away.
  const { setNodeRef, transform, isDragging, isSorting } = useSortable({
    id: ticket.id,
    transition: null,
  });

  return (
    <TableRow
      className="group/row relative z-0 not-data-sorting:transition-none transition-transform duration-(--duration-base) ease-(--ease-ks-out) data-[dragging=true]:z-10 data-[dragging=true]:opacity-80 data-[dragging=true]:transition-none"
      data-dragging={isDragging || undefined}
      data-sorting={isSorting || undefined}
      data-state={isSelected ? "selected" : undefined}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform) }}
    >
      <TableCell className={`px-1 ${PINNED_BELOW_MD}`} pinned>
        <DragHandle disabled={!dragEnabled} id={ticket.id} />
      </TableCell>
      {children}
    </TableRow>
  );
}

/** The active sort direction of one column: null when it is sortable but not
 * the sorted column. Feeds both `TableHead sortDirection` (aria-sort) and the
 * `TableSortButton` arrow, so the two can't disagree. */
function directionFor(
  columnId: TicketColumnId,
  sort: SortState | null
): "asc" | "desc" | null {
  return sort?.columnId === columnId ? sort.direction : null;
}

/** The header control: the column's icon and label, then the sort arrow,
 * which stays visible at 40% when inactive so touch users can see it too. */
function SortableHeader({
  column,
  sort,
  onClick,
}: {
  column: ColumnDef;
  sort: SortState | null;
  onClick: () => void;
}) {
  const Icon = column.icon;
  return (
    <TableSortButton
      className="gap-2"
      direction={directionFor(column.id, sort)}
      onClick={onClick}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {column.label}
    </TableSortButton>
  );
}

function renderCell({
  ticket,
  columnId,
  assigneeOptions,
  editing,
  onCommitSubject,
  onUpdateTicket,
}: {
  ticket: Ticket;
  columnId: TicketColumnId;
  assigneeOptions: TicketAssignee[];
  editing: ReturnType<typeof useCellEditing>;
  onCommitSubject: () => void;
  onUpdateTicket: (id: string, patch: Partial<Ticket>) => void;
}) {
  switch (columnId) {
    case "ticketNumber":
      return (
        <span className="font-mono text-muted-foreground text-xs">
          {ticket.ticketNumber}
        </span>
      );

    case "subject": {
      const isEditing = editing.isEditing(ticket.id, "subject");
      if (isEditing) {
        return (
          <Input
            autoFocus
            onBlur={onCommitSubject}
            onChange={(event) => editing.setDraftValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onCommitSubject();
              } else if (event.key === "Escape") {
                event.preventDefault();
                editing.cancel();
              }
            }}
            size="sm"
            value={editing.draftValue}
          />
        );
      }
      // A subject never sizes its column: from md up it fills whatever the
      // other columns leave (`w-0 min-w-full`), so a long one cannot widen
      // the table until the row's actions scroll out of view, and a page of
      // short ones cannot shift every column after it. Below md, where the
      // subject is pinned, it stops at 40% of the screen. The full text is in
      // the title, the inline editor and the drawer.
      return (
        <div className="flex items-center justify-between gap-2 max-md:max-w-[40vw] md:w-0 md:min-w-full">
          <button
            className="min-w-0 flex-1 cursor-text truncate rounded-md py-1 text-left text-sm hover:bg-muted/60 active:bg-muted/60"
            onClick={() =>
              editing.startEdit(
                { rowId: ticket.id, columnId: "subject" },
                ticket.subject
              )
            }
            title={ticket.subject}
            type="button"
          >
            {ticket.subject}
          </button>
        </div>
      );
    }

    case "status":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="cursor-pointer rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            data-slot="dropdown-menu-trigger"
          >
            <TicketStatusBadge status={ticket.status} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-40">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  onUpdateTicket(ticket.id, {
                    status: value as TicketStatus,
                  })
                }
                value={ticket.status}
              >
                {STATUS_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {statusLabels[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    case "priority":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) cursor-pointer items-center rounded-md px-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted/60"
            data-slot="dropdown-menu-trigger"
          >
            <TicketPriorityCell priority={ticket.priority} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  onUpdateTicket(ticket.id, {
                    priority: value as TicketPriority,
                  })
                }
                value={ticket.priority}
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {priorityLabels[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    case "assignee":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) cursor-pointer items-center rounded-md px-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted/60"
            data-slot="dropdown-menu-trigger"
          >
            <AssigneeDisplay assignee={ticket.assignee} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) => {
                  if (value === "__unassigned") {
                    onUpdateTicket(ticket.id, { assignee: undefined });
                    return;
                  }
                  const matched = assigneeOptions.find((a) => a.name === value);
                  if (matched) {
                    onUpdateTicket(ticket.id, { assignee: matched });
                  }
                }}
                value={ticket.assignee?.name ?? "__unassigned"}
              >
                <DropdownMenuRadioItem value="__unassigned">
                  Unassigned
                </DropdownMenuRadioItem>
                {assigneeOptions.map((assignee) => (
                  <DropdownMenuRadioItem
                    key={assignee.name}
                    value={assignee.name}
                  >
                    {assignee.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    case "category":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) cursor-pointer items-center rounded-md px-1.5 text-sm outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted/60"
            data-slot="dropdown-menu-trigger"
          >
            {categoryLabels[ticket.category]}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-44">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  onUpdateTicket(ticket.id, {
                    category: value as TicketCategory,
                  })
                }
                value={ticket.category}
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {categoryLabels[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    case "channel":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) cursor-pointer items-center rounded-md px-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted/60"
            data-slot="dropdown-menu-trigger"
          >
            <TicketChannelCell channel={ticket.channel} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-40">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  onUpdateTicket(ticket.id, {
                    channel: value as TicketChannel,
                  })
                }
                value={ticket.channel}
              >
                {CHANNEL_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {channelLabels[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    case "health":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) cursor-pointer items-center rounded-md px-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-muted/60"
            data-slot="dropdown-menu-trigger"
          >
            <TicketHealthBadge health={ticket.health} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-40">
            <DropdownMenuGroup>
              <DropdownMenuRadioGroup
                onValueChange={(value) =>
                  onUpdateTicket(ticket.id, { health: value as TicketHealth })
                }
                value={ticket.health}
              >
                {HEALTH_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option} value={option}>
                    {healthLabels[option]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );

    default:
      return null;
  }
}

function renderSummary(
  columnId: TicketColumnId,
  totalCount: number,
  summary: {
    openCount: number;
    urgentCount: number;
    unassignedCount: number;
    breachedCount: number;
  }
) {
  switch (columnId) {
    case "subject":
      return `${count.format(totalCount)} ${totalCount === 1 ? "ticket" : "tickets"}`;
    case "status":
      return `${count.format(summary.openCount)} open`;
    case "priority":
      return `${count.format(summary.urgentCount)} urgent`;
    case "assignee":
      return `${count.format(summary.unassignedCount)} unassigned`;
    case "health":
      return `${count.format(summary.breachedCount)} breached`;
    default:
      return null;
  }
}

function AssigneeDisplay({ assignee }: { assignee?: TicketAssignee }) {
  if (!assignee) {
    return (
      <span className="inline-flex items-center gap-2 text-muted-foreground text-sm">
        <span className="size-5 rounded-full border border-border border-dashed" />
        Unassigned
      </span>
    );
  }

  const initials = nameInitials(assignee.name);

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <Avatar className="size-5">
        {assignee.avatarUrl ? (
          <AvatarImage alt={assignee.name} src={assignee.avatarUrl} />
        ) : null}
        <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
      </Avatar>
      {assignee.name}
    </span>
  );
}

// ---------------------------------------------------------------------------
// SelectAllCheckbox — visually distinguishes indeterminate from checked
// ---------------------------------------------------------------------------

function SelectAllCheckbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (next: boolean) => void;
}) {
  if (indeterminate) {
    return (
      // biome-ignore lint/a11y/useSemanticElements: native <input type="checkbox"> can't render a custom indeterminate icon in a way that matches the row checkbox styling
      <button
        aria-checked="mixed"
        aria-label="Toggle selection"
        className="peer relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-primary bg-primary text-primary-foreground"
        onClick={() => onChange(true)}
        role="checkbox"
        type="button"
      >
        <MinusIcon className="size-3.5" />
      </button>
    );
  }

  return (
    <Checkbox
      aria-label="Select all visible"
      checked={checked}
      onCheckedChange={(next) => onChange(Boolean(next))}
    />
  );
}

// Re-export the icons used in column defs above
export {
  HashIcon,
  MailIcon,
  MessageSquareIcon,
  TagIcon,
  TimerIcon,
  TriangleAlertIcon,
  UserDot,
};

/**
 * Row actions, in a trailing menu rather than a hover-revealed button.
 *
 * The button it replaces was unreachable on touch: there is no hover, and
 * `focus-visible:opacity-100` only rescues a keyboard. It also lived inside
 * the Subject cell, competing with the inline editor that cell already owns —
 * one click started an edit, a click two pixels right opened the drawer.
 *
 * Deleting stays a bulk action in the `SelectionBar`: it is destructive, and
 * confirming it per row from a menu would put an `AlertDialog` behind two
 * clicks with no selection to show for it.
 */
function TicketRowActions({
  onOpen,
  ticketNumber,
}: {
  onOpen: () => void;
  ticketNumber: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" />}>
        <MoreHorizontalIcon />
        <span className="sr-only">Actions for ticket {ticketNumber}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onOpen}>
            <EyeIcon />
            View details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={async () => {
              // No "Copied" state to hold — the menu closes on click — so this
              // needs none of what `CopyButton` manages beyond awaiting the
              // write and not throwing where the clipboard is unavailable.
              try {
                await navigator.clipboard.writeText(ticketNumber);
              } catch {
                // Insecure context or permission denied; nothing to undo.
              }
            }}
          >
            <CopyIcon />
            Copy ticket ID
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
