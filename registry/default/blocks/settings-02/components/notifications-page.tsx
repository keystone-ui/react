"use client";

import {
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  type NotificationSettings,
} from "@/components/mock-settings";
import {
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
} from "@/components/settings-parts";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CHANNEL_LABELS,
  type Channel,
  formatMinutes,
  type QuietHours,
  type Weekday,
} from "@/components/workspace-model";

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
