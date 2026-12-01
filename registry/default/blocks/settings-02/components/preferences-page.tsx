"use client";

import type { ReactNode } from "react";
import {
  type DateFormatPreference,
  type DensityPreference,
  formatDateExample,
  type LayoutPreference,
  type Preferences,
  type ThemePreference,
  timeZoneOffsetLabel,
  type WeekStartPreference,
} from "@/components/account-model";
import { DEMO_NOW, LANGUAGES, TIME_ZONES } from "@/components/mock-settings";
import {
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
} from "@/components/settings-parts";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const THEMES: { description: string; label: string; value: ThemePreference }[] =
  [
    { description: "Always light.", label: "Light", value: "light" },
    { description: "Always dark.", label: "Dark", value: "dark" },
    {
      description: "Follows your device.",
      label: "System",
      value: "system",
    },
  ];

const DENSITIES: {
  description: string;
  label: string;
  value: DensityPreference;
}[] = [
  {
    description: "More room around rows and controls.",
    label: "Comfortable",
    value: "comfortable",
  },
  {
    description: "Fits more rows on screen.",
    label: "Compact",
    value: "compact",
  },
];

const LAYOUTS: {
  description: string;
  label: string;
  value: LayoutPreference;
}[] = [
  {
    description: "The page floats on a rounded panel beside the sidebar.",
    label: "Modern",
    value: "modern",
  },
  {
    description: "The page runs edge to edge. Phones always use this.",
    label: "Classic",
    value: "classic",
  },
];

const DATE_FORMATS: DateFormatPreference[] = ["dmy", "mdy", "ymd"];

const WEEK_STARTS: Record<WeekStartPreference, string> = {
  monday: "Monday",
  saturday: "Saturday",
  sunday: "Sunday",
};

/**
 * Preferences apply the moment you change them, so this page has no Save
 * button. Wire `update` to wherever your app keeps them: a theme provider for
 * `theme`, the density stylesheet for `density`, your i18n setup for the rest.
 */
