"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@keystoneui/react/breadcrumb";
import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Reel } from "@keystoneui/react/reel";
import { StatValue } from "@keystoneui/react/stat";
import {
  Download as DownloadIcon,
  Plus as PlusIcon,
  SlidersHorizontal as SlidersIcon,
  Target as TargetIcon,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { LeadDetail } from "./lead-detail";
import type { SentEmail } from "./lead-email";
import { LeadsTable, type RowSize, type Sort } from "./leads-table";
import {
  CURRENT_USER,
  type Lead,
  type LeadEdit,
  type LeadStage,
  leads,
  STAGE_PROBABILITY,
} from "./mock-leads";

const NO_EMAILS: SentEmail[] = [];

type View = "open" | "mine" | "won" | "lost" | "all";

const VIEWS: { key: View; label: string; match: (lead: Lead) => boolean }[] = [
  {
    key: "open",
    label: "Open",
    match: (lead) => lead.stage !== "won" && lead.stage !== "lost",
  },
  {
    key: "mine",
    label: "My leads",
    match: (lead) =>
      lead.owner === CURRENT_USER &&
      lead.stage !== "won" &&
      lead.stage !== "lost",
  },
  { key: "won", label: "Won", match: (lead) => lead.stage === "won" },
  { key: "lost", label: "Lost", match: (lead) => lead.stage === "lost" },
  { key: "all", label: "All", match: () => true },
];

const ROW_SIZES: { label: string; value: RowSize }[] = [
  { label: "Compact", value: "sm" },
  { label: "Default", value: "default" },
  { label: "Comfortable", value: "lg" },
];

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});

function closeDate(value: string) {
  return new Date(value).getTime();
}

function sortRows(rows: Lead[], sort: Sort | null) {
  if (!sort) {
    return rows;
  }
  const pick: Record<Sort["key"], (lead: Lead) => number | string> = {
    company: (lead) => lead.company,
    expectedClose: (lead) => closeDate(lead.expectedClose),
    probability: (lead) => lead.probability,
    quietFor: (lead) => lead.quietFor,
    value: (lead) => lead.value,
  };
  const get = pick[sort.key];
  const sign = sort.direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const left = get(a);
    const right = get(b);
    if (typeof left === "string" && typeof right === "string") {
      return left.localeCompare(right) * sign;
    }
    return ((left as number) - (right as number)) * sign;
  });
}

/**
 * The leads list: saved views with counts, the pipeline summary and the
 * table. It fills its parent's height, so put it in a fixed-height frame and
 * the table scrolls inside it with its header and footer docked.
 */
