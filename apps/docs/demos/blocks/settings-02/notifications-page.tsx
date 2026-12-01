"use client";

import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import { Field, FieldLabel } from "@keystoneui/react/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import { Switch } from "@keystoneui/react/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import {
  BellOff as BellOffIcon,
  Hash as HashIcon,
  SlidersHorizontal as SlidersHorizontalIcon,
} from "lucide-react";
import { useState } from "react";

import {
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  type NotificationSettings,
} from "./mock-settings";
import {
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
  settingsRowId,
} from "./settings-parts";
import {
  CHANNEL_LABELS,
  type Channel,
  formatMinutes,
  type QuietHours,
  SLACK_PRESETS,
  SLACK_UPDATES,
  slackPresetFor,
  type Weekday,
} from "./workspace-model";

const CHANNELS: Channel[] = ["inApp", "email", "push"];

/** Every half hour, as "minutes after midnight" → "HH:MM". */
const TIMES: Record<string, string> = Object.fromEntries(
  Array.from({ length: 48 }, (_, i) => [String(i * 30), formatMinutes(i * 30)])
);

const SUMMARY_TIMES: Record<string, string> = Object.fromEntries(
  [360, 420, 480, 540, 600].map((m) => [String(m), formatMinutes(m)])
);

/** Monday first, as most of the world's calendars start. */
const WEEKDAYS: { day: Weekday; label: string; short: string }[] = [
  { day: 1, label: "Monday", short: "M" },
  { day: 2, label: "Tuesday", short: "T" },
  { day: 3, label: "Wednesday", short: "W" },
  { day: 4, label: "Thursday", short: "T" },
  { day: 5, label: "Friday", short: "F" },
  { day: 6, label: "Saturday", short: "S" },
  { day: 0, label: "Sunday", short: "S" },
];

/** A plain sentence for the window, read back under the controls. */
function quietHoursSentence(quiet: QuietHours): string {
  if (!quiet.enabled) {
    return "Notifications arrive as they happen.";
  }
  if (quiet.days.length === 0) {
    return "Pick at least one day.";
  }
  const overnight = quiet.until < quiet.from;
  const days =
    quiet.days.length === 7
      ? "every day"
      : WEEKDAYS.filter((d) => quiet.days.includes(d.day))
          .map((d) => d.label)
          .join(", ");
  return `Held from ${formatMinutes(quiet.from)} to ${formatMinutes(quiet.until)}${
    overnight ? " the next morning" : ""
  }, on ${days}. Security alerts always come through.`;
}

/**
 * Changes apply the moment you make them, like Preferences. The matrix is a
 * table of checkboxes: one row per kind of event, one column per channel.
 */