export function PreferencesPage({
  description,
  onChange,
  prefs,
}: {
  description: string;
  onChange: (prefs: Preferences) => void;
  prefs: Preferences;
}) {
  const update = <K extends keyof Preferences>(key: K, value: Preferences[K]) =>
    onChange({ ...prefs, [key]: value });

  const dateFormats = Object.fromEntries(
    DATE_FORMATS.map((f) => [f, formatDateExample(f, DEMO_NOW)])
  );
  const timeZones = Object.fromEntries(
    Object.entries(TIME_ZONES).map(([zone, city]) => [
      zone,
      `${city} (${timeZoneOffsetLabel(zone, DEMO_NOW)})`,
    ])
  );

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Preferences" />

      <SettingsSection
        description="Only you see these. They follow you to every device."
        title="Appearance"
      >
        <SettingsRow
          description="System matches your device and switches with it."
          id="preferences-theme"
          label="Theme"
          stacked
        >
          <RadioGroup
            aria-labelledby={settingsLabelId("preferences-theme")}
            className="grid grid-cols-3 gap-3 sm:flex sm:flex-wrap"
            onValueChange={(value) => update("theme", value as ThemePreference)}
            value={prefs.theme}
          >
            {THEMES.map((theme) => (
              <ChoiceCard
                id={`preferences-theme-${theme.value}`}
                key={theme.value}
                label={theme.label}
                preview={<ThemeThumbnail theme={theme.value} />}
                value={theme.value}
              />
            ))}
          </RadioGroup>
        </SettingsRow>
        <SettingsRow
          description="Compact shows more rows at once by tightening the space around them."
          id="preferences-density"
          label="Density"
          stacked
        >
          <RadioGroup
            aria-labelledby={settingsLabelId("preferences-density")}
            className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap"
            onValueChange={(value) =>
              update("density", value as DensityPreference)
            }
            value={prefs.density}
          >
            {DENSITIES.map((density) => (
              <ChoiceCard
                id={`preferences-density-${density.value}`}
                key={density.value}
                label={density.label}
                preview={<DensityThumbnail density={density.value} />}
                value={density.value}
              />
            ))}
          </RadioGroup>
        </SettingsRow>
        <SettingsRow
          description="Modern sets the page on an inset panel next to the sidebar; Classic runs it to the edges. Phones always get Classic."
          id="preferences-layout"
          label="Layout style"
          stacked
        >
          <RadioGroup
            aria-labelledby={settingsLabelId("preferences-layout")}
            className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap"
            onValueChange={(value) =>
              update("layout", value as LayoutPreference)
            }
            value={prefs.layout}
          >
            {LAYOUTS.map((layout) => (
              <ChoiceCard
                id={`preferences-layout-${layout.value}`}
                key={layout.value}
                label={layout.label}
                preview={<LayoutThumbnail layout={layout.value} />}
                value={layout.value}
              />
            ))}
          </RadioGroup>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        description="How dates, times and the calendar read for you."
        title="Language and region"
      >
        <SettingsRow
          htmlFor="preferences-language-input"
          id="preferences-language"
          label="Language"
        >
          <Select
            items={LANGUAGES}
            onValueChange={(value) => update("language", String(value))}
            value={prefs.language}
          >
            <SelectTrigger
              className="w-full"
              id="preferences-language-input"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(LANGUAGES).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          description="Used for reminders, due dates and your working hours."
          htmlFor="preferences-time-zone-input"
          id="preferences-time-zone"
          label="Time zone"
        >
          <Select
            items={timeZones}
            onValueChange={(value) => update("timeZone", String(value))}
            value={prefs.timeZone}
          >
            <SelectTrigger
              className="w-full"
              id="preferences-time-zone-input"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(timeZones).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          htmlFor="preferences-date-format-input"
          id="preferences-date-format"
          label="Date format"
        >
          <Select
            items={dateFormats}
            onValueChange={(value) =>
              update("dateFormat", value as DateFormatPreference)
            }
            value={prefs.dateFormat}
          >
            <SelectTrigger
              className="w-full"
              id="preferences-date-format-input"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(dateFormats).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  <span className="tabular-nums">{label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          htmlFor="preferences-week-start-input"
          id="preferences-week-start"
          label="First day of the week"
        >
          <Select
            items={WEEK_STARTS}
            onValueChange={(value) =>
              update("weekStart", value as WeekStartPreference)
            }
            value={prefs.weekStart}
          >
            <SelectTrigger
              className="w-full"
              id="preferences-week-start-input"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(WEEK_STARTS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Accessibility">
        <SettingsRow
          description="Turns off transitions and animations, whatever your device is set to."
          htmlFor="preferences-reduce-motion-input"
          id="preferences-reduce-motion"
          label="Reduce motion"
        >
          <Switch
            checked={prefs.reduceMotion}
            className="@md/field-group:self-end"
            id="preferences-reduce-motion-input"
            onCheckedChange={(checked) => update("reduceMotion", checked)}
          />
        </SettingsRow>
        <SettingsRow
          description="Shows the keyboard shortcut beside menu items and buttons."
          htmlFor="preferences-shortcut-hints-input"
          id="preferences-shortcut-hints"
          label="Shortcut hints"
        >
          <Switch
            checked={prefs.shortcutHints}
            className="@md/field-group:self-end"
            id="preferences-shortcut-hints-input"
            onCheckedChange={(checked) => update("shortcutHints", checked)}
          />
        </SettingsRow>
      </SettingsSection>
    </div>
  );
}

/** A radio drawn as a card: a small picture of the choice, then its name. */
/**
 * A radio drawn as a compact tile: a picture of the choice with its name
 * underneath. The chosen tile takes a foreground ring, neutral like the
 * rest of the selection states, and keyboard focus draws the outline. The
 * radio itself stays in the page for screen readers and arrow keys.
 */
function ChoiceCard({
  id,
  label,
  preview,
  value,
}: {
  id: string;
  label: string;
  preview: ReactNode;
  value: string;
}) {
  return (
    <label
      className="group/choice flex w-full min-w-0 cursor-pointer flex-col items-center gap-2 sm:w-40"
      htmlFor={id}
    >
      <span
        aria-hidden
        className={cn(
          "block w-full rounded-lg bg-muted/40 p-1.5 ring-1 ring-border-muted",
          "transition-[box-shadow,outline-color] duration-(--duration-fast) ease-(--ease-ks-out)",
          "outline-2 outline-transparent outline-offset-2",
          "group-hover/choice:ring-border",
          "group-has-[[data-checked]]/choice:ring-2 group-has-[[data-checked]]/choice:ring-foreground",
          "group-has-focus-visible/choice:outline-ring/50"
        )}
      >
        {preview}
      </span>
      <span className="text-muted-foreground text-sm group-has-[[data-checked]]/choice:font-medium group-has-[[data-checked]]/choice:text-foreground">
        {label}
      </span>
      <RadioGroupItem className="sr-only" id={id} value={value} />
    </label>
  );
}

/**
 * A miniature window in each theme. The colours are neutrals on purpose: the
 * picture shows light and dark whatever theme the page itself is in.
 */
function ThemeThumbnail({ theme }: { theme: ThemePreference }) {
  if (theme === "system") {
    return (
      <div className="grid h-16 grid-cols-2 overflow-hidden rounded-md border">
        <MiniWindow className="rounded-none border-0" tone="light" />
        <MiniWindow className="rounded-none border-0" tone="dark" />
      </div>
    );
  }
  return <MiniWindow className="h-16" tone={theme} />;
}

function MiniWindow({
  className,
  tone,
}: {
  className?: string;
  tone: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex gap-1.5 rounded-md border p-1.5",
        dark ? "border-zinc-700 bg-zinc-900" : "border-zinc-200 bg-white",
        className
      )}
    >
      <div
        className={cn("w-1/4 rounded-sm", dark ? "bg-zinc-800" : "bg-zinc-100")}
      />
      <div className="flex flex-1 flex-col gap-1">
        <div
          className={cn(
            "h-1.5 w-2/3 rounded-full",
            dark ? "bg-zinc-600" : "bg-zinc-300"
          )}
        />
        <div
          className={cn(
            "h-1.5 w-1/2 rounded-full",
            dark ? "bg-zinc-700" : "bg-zinc-200"
          )}
        />
        <div
          className={cn(
            "mt-auto h-3 w-1/3 rounded-sm",
            dark ? "bg-zinc-200" : "bg-zinc-800"
          )}
        />
      </div>
    </div>
  );
}

