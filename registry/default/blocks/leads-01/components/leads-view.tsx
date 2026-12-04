"use client";

import { X as CloseIcon, PlusIcon, SearchIcon, TargetIcon } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { LeadDetail } from "@/components/lead-detail";
import type { SentEmail } from "@/components/lead-email";
import { LeadFilterMenu } from "@/components/lead-filter-menu";
import {
  type AppliedFilter,
  isComplete,
  matches,
} from "@/components/lead-filters";
import { count } from "@/components/lead-format";
import { ViewMenu } from "@/components/lead-view-menu";
import {
  changesOf,
  countOf,
  DEFAULT_VIEWS,
  GROUP_FIELDS,
  type SavedView,
  VIEWS,
  type ViewKey,
  type ViewSettings,
} from "@/components/lead-views";
import { LeadsTable, type RowSize, type Sort } from "@/components/leads-table";
import {
  type Lead,
  type LeadEdit,
  type LeadStage,
  leads,
  STAGE_PROBABILITY,
} from "@/components/mock-leads";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { IconPickerValue } from "@/components/ui/icon-picker";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Reel } from "@/components/ui/reel";
import { StatValue } from "@/components/ui/stat";

const NO_EMAILS: SentEmail[] = [];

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
 *
 * `leads` defaults to the fixture; in an app, pass the ones you loaded.
 */