export function NotificationsPage({
  description,
  onChange,
  settings,
}: {
  description: string;
  onChange: (settings: NotificationSettings) => void;
  settings: NotificationSettings;
}) {
  const quiet = settings.quietHours;
  const setQuiet = (next: Partial<QuietHours>) =>
    onChange({ ...settings, quietHours: { ...quiet, ...next } });
  const sameTimes = quiet.enabled && quiet.from === quiet.until;

  const toggle = (event: NotificationEvent, channel: Channel, on: boolean) => {
    const current = settings.channels[event];
    const next = on
      ? CHANNELS.filter((c) => c === channel || current.includes(c))
      : current.filter((c) => c !== channel);
    onChange({
      ...settings,
      channels: { ...settings.channels, [event]: next },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Notifications" />

      <SettingsSection
        description="Choose where each kind of notification reaches you."
        settingId="notifications-channels"
        title="Where notifications go"
      >
        <Table size="lg">
          <TableHeader>
            <TableRow>
              <TableHead>Notify me about</TableHead>
              {CHANNELS.map((channel) => (
                <TableHead className="w-12 text-center sm:w-16" key={channel}>
                  {CHANNEL_LABELS[channel]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {NOTIFICATION_EVENTS.map((event) => (
              <TableRow key={event.id}>
                <TableCell className="whitespace-normal">
                  <p className="font-medium">{event.label}</p>
                  <p className="text-muted-foreground text-xs">
                    {event.description}
                    {event.locked ? " Email is always on." : null}
                  </p>
                </TableCell>
                {CHANNELS.map((channel) => {
                  const locked = event.locked?.includes(channel) ?? false;
                  return (
                    <TableCell className="text-center" key={channel}>
                      <Checkbox
                        aria-label={`${CHANNEL_LABELS[channel]}: ${event.label}`}
                        checked={
                          locked ||
                          settings.channels[event.id].includes(channel)
                        }
                        disabled={locked}
                        onCheckedChange={(checked) =>
                          toggle(event.id, channel, checked)
                        }
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SettingsSection>

      <SlackCard
        onChange={(slack) => onChange({ ...settings, slack })}
        slack={settings.slack}
      />

      <SettingsSection
        description="One email with what you missed, instead of one per event."
        title="Summaries"
      >
        <SettingsRow
          description="Sent on working days, in your time zone."
          htmlFor="notifications-summary-input"
          id="notifications-summary"
          label="Daily summary"
        >
          <div className="flex items-center gap-3">
            <Switch
              checked={settings.summary}
              id="notifications-summary-input"
              onCheckedChange={(summary) => onChange({ ...settings, summary })}
            />
            <Select
              disabled={!settings.summary}
              items={SUMMARY_TIMES}
              onValueChange={(value) =>
                onChange({ ...settings, summaryAt: Number(value) })
              }
              value={String(settings.summaryAt)}
            >
              <SelectTrigger
                aria-label="Summary time"
                className="flex-1"
                size="sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SUMMARY_TIMES).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    <span className="tabular-nums">{label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        description="Hold notifications outside your working hours."
        title="Quiet hours"
      >
        <SettingsRow
          description={quietHoursSentence(quiet)}
          error={sameTimes ? "Pick a start and an end that differ." : undefined}
          id="notifications-quiet-hours"
          label="Quiet hours"
          stacked
        >
          <div className="flex flex-wrap items-center gap-3">
            <Switch
              aria-label="Quiet hours"
              checked={quiet.enabled}
              onCheckedChange={(enabled) => setQuiet({ enabled })}
            />
            <TimeSelect
              disabled={!quiet.enabled}
              label="From"
              onChange={(from) => setQuiet({ from })}
              value={quiet.from}
            />
            <TimeSelect
              disabled={!quiet.enabled}
              label="Until"
              onChange={(until) => setQuiet({ until })}
              value={quiet.until}
            />
          </div>
          <ToggleGroup
            aria-labelledby={settingsLabelId("notifications-quiet-hours")}
            disabled={!quiet.enabled}
            multiple
            onValueChange={(value) =>
              setQuiet({ days: value.map(Number) as Weekday[] })
            }
            size="sm"
            spacing={1}
            value={quiet.days.map(String)}
            variant="outline"
          >
            {WEEKDAYS.map((d) => (
              <ToggleGroupItem
                aria-label={d.label}
                className="w-(--ks-control-sm,2rem)"
                key={d.day}
                value={String(d.day)}
              >
                {d.short}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}

function TimeSelect({
  disabled,
  label,
  onChange,
  value,
}: {
  disabled: boolean;
  label: string;
  onChange: (minutes: number) => void;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted-foreground text-sm">{label}</span>
      <Select
        disabled={disabled}
        items={TIMES}
        onValueChange={(next) => onChange(Number(next))}
        value={String(value)}
      >
        <SelectTrigger aria-label={label} className="w-24" size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(TIMES).map(([minutes, text]) => (
            <SelectItem key={minutes} value={minutes}>
              <span className="tabular-nums">{text}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * One channel, its own card: what it is and what it sends on the left, a
 * preset and the exact list on the right. Editing the list by hand turns the
 * preset to Custom; picking a preset rewrites the list.
 */
function SlackCard({
  onChange,
  slack,
}: {
  onChange: (slack: NotificationSettings["slack"]) => void;
  slack: NotificationSettings["slack"];
}) {
  const [tested, setTested] = useState(false);
  const preset = slack.enabled ? slackPresetFor(slack.updates) : "off";
  const presetItems: Record<string, string> = {
    ...Object.fromEntries(
      Object.entries(SLACK_PRESETS).map(([id, p]) => [id, p.label])
    ),
    custom: "Custom",
    off: "Off",
  };
  let status = "Off. Nothing is posted to Slack.";
  if (tested) {
    status = `Test sent to ${slack.channel}.`;
  } else if (slack.enabled) {
    status = `${presetItems[preset]} · ${slack.updates.length} of ${SLACK_UPDATES.length} update types to ${slack.channel}`;
  }

  return (
    <div
      className="flex scroll-mt-6 flex-col gap-3 rounded-xl bg-card p-(--card-spacing,1.5rem) outline-2 outline-transparent outline-offset-4 ring-1 ring-border-muted transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60 sm:flex-row sm:items-center"
      id={settingsRowId("notifications-slack")}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-background">
          <HashIcon className="size-5 text-muted-foreground" />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-sm">Slack</p>
            <Button
              disabled={!slack.enabled}
              onClick={() => setTested(true)}
              size="xs"
              variant="outline"
            >
              Send test notification
            </Button>
          </div>
          <p aria-live="polite" className="text-muted-foreground text-sm">
            {status}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Popover>
          <PopoverTrigger
            disabled={!slack.enabled}
            render={
              <Button
                aria-label="Choose Slack updates"
                size="icon-sm"
                variant="outline"
              />
            }
          >
            <SlidersHorizontalIcon />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-2 font-medium text-sm">
                Post to {slack.channel}
              </legend>
              {SLACK_UPDATES.map((u) => (
                <Field key={u.id} orientation="horizontal">
                  <Checkbox
                    checked={slack.updates.includes(u.id)}
                    id={`slack-update-${u.id}`}
                    onCheckedChange={(checked) =>
                      onChange({
                        ...slack,
                        updates: SLACK_UPDATES.map((x) => x.id).filter((id) =>
                          id === u.id ? checked : slack.updates.includes(id)
                        ),
                      })
                    }
                  />
                  <FieldLabel htmlFor={`slack-update-${u.id}`}>
                    {u.label}
                  </FieldLabel>
                </Field>
              ))}
            </fieldset>
          </PopoverContent>
        </Popover>
        <Select
          items={presetItems}
          onValueChange={(value) => {
            setTested(false);
            if (value === "off") {
              onChange({ ...slack, enabled: false });
            } else if (value === "custom") {
              onChange({ ...slack, enabled: true });
            } else {
              const p = SLACK_PRESETS[value as keyof typeof SLACK_PRESETS];
              onChange({ ...slack, enabled: true, updates: [...p.updates] });
            }
          }}
          value={preset}
        >
          <SelectTrigger aria-label="Slack preset" className="w-40" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" className="w-64">
            {Object.entries(SLACK_PRESETS).map(([id, p]) => (
              <SelectItem className="h-auto py-1.5" key={id} value={id}>
                <span className="flex flex-col">
                  <span>{p.label}</span>
                  <span className="text-muted-foreground text-xs">
                    {p.description}
                  </span>
                </span>
              </SelectItem>
            ))}
            <SelectItem className="h-auto py-1.5" value="custom">
              <span className="flex flex-col">
                <span>Custom</span>
                <span className="text-muted-foreground text-xs">
                  Pick the updates yourself
                </span>
              </span>
            </SelectItem>
            <SelectSeparator />
            <SelectItem value="off">
              <BellOffIcon />
              Turn off Slack
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