export function LeadsView({ leading }: { leading?: ReactNode } = {}) {
  const [view, setView] = useState<View>("open");
  const [sort, setSort] = useState<Sort | null>(null);
  const [size, setSize] = useState<RowSize>("default");
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  // Stage moves made on record pages, layered over the fixture.
  const [stages, setStages] = useState<Record<string, LeadStage>>({});
  // Owner, close-date and website edits made on record pages, by lead id.
  const [edits, setEdits] = useState<Record<string, LeadEdit>>({});
  // The open record, and the list it was opened from: kept as it was, so
  // Previous/Next still walk it after a stage move takes the lead out of
  // the current view.
  // Emails sent from record pages, newest first, by lead id.
  const [emails, setEmails] = useState<Record<string, SentEmail[]>>({});
  const [open, setOpen] = useState<{
    enter: "open" | "next" | "previous";
    id: string;
    list: string[];
  } | null>(null);

  const all = useMemo(
    () =>
      leads.map((lead) => {
        const stage = stages[lead.id];
        const edit = edits[lead.id];
        let next = stage
          ? { ...lead, probability: STAGE_PROBABILITY[stage], stage }
          : lead;
        if (edit) {
          next = {
            ...next,
            expectedClose: edit.expectedClose ?? next.expectedClose,
            owner: edit.owner ?? next.owner,
            record:
              edit.website === undefined
                ? next.record
                : { ...next.record, website: edit.website },
          };
        }
        return next;
      }),
    [stages, edits]
  );

  const rows = useMemo(() => {
    const match =
      VIEWS.find((entry) => entry.key === view)?.match ?? (() => true);
    return sortRows(all.filter(match), sort);
  }, [all, view, sort]);

  const stats = useMemo(() => {
    const leads = all;
    const open = leads.filter(VIEWS[0].match);
    const pipeline = open.reduce((sum, lead) => sum + lead.value, 0);
    const weighted = open.reduce(
      (sum, lead) => sum + (lead.value * lead.probability) / 100,
      0
    );
    const won = leads.filter((lead) => lead.stage === "won");
    const lost = leads.filter((lead) => lead.stage === "lost");
    const closed = won.length + lost.length;
    const days = won.map((lead) => lead.daysToClose ?? 0);
    return [
      {
        caption: `${open.length} open leads`,
        label: "Open pipeline",
        value: money.format(pipeline),
      },
      {
        caption: "Value × probability",
        label: "Weighted",
        value: money.format(weighted),
      },
      {
        caption: `${won.length} of ${closed} closed`,
        label: "Win rate",
        value: `${closed ? Math.round((won.length / closed) * 100) : 0}%`,
      },
      {
        caption: "Average for won leads",
        label: "Days to close",
        value: String(
          days.length
            ? Math.round(days.reduce((sum, d) => sum + d, 0) / days.length)
            : 0
        ),
      },
    ];
  }, [all]);

  const openLead = open ? all.find((lead) => lead.id === open.id) : undefined;
  if (open && openLead) {
    const at = open.list.indexOf(open.id);
    const go = (offset: number) => {
      const id = open.list[at + offset];
      return id
        ? () =>
            setOpen({ ...open, enter: offset > 0 ? "next" : "previous", id })
        : undefined;
    };
    return (
      <LeadDetail
        emails={emails[openLead.id] ?? NO_EMAILS}
        enter={open.enter}
        lead={openLead}
        leading={leading}
        onClose={() => setOpen(null)}
        onNext={go(1)}
        onPrevious={go(-1)}
        onEdit={(edit) =>
          setEdits((current) => ({
            ...current,
            [openLead.id]: { ...current[openLead.id], ...edit },
          }))
        }
        onOpenLead={(id) =>
          // Stays in the list it came from when the lead is in it; otherwise
          // it opens on its own, without J / K.
          setOpen({
            enter: "open",
            id,
            list: open.list.includes(id) ? open.list : [id],
          })
        }
        onSendEmail={(email) =>
          setEmails((current) => ({
            ...current,
            [openLead.id]: [email, ...(current[openLead.id] ?? [])],
          }))
        }
        onStageChange={(stage) =>
          setStages((current) => ({ ...current, [openLead.id]: stage }))
        }
        companyLeads={all.filter((lead) => lead.company === openLead.company)}
        origin={
          openLead.upsellOf
            ? all.find((lead) => lead.id === openLead.upsellOf)
            : undefined
        }
        position={`${at + 1} of ${open.list.length}`}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        {leading}
        {/* The same breadcrumb the record bar shows, so opening a lead
            doesn't move or restyle "Leads": it only becomes a link. */}
        <Breadcrumb className="min-w-0">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage className="flex items-center gap-2">
                <TargetIcon
                  aria-hidden
                  className="size-4 text-muted-foreground"
                />
                Leads
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2">
        {/* The views overflow a phone's width, so they scroll in a Reel. */}
        <Reel className="min-w-0 max-w-full">
          {/* Saved views as buttons: secondary for the active view, ghost
              for the rest, on the same 32px rung as the actions at the other
              end of the row. aria-pressed carries the state. */}
          <div
            aria-label="Saved views"
            className="flex w-max gap-1"
            role="group"
          >
            {VIEWS.map((entry) => {
              const active = entry.key === view;
              return (
                <Button
                  aria-pressed={active}
                  key={entry.key}
                  onClick={() => setView(entry.key)}
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                >
                  {entry.label}
                  <span className="text-muted-foreground tabular-nums">
                    {all.filter(entry.match).length}
                  </span>
                </Button>
              );
            })}
          </div>
        </Reel>

        <div className="ms-auto flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button size="sm" variant="outline">
                  <SlidersIcon aria-hidden />
                  Edit view
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-48" size="compact">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Row height</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  onValueChange={(next) => setSize(next as RowSize)}
                  value={size}
                >
                  {ROW_SIZES.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" variant="outline">
            <DownloadIcon aria-hidden />
            Export
          </Button>
          <Button size="sm">
            <PlusIcon aria-hidden />
            New lead
          </Button>
        </div>
      </div>

      <dl className="grid shrink-0 grid-cols-2 border-b lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            className={
              index % 2 === 1
                ? "flex flex-col gap-1 border-s px-4 py-3 lg:border-s"
                : "flex flex-col gap-1 px-4 py-3 lg:border-s lg:first:border-s-0"
            }
            key={stat.label}
          >
            <dt className="text-muted-foreground text-sm">{stat.label}</dt>
            <dd className="flex flex-col gap-0.5">
              <StatValue className="text-xl">{stat.value}</StatValue>
              <span className="text-muted-foreground text-xs">
                {stat.caption}
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex min-h-0 flex-1 flex-col">
        <LeadsTable
          onOpenLead={(id) =>
            setOpen({ enter: "open", id, list: rows.map((lead) => lead.id) })
          }
          onSelectedChange={setSelected}
          onSortChange={setSort}
          rows={rows}
          selected={selected}
          size={size}
          sort={sort}
        />
      </div>
    </div>
  );
}
