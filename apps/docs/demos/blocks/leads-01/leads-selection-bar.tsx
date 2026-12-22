"use client";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";
import { toast } from "@keystoneui/react/toast";
import {
  CircleDot as CircleDotIcon,
  ClipboardCopy as ClipboardCopyIcon,
  Download as DownloadIcon,
  Tag as TagIcon,
  Trash2 as Trash2Icon,
  UserRound as UserRoundIcon,
} from "lucide-react";
import { downloadCsv, toCsv } from "./csv";
import { count, STAGE } from "./lead-format";
import {
  LEAD_TAGS,
  type Lead,
  type LeadEdit,
  leadTags,
  OPEN_STAGES,
  OWNERS,
} from "./mock-leads";

export function exportLeads(rows: readonly Lead[], filename: string) {
  downloadCsv(
    filename,
    toCsv<Lead>(
      [
        ["ID", (lead) => lead.id],
        ["Company", (lead) => lead.company],
        ["Stage", (lead) => STAGE[lead.stage].label],
        ["Value (USD)", (lead) => String(lead.value)],
        ["Probability (%)", (lead) => String(lead.probability)],
        ["Expected close", (lead) => lead.expectedClose],
        ["Contact", (lead) => lead.contact.name],
        ["Role", (lead) => lead.contact.role],
        ["Next step", (lead) => lead.nextStep],
        ["Source", (lead) => lead.source],
        ["Owner", (lead) => lead.owner],
        ["Tags", (lead) => leadTags(lead).join(", ")],
      ],
      rows
    )
  );
}

interface LeadsSelectionBarProps {
  onClear: () => void;
  onDelete: () => void;
  onEdit: (change: (lead: Lead) => LeadEdit) => void;
  rows: Lead[];
}

export function LeadsSelectionBar({
  rows,
  onClear,
  onDelete,
  onEdit,
}: LeadsSelectionBarProps) {
  const n = rows.length;
  const label = `${count.format(n)} ${n === 1 ? "lead" : "leads"}`;
  const stage = OPEN_STAGES.find((value) =>
    rows.every((lead) => lead.stage === value)
  );
  const owner = OWNERS.find((value) =>
    rows.every((lead) => lead.owner === value)
  );

  return (
    // Centre on the table, above its 40px totals row.
    <SelectionBar
      onClear={onClear}
      open={n > 0}
      position="sticky"
      style={{ bottom: "calc(3.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <SelectionBarClose />
      <SelectionBarGroup>
        <SelectionBarLabel>
          {label}{" "}
          <span className="@max-2xl/selection-bar:sr-only">selected</span>
        </SelectionBarLabel>
      </SelectionBarGroup>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SelectionBarButton />}>
          <CircleDotIcon aria-hidden />
          Stage
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Move to</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={stage ?? ""}
              onValueChange={(value) => {
                const next = OPEN_STAGES.find((item) => item === value);
                if (next) {
                  onEdit(() => ({ stage: next }));
                  toast(`${label} moved to ${STAGE[next].label}`);
                }
              }}
            >
              {OPEN_STAGES.map((value) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {STAGE[value].label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SelectionBarButton />}>
          <UserRoundIcon aria-hidden />
          Owner
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="min-w-44">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Owner</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={owner ?? ""}
              onValueChange={(value) => {
                onEdit(() => ({ owner: value }));
                toast(`${label} assigned to ${value}`);
              }}
            >
              {OWNERS.map((name) => (
                <DropdownMenuRadioItem key={name} value={name}>
                  {name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger render={<SelectionBarButton />}>
          <TagIcon aria-hidden />
          Tag
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Toggle tags</DropdownMenuLabel>
            {LEAD_TAGS.map((tag) => {
              const tagged = rows.filter((lead) =>
                leadTags(lead).includes(tag)
              ).length;
              return (
                <DropdownMenuCheckboxItem
                  checked={tagged === n}
                  key={tag}
                  onCheckedChange={() =>
                    onEdit((lead) => {
                      const tags = leadTags(lead);
                      return {
                        tags: tags.includes(tag)
                          ? tags.filter((item) => item !== tag)
                          : [...tags, tag],
                      };
                    })
                  }
                >
                  {tag}
                  {tagged > 0 && tagged < n ? (
                    <span className="ms-auto text-muted-foreground text-xs">
                      {tagged} of {n}
                    </span>
                  ) : null}
                </DropdownMenuCheckboxItem>
              );
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <SelectionBarSeparator />
      <SelectionBarButton
        onClick={() => exportLeads(rows, "leads-selected.csv")}
      >
        <DownloadIcon aria-hidden />
        Export
      </SelectionBarButton>
      <SelectionBarButton
        aria-label="Copy"
        doneLabel="Copied"
        failedLabel="Copy failed"
        onClick={async () => {
          await navigator.clipboard.writeText(
            rows
              .map((lead) =>
                [lead.id, lead.company, STAGE[lead.stage].label].join("\t")
              )
              .join("\n")
          );
        }}
        shape="icon"
        title="Copy ID, company and stage"
      >
        <ClipboardCopyIcon aria-hidden />
      </SelectionBarButton>
      <SelectionBarButton
        aria-label="Delete"
        confirmLabel={`Delete ${count.format(n)}?`}
        onClick={onDelete}
        shape="icon"
        title="Delete"
        tone="destructive"
      >
        <Trash2Icon aria-hidden />
      </SelectionBarButton>
    </SelectionBar>
  );
}
