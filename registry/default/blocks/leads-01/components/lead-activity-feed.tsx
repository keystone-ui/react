"use client";

import {
  Phone as CallIcon,
  ChevronDownIcon,
  ListFilter as FilterIcon,
  Video as MeetingIcon,
  NotebookPen as NoteIcon,
  PlusIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  ACTIVITY_KINDS,
  type ActivityKind,
  activityFor,
  type LeadActivity,
  periodOf,
  TODAY,
} from "@/components/lead-activity";
import { GradientAvatar } from "@/components/lead-avatar";
import { CURRENT_USER, type Lead } from "@/components/mock-leads";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RelativeTime } from "@/components/ui/relative-time";
import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@/components/ui/timeline";

const LOG_OPTIONS = [
  { icon: NoteIcon, kind: "note", label: "Note", verb: "added a note" },
  { icon: CallIcon, kind: "call", label: "Call", verb: "logged a call" },
  {
    icon: MeetingIcon,
    kind: "meeting",
    label: "Meeting",
    verb: "logged a meeting",
  },
] as const;

interface ActivityFeedProps {
  /** Events made on this page, newest first, such as a stage change. */
  extra?: LeadActivity[];
  lead: Lead;
}

/**
 * The lead's activity: everything that happened on it, newest first, in
 * month groups. Filters narrow it by kind; Log activity adds a note, call or
 * meeting for today (kept for the session in this block). Key it by lead so
 * both reset when another lead opens.
 */
export function ActivityFeed({ extra = [], lead }: ActivityFeedProps) {
  const [hidden, setHidden] = useState<ReadonlySet<ActivityKind>>(new Set());
  const [logged, setLogged] = useState<LeadActivity[]>([]);
  const base = useMemo(() => activityFor(lead), [lead]);
  const all = [...logged, ...extra, ...base];
  const shown = all.filter((entry) => !hidden.has(entry.kind));

  const groups: { entries: LeadActivity[]; label: string }[] = [];
  for (const entry of shown) {
    const label = periodOf(entry.iso);
    const last = groups.at(-1);
    if (last?.label === label) {
      last.entries.push(entry);
    } else {
      groups.push({ entries: [entry], label });
    }
  }

  const toggle = (kind: ActivityKind, on: boolean) =>
    setHidden((current) => {
      const next = new Set(current);
      if (on) {
        next.delete(kind);
      } else {
        next.add(kind);
      }
      return next;
    });

  return (
    <section aria-label="Activity" className="flex flex-col gap-4">
      {/* Wraps: on a 320px phone the heading and both buttons are 27px
          wider than the column. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium text-sm">Activity</h3>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button size="sm" variant="outline" />}
            >
              <FilterIcon aria-hidden />
              Filters
              {hidden.size > 0 ? (
                <span className="text-muted-foreground tabular-nums">
                  {ACTIVITY_KINDS.length - hidden.size}/{ACTIVITY_KINDS.length}
                </span>
              ) : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Show</DropdownMenuLabel>
                {ACTIVITY_KINDS.map(({ kind, label }) => (
                  <DropdownMenuCheckboxItem
                    checked={!hidden.has(kind)}
                    closeOnClick={false}
                    key={kind}
                    onCheckedChange={(on) => toggle(kind, on)}
                  >
                    {label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
              {hidden.size > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setHidden(new Set())}>
                    Show everything
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button size="sm" variant="outline" />}
            >
              <PlusIcon aria-hidden />
              Log activity
              <ChevronDownIcon aria-hidden className="text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {LOG_OPTIONS.map(({ icon: Icon, kind, label, verb }) => (
                <DropdownMenuItem
                  key={kind}
                  onClick={() =>
                    setLogged((current) => [
                      {
                        actor: "You",
                        actorKind: "person",
                        id: `${lead.id}-logged-${current.length}`,
                        iso: TODAY.toISOString(),
                        kind,
                        verb,
                      },
                      ...current,
                    ])
                  }
                >
                  <Icon aria-hidden />
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-6 text-muted-foreground text-sm">
          No activity matches these filters.
          <Button
            onClick={() => setHidden(new Set())}
            size="sm"
            variant="outline"
          >
            Show everything
          </Button>
        </div>
      ) : (
        <Timeline aria-label="Activity">
          {groups.map((group) => (
            <TimelineGroup key={group.label} label={group.label}>
              {group.entries.map((entry) => (
                <TimelineItem key={entry.id}>
                  <TimelineMarker>
                    <GradientAvatar
                      shape={
                        entry.actorKind === "company" ? "square" : "circle"
                      }
                      seed={entry.actor === "You" ? CURRENT_USER : entry.actor}
                      size="sm"
                    />
                  </TimelineMarker>
                  <TimelineContent>
                    {entry.actor} <TimelineAction>{entry.verb}</TimelineAction>
                    {entry.object ? <> {entry.object}</> : null}
                    {entry.detail ? (
                      <TimelineAction> · {entry.detail}</TimelineAction>
                    ) : null}
                  </TimelineContent>
                  {/* The demo's data is pinned to one day, so the times
                      count from that day and stay put. */}
                  <TimelineTime
                    render={
                      <RelativeTime date={entry.iso} live={false} now={TODAY} />
                    }
                  />
                </TimelineItem>
              ))}
            </TimelineGroup>
          ))}
        </Timeline>
      )}
    </section>
  );
}
