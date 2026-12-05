"use client";

import { ArrowRightIcon, SearchIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { nameInitials } from "@/components/account-model";
import {
  AUDIT_KIND_LABELS,
  type AuditEvent,
  type AuditKind,
  countAuditKinds,
  filterAuditEvents,
  groupAuditByDay,
} from "@/components/billing-model";
import { DEMO_NOW_MS } from "@/components/mock-settings";
import { SettingsPageHeader, settingsRowId } from "@/components/settings-parts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DescriptionList,
  DescriptionListDetails,
  DescriptionListItem,
  DescriptionListTerm,
} from "@/components/ui/description-list";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FilterChip, FilterChips } from "@/components/ui/filter-chips";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { Reel } from "@/components/ui/reel";

const ALL = "all";

const clockTime = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(ms);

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
  const [kind, setKind] = useState<string>(ALL);
  const [selected, setSelected] = useState<AuditEvent | null>(null);

  const searched = filterAuditEvents(events, {
    actor: null,
    kind: null,
    query,
  });
  const counts = countAuditKinds(searched);
  const shown = filterAuditEvents(searched, {
    actor: null,
    kind: kind === ALL ? null : (kind as AuditKind),
    query: "",
  });
  const days = groupAuditByDay(shown, DEMO_NOW_MS);

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Audit log" />

      <section
        aria-label="Events"
        className="flex scroll-mt-6 flex-col gap-4 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
        id={settingsRowId("audit-log-events")}
      >
        <div className="flex flex-col gap-3">
          <Reel>
            <FilterChips
              aria-label="Kind of event"
              onValueChange={(value) => setKind(value ?? ALL)}
              value={kind}
            >
              <FilterChip count={searched.length} value={ALL}>
                All
              </FilterChip>
              {(Object.keys(AUDIT_KIND_LABELS) as AuditKind[]).map((k) => (
                <FilterChip count={counts[k]} key={k} value={k}>
                  {AUDIT_KIND_LABELS[k]}
                </FilterChip>
              ))}
            </FilterChips>
          </Reel>
          <InputGroup className="w-full sm:w-64" size="sm">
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
        </div>

        {days.length === 0 ? (
          <p className="rounded-xl border border-dashed px-4 py-8 text-center text-muted-foreground text-sm">
            No events match.
          </p>
        ) : null}

        {days.map((day) => (
          <div className="flex flex-col gap-2" key={day.label}>
            <h3 className="flex items-center justify-between px-1 text-muted-foreground text-xs">
              <span>{day.label}</span>
              <span className="tabular-nums">{day.events.length}</span>
            </h3>
            <ItemGroup className="rounded-xl border-border-muted bg-card">
              {day.events.map((event, index) => (
                <Fragment key={event.id}>
                  {index > 0 ? <ItemSeparator /> : null}
                  <Item
                    className="cursor-pointer touch-manipulation rounded-none text-start first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 active:bg-muted/50"
                    onClick={() => setSelected(event)}
                    render={<button type="button" />}
                  >
                    <ItemMedia>
                      <Avatar className="size-8">
                        <AvatarFallback className="text-xs">
                          {nameInitials(event.actor)}
                        </AvatarFallback>
                      </Avatar>
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="block font-normal">
                        <span className="font-medium">{event.actor}</span>{" "}
                        {event.action}{" "}
                        <span className="text-muted-foreground">
                          {event.target}
                        </span>
                      </ItemTitle>
                      <ItemDescription>
                        {AUDIT_KIND_LABELS[event.kind]}
                        {event.ip ? ` · IP ${event.ip}` : null}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="text-muted-foreground text-xs tabular-nums">
                      {clockTime(event.at)}
                    </ItemActions>
                  </Item>
                </Fragment>
              ))}
            </ItemGroup>
          </div>
        ))}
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
                          {/* `wrap-anywhere`: a changed URL or token has
                              nowhere to break, and the drawer clips. */}
                          <span className="wrap-anywhere min-w-0 text-muted-foreground line-through">
                            {c.before}
                          </span>
                          <ArrowRightIcon
                            aria-label="changed to"
                            className="size-3.5 shrink-0 text-muted-foreground"
                          />
                          <span className="wrap-anywhere min-w-0 font-medium">
                            {c.after}
                          </span>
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