/** A sidebar and a page: inset on a rounded panel, or flush to the edges. */
function LayoutThumbnail({ layout }: { layout: LayoutPreference }) {
  const modern = layout === "modern";
  return (
    <div className="flex h-16 gap-1.5 overflow-hidden rounded-md border bg-muted/60 p-1">
      <div className="flex w-1/5 flex-col gap-1 ps-0.5 pt-1">
        {[60, 90, 75, 85].map((w) => (
          <div
            className="h-1 rounded-full bg-muted-foreground/30"
            key={w}
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
      <div
        className={cn(
          "flex flex-1 flex-col gap-1 bg-background p-1.5",
          modern ? "rounded-sm border" : "-my-1 -me-1 border-s"
        )}
      >
        <div className="h-1.5 w-1/3 rounded-full bg-muted-foreground/40" />
        {[90, 80, 85].map((w) => (
          <div
            className="h-1 rounded-full bg-muted-foreground/20"
            key={w}
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function DensityThumbnail({ density }: { density: DensityPreference }) {
  const rows = density === "compact" ? [70, 61, 52, 43, 34] : [70, 61, 52];
  return (
    <div
      className={cn(
        "flex h-16 flex-col justify-center rounded-md border bg-background px-2",
        density === "compact" ? "gap-1" : "gap-2.5"
      )}
    >
      {rows.map((width) => (
        <div className="flex items-center gap-1.5" key={width}>
          <div className="size-1.5 rounded-full bg-muted-foreground/40" />
          <div
            className="h-1.5 rounded-full bg-muted-foreground/25"
            style={{ width: `${width}%` }}
          />
        </div>
      ))}
    </div>
  );
}
