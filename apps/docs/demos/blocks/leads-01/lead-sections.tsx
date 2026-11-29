"use client";

import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import { cn } from "@keystoneui/react/utils";
import {
  ChevronDown as ChevronDownIcon,
  SlidersHorizontal as ManageIcon,
  Hash as NumberIcon,
  Target as PipelineIcon,
  Plus as PlusIcon,
  ListFilter as SelectIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { GradientAvatar } from "./lead-avatar";
import { EDITABLE_VALUE, Fact } from "./lead-fact";
import { STAGE } from "./lead-format";
import type { Lead } from "./mock-leads";

/**
 * A titled section of the details column, below the facts. A full-width line
 * above it separates it from what comes before; the header holds the title
 * and one action.
 */
function DetailSection({
  action,
  children,
  icon: Icon,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  icon?: typeof PipelineIcon;
  title: string;
}) {
  return (
    <section
      aria-label={title}
      // Bleeds through the tab panel's 20px padding so the line runs edge to
      // edge, then pads back in so the content stays on the column's edge.
      className="-mx-5 flex flex-col gap-2 border-t px-5 pt-4 pb-5 first-of-type:mt-5"
    >
      <div className="flex h-8 items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-muted-foreground text-sm">
          {Icon ? <Icon aria-hidden className="size-4" /> : null}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The company's mark inside the pipeline chip: round, like the pill. */
function CompanyMark({ company }: { company: string }) {
  return <GradientAvatar seed={company} size="chip" />;
}

/**
 * A first-time lead's company chip. It opens a card with the company's facts
 * and every lead from it, so you can jump to an upsell from the original.
 */
function CompanyChip({
  companyLeads,
  lead,
  onOpenLead,
}: {
  companyLeads: Lead[];
  lead: Lead;
  onOpenLead?: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Badge
            className="max-w-full cursor-pointer ps-1 text-muted-foreground hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground"
            render={<button type="button" />}
            variant="outline"
          />
        }
      >
        <CompanyMark company={lead.company} />
        <span className="truncate">{lead.company}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-72 flex-col gap-3 p-3">
        <div className="flex items-center gap-3">
          <GradientAvatar seed={lead.company} shape="square" size="default" />
          <div className="min-w-0">
            <p className="truncate font-medium text-sm">{lead.company}</p>
            <p className="truncate text-muted-foreground text-xs">
              {lead.record.location} · {lead.record.employees} employees
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-muted-foreground text-xs">
            {companyLeads.length === 1
              ? "1 lead"
              : `${companyLeads.length} leads`}
          </p>
          <ul className="-mx-1.5 flex flex-col">
            {companyLeads.map((item) => {
              const current = item.id === lead.id;
              return (
                <li key={item.id}>
                  <button
                    aria-current={current ? "page" : undefined}
                    className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-start text-sm outline-none transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring/50 disabled:cursor-default disabled:hover:bg-transparent"
                    disabled={current || !onOpenLead}
                    onClick={() => {
                      setOpen(false);
                      onOpenLead?.(item.id);
                    }}
                    type="button"
                  >
                    <span className="font-mono text-muted-foreground text-xs">
                      {item.record.key}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {item.upsell ? "Upsell" : "New business"}
                      {current ? (
                        <span className="text-muted-foreground">
                          {" "}
                          · this lead
                        </span>
                      ) : null}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {STAGE[item.stage].label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface PipelineSectionProps {
  /** Every lead from this lead's company, this one included. */
  companyLeads?: Lead[];
  lead: Lead;
  /** Opens another lead's record page. */
  onOpenLead?: (id: string) => void;
  /** For an upsell, the won lead it grows from. */
  origin?: Lead;
}

/**
 * Where the lead came from. An upsell names the won lead it grows from as a
 * chip that opens that lead; a first-time lead names its company and source.
 * The header's action starts an upsell lead (presentational in this block).
 */
export function PipelineSection({
  companyLeads = [],
  lead,
  onOpenLead,
  origin,
}: PipelineSectionProps) {
  let chip: ReactNode;
  if (origin && onOpenLead) {
    chip = (
      <Badge
        className="max-w-full ps-1 text-muted-foreground [a]:hover:text-foreground"
        render={
          // A real link, so it can open in a new tab once it has a route;
          // in this block a click opens the record in place.
          <a
            aria-label={`Open ${origin.company}, ${origin.record.key}`}
            href={`#${origin.id}`}
            onClick={(event) => {
              event.preventDefault();
              onOpenLead(origin.id);
            }}
          />
        }
        variant="outline"
      >
        <CompanyMark company={origin.company} />
        <span className="truncate">{origin.company}</span>
      </Badge>
    );
  } else {
    chip = (
      <CompanyChip
        companyLeads={companyLeads}
        lead={lead}
        onOpenLead={onOpenLead}
      />
    );
  }
  return (
    <DetailSection
      action={
        <Button size="xs" variant="ghost">
          <PlusIcon aria-hidden />
          Upsell lead
        </Button>
      }
      icon={PipelineIcon}
      title="Pipeline"
    >
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="text-muted-foreground">
          {origin ? "Upsell of" : "Lead from"}
        </span>
        {chip}
        <span className="text-muted-foreground">
          {origin
            ? `Won · ${
                origin.record.history.find((step) => step.stage === "won")
                  ?.at ?? origin.record.createdOn
              }`
            : `${lead.source} · ${lead.record.createdOn}`}
        </span>
      </p>
    </DetailSection>
  );
}

const INDUSTRIES = [
  "Software",
  "Healthcare",
  "Logistics",
  "Financial services",
  "Retail",
  "Manufacturing",
];
const RISKS = ["Low", "Medium", "High"];

/**
 * A custom field picked from a list: the value, or a muted dash, with a
 * chevron at the end; the whole value cell opens the menu.
 */
function SelectField({ label, options }: { label: string; options: string[] }) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Fact icon={SelectIcon} label={label}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              aria-label={`${label}: ${value ?? "not set"}. Change ${label.toLowerCase()}`}
              className={cn(
                EDITABLE_VALUE,
                "w-[calc(100%+0.75rem)] justify-between"
              )}
              type="button"
            />
          }
        >
          {value ?? <span className="text-muted-foreground">—</span>}
          <ChevronDownIcon
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuRadioGroup
            onValueChange={(next) => setValue(String(next))}
            value={value ?? ""}
          >
            {options.map((option) => (
              <DropdownMenuRadioItem key={option} value={option}>
                {option}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Fact>
  );
}

/**
 * Fields a team adds for its own process. Presentational in this block: the
 * pickers keep their choice for the session, and Manage and "Add health
 * score" go nowhere.
 */
export function CustomFieldsSection() {
  return (
    <DetailSection
      action={
        <Button size="xs" variant="ghost">
          <ManageIcon aria-hidden />
          Manage
        </Button>
      }
      title="Custom fields"
    >
      <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-1">
        <SelectField label="Industry" options={INDUSTRIES} />
        <Fact icon={NumberIcon} label="Health score">
          <button
            className={cn(EDITABLE_VALUE, "text-muted-foreground")}
            type="button"
          >
            Add health score
          </button>
        </Fact>
        <SelectField label="Renewal risk" options={RISKS} />
      </dl>
    </DetailSection>
  );
}
