"use client";

import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@keystoneui/react/description-list";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@keystoneui/react/drawer";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@keystoneui/react/input-group";
import { RelativeTime } from "@keystoneui/react/relative-time";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import {
  ArrowRight as ArrowRightIcon,
  Search as SearchIcon,
} from "lucide-react";
import { useState } from "react";

import {
  AUDIT_KIND_LABELS,
  type AuditEvent,
  type AuditKind,
  filterAuditEvents,
} from "./billing-model";
import { DEMO_NOW_MS } from "./mock-settings";
import { SettingsPageHeader, settingsRowId } from "./settings-parts";

const ALL = "all";

const exactTime = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(ms);

export function AuditLogPage({
  description,
  events,
}: {
  description: string;
  events: readonly AuditEvent[];
}) {
  const [query, setQuery] = useState("");
  const [actor, setActor] = useState<string>(ALL);
  const [kind, setKind] = useState<string>(ALL);
  const [selected, setSelected] = useState<AuditEvent | null>(null);

  const actors: Record<string, string> = { [ALL]: "Everyone" };
  for (const name of [...new Set(events.map((e) => e.actor))].sort()) {
    actors[name] = name;
  }
  const kinds: Record<string, string> = {
    [ALL]: "All events",
    ...AUDIT_KIND_LABELS,
  };
  const shown = filterAuditEvents(events, {
    actor: actor === ALL ? null : actor,
    kind: kind === ALL ? null : (kind as AuditKind),
    query,
  });
  const filtered = actor !== ALL || kind !== ALL || query.trim() !== "";

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Audit log" />

      <section
        aria-label="Events"
        className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("audit-log-events")}
      >
        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="w-full sm:w-56" size="sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search events"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events"
              type="search"
              value={query}
            />
          </InputGroup>
          <Select
            items={actors}
            onValueChange={(value) => setActor(String(value))}
            value={actor}
          >
            <SelectTrigger aria-label="Who" className="w-40" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(actors).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            items={kinds}
            onValueChange={(value) => setKind(String(value))}
            value={kind}
          >
            <SelectTrigger
              aria-label="Kind of event"
              className="w-36"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(kinds).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filtered ? (
            <Button
              onClick={() => {
                setQuery("");
                setActor(ALL);
                setKind(ALL);
              }}
              size="sm"
              variant="ghost"
            >
              Clear
            </Button>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-xl border">
          <Table size="sm">
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead className="hidden w-28 sm:table-cell">
                  Kind
                </TableHead>
                <TableHead className="w-32 text-end">When</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.length === 0 ? (
                <TableRow>
                  <TableCell
                    className="py-6 text-center text-muted-foreground"
                    colSpan={3}
                  >
                    No events match these filters.
                  </TableCell>
                </TableRow>
              ) : null}
              {shown.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="max-w-0">
                    <button
                      className="w-full cursor-pointer truncate rounded-sm text-start hover:underline focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
                      onClick={() => setSelected(event)}
                      type="button"
                    >
                      <span className="font-medium">{event.actor}</span>{" "}
                      <span className="text-muted-foreground">
                        {event.action}
                      </span>{" "}
                      <span className="font-medium">{event.target}</span>
                    </button>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="secondary">
                      {AUDIT_KIND_LABELS[event.kind]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end text-muted-foreground">
                    <RelativeTime
                      date={event.at}
                      live={false}
                      now={DEMO_NOW_MS}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <Drawer
        onOpenChange={(open) => (open ? null : setSelected(null))}
        open={selected !== null}
        swipeDirection="right"
      >
        <DrawerContent>
          {selected ? (
            <>
              <DrawerHeader>
                <DrawerTitle>
                  {selected.actor} {selected.action} {selected.target}
                </DrawerTitle>
                <DrawerDescription>
                  {exactTime(selected.at)} UTC
                </DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="flex flex-col gap-6">
                <DescriptionList>
                  <DescriptionListItem>
                    <DescriptionListTerm>Who</DescriptionListTerm>
                    <DescriptionListDetails>
                      {selected.actor}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>Kind</DescriptionListTerm>
                    <DescriptionListDetails>
                      {AUDIT_KIND_LABELS[selected.kind]}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                  <DescriptionListItem>
                    <DescriptionListTerm>IP address</DescriptionListTerm>
                    <DescriptionListDetails className="font-mono tabular-nums">
                      {selected.ip ?? "None: done by the system"}
                    </DescriptionListDetails>
                  </DescriptionListItem>
                </DescriptionList>
                {selected.changes?.length ? (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-medium text-sm">Changes</h3>
                    <ul className="flex flex-col gap-2">
                      {selected.changes.map((c) => (
                        <li
                          className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-sm"
                          key={c.field}
                        >
                          <span className="w-full text-muted-foreground text-xs">
                            {c.field}
                          </span>
                          <span className="text-muted-foreground line-through">
                            {c.before}
                          </span>
                          <ArrowRightIcon
                            aria-label="changed to"
                            className="size-3.5 text-muted-foreground"
                          />
                          <span className="font-medium">{c.after}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </DrawerBody>
            </>
          ) : null}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