export function LeadsView({
  leading,
  leads: source = leads,
}: {
  leading?: ReactNode;
  leads?: readonly Lead[];
} = {}) {
  const [view, setView] = useState<ViewKey>("open");
  // Each view as saved for everyone, and the draft of any view changed since:
  // a draft survives switching tabs, as Notion keeps it, until it is saved or
  // reset.
  const [saved, setSaved] =
    useState<Record<ViewKey, ViewSettings>>(DEFAULT_VIEWS);
  const [drafts, setDrafts] = useState<Partial<Record<ViewKey, ViewSettings>>>(
    {}
  );
  // The built-in views, then the ones saved from them.
  const [viewList, setViewList] = useState<SavedView[]>(VIEWS);
  const nextViewId = useRef(1);
  const [query, setQuery] = useState("");
  // In a narrow view the search is a button that opens a row of its own.
  const [searching, setSearching] = useState(false);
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

  // The lead whose record just closed: its name in the list takes focus
  // back, so the keyboard carries on from the row it left (or the last one
  // stepped to with J / K).
  const returnTo = useRef<string | null>(null);
  useEffect(() => {
    if (open || !returnTo.current) {
      return;
    }
    document
      .querySelector<HTMLElement>(`[data-open-lead="${returnTo.current}"]`)
      ?.focus();
    returnTo.current = null;
  }, [open]);

  const all = useMemo(
    () =>
      source.map((lead) => {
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
    [source, stages, edits]
  );

  const settings = drafts[view] ?? saved[view];
  const { filters, group, hidden, size, sort } = settings;
  const changes = changesOf(settings, saved[view]);
  const editView = (patch: Partial<ViewSettings>) =>
    setDrafts((views) => ({
      ...views,
      [view]: { ...(views[view] ?? saved[view]), ...patch },
    }));
  const setFilters = (next: AppliedFilter[]) => editView({ filters: next });
  const setHidden = (next: ReadonlySet<string>) => editView({ hidden: next });
  const setSize = (next: RowSize) => editView({ size: next });
  const setGroup = (next: ViewSettings["group"]) => editView({ group: next });
  const setSort = (next: Sort | null) => editView({ sort: next });
  const dropDraft = () =>
    setDrafts((views) => {
      const next = { ...views };
      delete next[view];
      return next;
    });
  // Saves some or all of the view for everyone. Once nothing differs from
  // the saved view, the draft goes and so does the dot.
  const saveView = (patch: Partial<ViewSettings>) => {
    const next = { ...saved[view], ...patch };
    setSaved((views) => ({ ...views, [view]: next }));
    if (!Object.values(changesOf(settings, next)).some(Boolean)) {
      dropDraft();
    }
  };
  // Only filters that narrow something are saved.
  const appliedFilters = filters.filter(isComplete);
  const currentView =
    viewList.find((entry) => entry.key === view) ?? viewList[0];

  // Save as new view: the draft becomes a view of its own, built on the same
  // leads as the view it came from, and that view goes back to how it was.
  const saveAsNewView = (label: string, icon: string | null) => {
    const key = `saved-${nextViewId.current}`;
    nextViewId.current += 1;
    setViewList((list) => [
      ...list,
      { custom: true, icon, key, label, match: currentView.match },
    ]);
    setSaved((byKey) => ({
      ...byKey,
      [key]: { ...settings, filters: appliedFilters },
    }));
    dropDraft();
    setView(key);
  };
  const updateView = (patch: Pick<Partial<SavedView>, "icon" | "label">) =>
    setViewList((list) =>
      list.map((entry) => (entry.key === view ? { ...entry, ...patch } : entry))
    );
  const deleteView = () => {
    setViewList((list) => list.filter((entry) => entry.key !== view));
    dropDraft();
    setView(VIEWS[0].key);
  };

  // The saved view first, then the filters and the search narrow it.
  const viewRows = useMemo(
    () => all.filter(currentView.match),
    [all, currentView]
  );

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const found = viewRows.filter(
      (lead) =>
        filters.every((filter) => matches(lead, filter)) &&
        (needle === "" ||
          lead.company.toLowerCase().includes(needle) ||
          lead.contact.name.toLowerCase().includes(needle))
    );
    const sorted = sortRows(found, sort);
    // Grouped, the sections come in their own order and each keeps the sort
    // inside it. The list is ordered here, not in the table, so J / K on a
    // record step through the rows in the order they are shown.
    const field = GROUP_FIELDS.find((entry) => entry.key === group);
    return field
      ? [...sorted].sort((a, b) => field.compare(field.of(a), field.of(b)))
      : sorted;
  }, [viewRows, filters, query, sort, group]);

  const narrowed = query.trim() !== "" || appliedFilters.length > 0;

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
        caption: `${count.format(open.length)} open ${open.length === 1 ? "lead" : "leads"}`,
        label: "Open pipeline",
        value: money.format(pipeline),
      },
      {
        caption: "Value × probability",
        label: "Weighted",
        value: money.format(weighted),
      },
      {
        caption: `${count.format(won.length)} of ${count.format(closed)} closed`,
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
        onClose={() => {
          returnTo.current = open.id;
          setOpen(null);
        }}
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
        position={`${count.format(at + 1)} of ${count.format(open.list.length)}`}
      />
    );
  }

  return (
    // The toolbar measures the view, not the window: beside a sidebar the
    // view is narrow on a wide screen. Below 56rem search is a button, and
    // below 42rem Filter, View and New lead are icons.
    <div className="@container/leads flex h-full min-h-0 flex-col">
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
      {/* One row at every width: the actions keep their size (icons in a
          narrow view, labelled in a wide one) and the views take what is
          left, scrolling in the Reel when they don't fit. */}
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2">
        <Reel className="min-w-0 flex-1">
          {/* Saved views as buttons: secondary for the active view, ghost
              for the rest, on the same 32px rung as the actions at the other
              end of the row. aria-pressed carries the state. The views
              people save follow the built-in ones; their icon tells them
              apart. */}
          <div
            aria-label="Saved views"
            className="flex w-max gap-1"
            role="group"
          >
            {viewList.map((entry) => (
              <Button
                aria-pressed={entry.key === view}
                key={entry.key}
                onClick={() => setView(entry.key)}
                size="sm"
                variant={entry.key === view ? "secondary" : "ghost"}
              >
                <IconPickerValue value={entry.icon} />
                {entry.label.trim() || "Untitled"}
                <span className="text-muted-foreground tabular-nums">
                  {count.format(
                    countOf(entry, drafts[entry.key] ?? saved[entry.key], all)
                  )}
                </span>
              </Button>
            ))}
          </div>
        </Reel>

        <div className="ms-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <InputGroup className="@max-4xl/leads:hidden w-48" size="sm">
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search leads"
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search leads"
              type="search"
              value={query}
            />
          </InputGroup>
          <Button
            aria-expanded={searching}
            aria-label="Search leads"
            className="@4xl/leads:hidden"
            onClick={() => setSearching((current) => !current)}
            size="icon-sm"
            variant={query ? "secondary" : "outline"}
          >
            <SearchIcon aria-hidden />
          </Button>
          <LeadFilterMenu
            changed={changes.filters}
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(saved[view].filters)}
            onSave={() => saveView({ filters: appliedFilters })}
          />
          <ViewMenu
            changes={changes}
            filters={filters}
            group={group}
            hidden={hidden}
            onGroupChange={setGroup}
            onDeleteView={deleteView}
            onSaveAsNew={saveAsNewView}
            onViewChange={updateView}
            view={currentView}
            onFiltersChange={setFilters}
            onHiddenChange={setHidden}
            onReset={dropDraft}
            onResetFilters={() => setFilters(saved[view].filters)}
            onSave={() => saveView({ ...settings, filters: appliedFilters })}
            onSaveFilters={() => saveView({ filters: appliedFilters })}
            onSizeChange={setSize}
            onSortChange={setSort}
            size={size}
            sort={sort}
          />
          <Button
            className="@max-2xl/leads:w-8 @max-2xl/leads:gap-0 @max-2xl/leads:px-0"
            size="sm"
          >
            <PlusIcon aria-hidden />
            <span className="@max-2xl/leads:sr-only">New lead</span>
          </Button>
        </div>
      </div>

      {searching ? (
        <div className="flex @4xl/leads:hidden shrink-0 items-center gap-2 border-b px-4 py-2">
          <InputGroup className="flex-1" size="sm">
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search leads"
              // Opened on purpose, so typing starts at once.
              autoFocus
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Search leads"
              type="search"
              value={query}
            />
          </InputGroup>
          <Button
            aria-label="Close search"
            onClick={() => {
              setQuery("");
              setSearching(false);
            }}
            size="icon-sm"
            variant="ghost"
          >
            <CloseIcon aria-hidden />
          </Button>
        </div>
      ) : null}

      {/* One scrolling row on a phone, where a 2 × 2 grid pushed the table
          down by half the screen; a grid from sm up. */}
      <dl className="no-scrollbar flex shrink-0 overflow-x-auto border-b sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            className={[
              "flex shrink-0 flex-col gap-1 px-4 py-3 max-sm:min-w-40 max-sm:py-2.5",
              index % 2 === 1 ? "border-s" : "",
              index === 2 ? "max-sm:border-s lg:border-s" : "",
            ].join(" ")}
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
        {rows.length === 0 ? (
          <Empty className="flex-1">
            {narrowed ? (
              <>
                <EmptyHeader>
                  <EmptyTitle>No leads match</EmptyTitle>
                  <EmptyDescription>
                    Nothing in {currentView.label.trim() || "this view"} matches
                    these filters. Clear them, or try another view.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    onClick={() => {
                      setFilters([]);
                      setQuery("");
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Clear filters
                  </Button>
                </EmptyContent>
              </>
            ) : (
              // A view with no leads of its own, such as Won in a new
              // workspace: said so, rather than a bare header over a row of
              // footers.
              <EmptyHeader>
                <EmptyTitle>No leads yet</EmptyTitle>
                <EmptyDescription>
                  Nothing is in {currentView.label.trim() || "this view"} yet.
                  Leads show here when they are added or move into it.
                </EmptyDescription>
              </EmptyHeader>
            )}
          </Empty>
        ) : (
          <LeadsTable
            // A chosen change glides the rows; typing a search does not.
            glideKey={`${view}|${JSON.stringify(appliedFilters)}|${JSON.stringify(sort)}|${group}`}
            group={group}
            hiddenColumns={hidden}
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
        )}
      </div>
    </div>
  );
}
