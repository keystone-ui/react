"use client";

import {
  Archive,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Bug,
  Building2,
  Calendar,
  Camera,
  ChartColumn,
  ChartPie,
  CircleCheck,
  CircleDollarSign,
  Clock,
  Cloud,
  Code,
  Coffee,
  Crown,
  Database,
  FileText,
  Flag,
  Flame,
  Folder,
  Gem,
  Gift,
  Globe,
  Handshake,
  Heart,
  Hourglass,
  House,
  Inbox,
  Key,
  Layers,
  Leaf,
  Lightbulb,
  Link,
  Lock,
  type LucideIcon,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Moon,
  Music,
  Package,
  Palette,
  Phone,
  Plane,
  Puzzle,
  Rocket,
  Search as SearchIcon,
  Settings,
  Shield,
  ShoppingCart,
  Shuffle as ShuffleIcon,
  Sparkles,
  Star,
  Sun,
  Tag,
  Target,
  TrendingUp,
  Trophy,
  Truck,
  User,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useId, useState } from "react";
import { Button } from "./button";
import {
  type Emoji,
  EmojiPicker,
  EmojiPickerContent,
  type EmojiPickerProps,
  EmojiPickerSearch,
} from "./emoji-picker";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import { cn, mergeClassName } from "./utils";

/**
 * An icon for a page, a project or a saved view, as Notion and Linear pick
 * one: an emoji, or a line icon in a color. The choice is one string, so it
 * stores and syncs like any other field:
 *
 * - an emoji: the emoji itself, `"🚀"`
 * - an icon: its name and color, `"rocket blue"`
 * - nothing: `null`
 *
 * Draw a stored value with `IconPickerValue`.
 */

// =============================================================================
// Icons and colors
// =============================================================================

/** The icons the Icons tab offers by default, by name. */
export const ICON_PICKER_ICONS: Record<string, LucideIcon> = {
  rocket: Rocket,
  star: Star,
  heart: Heart,
  flag: Flag,
  zap: Zap,
  target: Target,
  trophy: Trophy,
  crown: Crown,
  gem: Gem,
  sparkles: Sparkles,
  flame: Flame,
  lightbulb: Lightbulb,
  briefcase: Briefcase,
  building: Building2,
  handshake: Handshake,
  dollar: CircleDollarSign,
  "trending-up": TrendingUp,
  "chart-column": ChartColumn,
  "chart-pie": ChartPie,
  megaphone: Megaphone,
  users: Users,
  user: User,
  mail: Mail,
  phone: Phone,
  "message-circle": MessageCircle,
  bell: Bell,
  inbox: Inbox,
  calendar: Calendar,
  clock: Clock,
  hourglass: Hourglass,
  "circle-check": CircleCheck,
  bookmark: Bookmark,
  tag: Tag,
  folder: Folder,
  "file-text": FileText,
  archive: Archive,
  "book-open": BookOpen,
  layers: Layers,
  package: Package,
  truck: Truck,
  "shopping-cart": ShoppingCart,
  gift: Gift,
  house: House,
  globe: Globe,
  "map-pin": MapPin,
  plane: Plane,
  link: Link,
  lock: Lock,
  key: Key,
  shield: Shield,
  settings: Settings,
  wrench: Wrench,
  code: Code,
  database: Database,
  cloud: Cloud,
  bug: Bug,
  puzzle: Puzzle,
  palette: Palette,
  camera: Camera,
  music: Music,
  coffee: Coffee,
  leaf: Leaf,
  sun: Sun,
  moon: Moon,
};

/**
 * The icon colors. Each is a theme token, so an icon follows the theme and
 * keeps the contrast the token is tested for: green and amber are the
 * `-text` steps, which read as text on a surface.
 */
export const ICON_PICKER_COLORS = [
  "default",
  "gray",
  "blue",
  "green",
  "amber",
  "red",
] as const;
export type IconPickerColor = (typeof ICON_PICKER_COLORS)[number];

const COLOR_NAMES: Record<IconPickerColor, string> = {
  amber: "Amber",
  blue: "Blue",
  default: "Default",
  green: "Green",
  gray: "Gray",
  red: "Red",
};

const COLOR_TEXT: Record<IconPickerColor, string> = {
  amber: "text-(--warning-text,var(--warning))",
  blue: "text-info",
  default: "text-foreground",
  green: "text-(--success-text,var(--success))",
  gray: "text-muted-foreground",
  red: "text-destructive",
};

const COLOR_FILL: Record<IconPickerColor, string> = {
  amber: "bg-(--warning-text,var(--warning))",
  blue: "bg-info",
  default: "bg-foreground",
  green: "bg-(--success-text,var(--success))",
  gray: "bg-muted-foreground",
  red: "bg-destructive",
};

const isColor = (value: string | undefined): value is IconPickerColor =>
  (ICON_PICKER_COLORS as readonly string[]).includes(value ?? "");

export type IconPickerParsed =
  | { color: IconPickerColor; name: string; type: "icon" }
  | { emoji: string; type: "emoji" };

/** Reads a stored value: an icon and its color, an emoji, or nothing. */
export function parseIconPickerValue(
  value: string | null | undefined,
  icons: Record<string, LucideIcon> = ICON_PICKER_ICONS
): IconPickerParsed | null {
  const text = value?.trim();
  if (!text) {
    return null;
  }
  const [name, color] = text.split(" ");
  // Own keys only: `"constructor" in icons` is true through the prototype.
  if (name && Object.hasOwn(icons, name)) {
    return { color: isColor(color) ? color : "default", name, type: "icon" };
  }
  return { emoji: text, type: "emoji" };
}

// A pictograph, a flag's regional indicators or a keycap's combining mark.
const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;
const SPACE_RE = /\s/;
const graphemes =
  typeof Intl === "object" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** One emoji, skin tones and zero-width joins included: "👩🏽‍💻", "🇫🇷". */
function isOneEmoji(text: string) {
  if (!EMOJI_RE.test(text)) {
    return false;
  }
  if (graphemes) {
    const segments = graphemes.segment(text)[Symbol.iterator]();
    segments.next();
    return Boolean(segments.next().done);
  }
  return !SPACE_RE.test(text);
}

// =============================================================================
// IconPickerValue
// =============================================================================
export interface IconPickerValueProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  /** Shown when there is no icon. */
  fallback?: React.ReactNode;
  icons?: Record<string, LucideIcon>;
  value: string | null | undefined;
}

/**
 * Draws a stored icon: the emoji, or the icon in its color. Size it with
 * `className` (`size-4` by default). Decorative: put the name beside it.
 */
function IconPickerValue({
  className,
  fallback = null,
  icons = ICON_PICKER_ICONS,
  value,
  ...props
}: IconPickerValueProps) {
  const parsed = parseIconPickerValue(value, icons);
  // A stored icon the set no longer has (renamed, or dropped from a custom
  // set) reads as an "emoji" too; drawing "rocket-launch red" in a 16px box
  // spilled over its neighbours, so anything but one emoji is no icon.
  if (!parsed || (parsed.type === "emoji" && !isOneEmoji(parsed.emoji))) {
    return fallback;
  }
  if (parsed.type === "emoji") {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center text-[1em] leading-none",
          className
        )}
        data-slot="icon-picker-value"
        {...props}
      >
        {parsed.emoji}
      </span>
    );
  }
  const Icon = icons[parsed.name] as LucideIcon;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center",
        COLOR_TEXT[parsed.color],
        className
      )}
      data-slot="icon-picker-value"
      {...props}
    >
      <Icon className="size-full" />
    </span>
  );
}

// =============================================================================
// Recent icons
// =============================================================================
const RECENT_LIMIT = 8;

function readRecent(key: string | null, icons: Record<string, LucideIcon>) {
  if (!key) {
    return [];
  }
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(list)
      ? list
          .filter((name): name is string => typeof name === "string")
          .filter((name) => Object.hasOwn(icons, name))
          .slice(0, RECENT_LIMIT)
      : [];
  } catch {
    // Storage blocked or unreadable: no recent icons.
    return [];
  }
}

function writeRecent(key: string | null, list: string[]) {
  if (!key) {
    return;
  }
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage blocked: the list lives for this session only.
  }
}

// =============================================================================
// IconPicker
// =============================================================================
// Eleven 28px cells, edge to edge, fill the picker's 320px, as the emoji do.
const COLUMNS = 11;

/**
 * What changed the value. A picker in a popover usually closes on a pick
 * (`"icon"`, `"emoji"`, `"remove"`) and stays open for `"color"` and
 * `"shuffle"`, which recolor or swap the current icon while you look.
 */
export type IconPickerChangeReason =
  | "icon"
  | "emoji"
  | "color"
  | "shuffle"
  | "remove";

export interface IconPickerProps
  extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  /** Passed to the Emoji tab's EmojiPicker: `emojibaseUrl`, `locale`… */
  emojiPickerProps?: Omit<EmojiPickerProps, "children" | "onEmojiSelect">;
  /** The icons the Icons tab offers. */
  icons?: Record<string, LucideIcon>;
  /**
   * Called with the new value, or `null` from Remove, and what changed it.
   */
  onValueChange: (value: string | null, reason: IconPickerChangeReason) => void;
  /**
   * Where the recently picked icons are kept in localStorage, or `null` to
   * keep none.
   * @default "keystone:recent-icons"
   */
  recentKey?: string | null;
  /** The current value: an emoji, `"name color"`, or `null`. */
  value: string | null;
}

function IconPicker({
  className,
  emojiPickerProps,
  icons = ICON_PICKER_ICONS,
  onValueChange,
  recentKey = "keystone:recent-icons",
  value,
  ...props
}: IconPickerProps) {
  const current = parseIconPickerValue(value, icons);
  const [tab, setTab] = useState(current?.type === "icon" ? "icons" : "emoji");
  const changeTab = useCallback((next: unknown) => setTab(String(next)), []);
  const remove = useCallback(
    () => onValueChange(null, "remove"),
    [onValueChange]
  );
  const pickEmoji = useCallback(
    (emoji: Emoji) => onValueChange(emoji.emoji, "emoji"),
    [onValueChange]
  );
  return (
    <Tabs
      className={mergeClassName(
        // Painted, so it takes its container's corners: inside a Popover
        // a square fill would cover the popover's rounding and ring.
        "flex w-80 max-w-full flex-col gap-0 overflow-hidden rounded-[inherit] bg-popover text-popover-foreground",
        className
      )}
      data-slot="icon-picker"
      onValueChange={changeTab}
      value={tab}
      {...props}
    >
      {/* flex-wrap: at 200% text Remove drops under the tabs instead of
          running past the picker's edge. */}
      <div className="flex flex-wrap items-center gap-1 border-b px-3">
        <TabsList
          // Two short labels: 16px apart rather than the line tabs' 24px.
          className="group-data-[orientation=horizontal]/tabs:not-data-[morphing]:gap-4"
          variant="line"
        >
          <TabsTrigger value="emoji">Emoji</TabsTrigger>
          <TabsTrigger value="icons">Icons</TabsTrigger>
        </TabsList>
        {current ? (
          <Button
            className="ms-auto text-muted-foreground"
            onClick={remove}
            size="xs"
            variant="ghost"
          >
            Remove
          </Button>
        ) : null}
      </div>
      <TabsContent value="emoji">
        {/* Eleven 28px columns fill the picker's 320px, and the picker
            takes the surface it sits on rather than painting its own. */}
        <EmojiPicker
          columns={11}
          {...emojiPickerProps}
          className={cn(
            "h-72 w-full bg-transparent",
            emojiPickerProps?.className
          )}
          onEmojiSelect={pickEmoji}
        >
          <EmojiPickerSearch autoFocus />
          <EmojiPickerContent />
        </EmojiPicker>
      </TabsContent>
      <TabsContent value="icons">
        <IconsPanel
          current={current?.type === "icon" ? current : null}
          icons={icons}
          onValueChange={onValueChange}
          recentKey={recentKey}
        />
      </TabsContent>
    </Tabs>
  );
}

const ARROW_STEPS: Record<string, number> = {
  ArrowDown: COLUMNS,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -COLUMNS,
};

/**
 * Moves focus between cells with the arrow keys. Left and right stay in the
 * cell's own grid; up and down cross from Recent to the full grid and back,
 * keeping the column.
 */
function moveInGrid(event: React.KeyboardEvent<HTMLElement>) {
  const step = ARROW_STEPS[event.key];
  const target = event.target as HTMLElement;
  const grid = target.closest("[data-slot=icon-picker-grid]");
  if (step === undefined || !grid) {
    return;
  }
  const cellsOf = (element: Element) => [
    ...element.querySelectorAll<HTMLButtonElement>(
      "[data-slot=icon-picker-icon]"
    ),
  ];
  const cells = cellsOf(grid);
  const index = cells.indexOf(target as HTMLButtonElement);
  // In right-to-left text, left and right swap.
  const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
  const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
  let next: HTMLButtonElement | undefined =
    cells[index + (rtl && sideways ? -step : step)];
  if (!(next || sideways)) {
    const grids = [
      ...event.currentTarget.querySelectorAll("[data-slot=icon-picker-grid]"),
    ];
    const neighbour = grids[grids.indexOf(grid) + (step > 0 ? 1 : -1)];
    if (neighbour) {
      const column = index % COLUMNS;
      const others = cellsOf(neighbour);
      const lastRow = Math.floor((others.length - 1) / COLUMNS) * COLUMNS;
      const at = step > 0 ? column : lastRow + column;
      next = others[Math.min(at, others.length - 1)];
    }
  }
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

/**
 * 28px circles with a 16px icon, the color swatches' shape. A clear
 * 1px border insets the fill, so neighbouring fills keep a 2px gap while the
 * cells stay edge to edge. The fill is the icon's own color
 * at low strength, so a green icon sits on a green tint when it is hovered or
 * picked. The fill changes at once, as the emoji grid's does: a fade trails
 * a tint behind the pointer as it sweeps across the grid.
 *
 * A cell fills its column, which is 28px at most and narrower when the
 * picker is (a popover on a phone, a sidebar): the grid keeps its eleven
 * columns, which the arrow keys count on.
 *
 * Touch: a press shows the hover tint (`active:`) in place of the browser's
 * tap highlight, and fires without the double-tap-zoom wait.
 */
const CELL =
  "flex aspect-square w-full cursor-pointer touch-manipulation items-center justify-center rounded-full border border-transparent bg-clip-padding outline-none [-webkit-tap-highlight-color:transparent] hover:bg-current/15 focus-visible:bg-current/15 focus-visible:ring-2 focus-visible:ring-ring/50 active:bg-current/15 aria-pressed:bg-current/20";

function IconsPanel({
  current,
  icons,
  onValueChange,
  recentKey,
}: {
  current: Extract<IconPickerParsed, { type: "icon" }> | null;
  icons: Record<string, LucideIcon>;
  onValueChange: IconPickerProps["onValueChange"];
  recentKey: string | null;
}) {
  const [query, setQuery] = useState("");
  const [color, setColor] = useState<IconPickerColor>(
    current?.color ?? "default"
  );
  // Read after mount: the server has no localStorage, and the first render
  // has to match it.
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => setRecent(readRecent(recentKey, icons)), [recentKey, icons]);
  // One tab stop for the grid; the arrow keys move between cells.
  const [focused, setFocused] = useState<string | null>(null);
  const legend = useId();
  const [coloring, setColoring] = useState(false);

  const names = Object.keys(icons);
  const needle = query.trim().toLowerCase();
  const shown = names.filter((name) => !needle || name.includes(needle));
  const showRecent = !needle && recent.length > 0;

  const pick = useCallback(
    (name: string, tone: IconPickerColor, reason: IconPickerChangeReason) => {
      setRecent((list) => {
        const next = [name, ...list.filter((entry) => entry !== name)].slice(
          0,
          RECENT_LIMIT
        );
        writeRecent(recentKey, next);
        return next;
      });
      onValueChange(`${name} ${tone}`, reason);
    },
    [onValueChange, recentKey]
  );

  // The cells and swatches carry their name in a data attribute, so one
  // handler on their container serves them all.
  const onGridClick = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const name = (event.target as Element)
        .closest<HTMLElement>("[data-icon]")
        ?.getAttribute("data-icon");
      if (name) {
        pick(name, color, "icon");
      }
    },
    [pick, color]
  );
  const onGridFocus = useCallback((event: React.FocusEvent<HTMLElement>) => {
    const key = (event.target as Element).getAttribute("data-key");
    if (key) {
      setFocused(key);
    }
  }, []);
  const onSwatchClick = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const tone = (event.target as Element)
        .closest<HTMLElement>("[data-tone]")
        ?.getAttribute("data-tone");
      if (!isColor(tone ?? undefined)) {
        return;
      }
      const next = tone as IconPickerColor;
      setColor(next);
      setColoring(false);
      if (current) {
        pick(current.name, next, "color");
      }
    },
    [current, pick]
  );
  const onQuery = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.currentTarget.value);
    setFocused(null);
  }, []);
  const shuffle = useCallback(() => {
    const at = current ? names.indexOf(current.name) : 0;
    const next = names[(at * 7 + 5) % names.length];
    if (next) {
      pick(next, color, "shuffle");
    }
  }, [current, names, pick, color]);

  const firstKey = showRecent ? `recent:${recent[0]}` : `all:${shown[0]}`;
  const cell = (group: string) => (name: string) => {
    const Icon = icons[name] as LucideIcon;
    const key = `${group}:${name}`;
    return (
      <button
        aria-label={name.replaceAll("-", " ")}
        aria-pressed={current?.name === name}
        className={cn(CELL, COLOR_TEXT[color])}
        data-icon={name}
        data-key={key}
        data-slot="icon-picker-icon"
        key={key}
        tabIndex={(focused ?? firstKey) === key ? 0 : -1}
        type="button"
      >
        <Icon aria-hidden className="size-4 max-h-full max-w-full" />
      </button>
    );
  };

  return (
    <div className="flex flex-col">
      {/* Notion's row: filter, Shuffle and the color, all on the 32px
          rung. The color is set once and kept, so its swatches wait in a
          popover rather than taking a row. */}
      <div className="flex items-center gap-1 px-1 pt-2 pb-1">
        <InputGroup className="min-w-0 flex-1" size="sm">
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Filter icons"
            onChange={onQuery}
            placeholder="Filter icons"
            value={query}
          />
        </InputGroup>
        <Button
          aria-label="Shuffle"
          onClick={shuffle}
          size="icon-sm"
          variant="outline"
        >
          <ShuffleIcon aria-hidden />
        </Button>
        <Popover onOpenChange={setColoring} open={coloring}>
          <PopoverTrigger
            render={
              <Button
                aria-label={`Icon color: ${COLOR_NAMES[color]}`}
                size="icon-sm"
                variant="outline"
              />
            }
          >
            <span
              aria-hidden
              className={cn("size-3.5 rounded-full", COLOR_FILL[color])}
            />
          </PopoverTrigger>
          <PopoverContent align="end" className="w-fit p-2">
            <fieldset
              aria-labelledby={legend}
              className="m-0 flex items-center gap-2 border-0 p-0"
              onClick={onSwatchClick}
            >
              <span className="sr-only" id={legend}>
                Icon color
              </span>
              {ICON_PICKER_COLORS.map((tone) => (
                <button
                  aria-label={COLOR_NAMES[tone]}
                  aria-pressed={color === tone}
                  className={cn(
                    "size-6 cursor-pointer rounded-full border-2 p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    COLOR_FILL[tone],
                    // The picked color gets a ring with a gap; the rest are
                    // plain dots, their fill running under the transparent
                    // border.
                    color === tone
                      ? "inset-ring-2 inset-ring-popover border-foreground"
                      : "border-transparent"
                  )}
                  data-tone={tone}
                  key={tone}
                  type="button"
                />
              ))}
            </fieldset>
          </PopoverContent>
        </Popover>
      </div>
      {/* The grid always overflows its fixed height; a flick past either end
          stops here instead of scrolling the page (or sidebar) behind it. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the cells are the controls; their container routes their clicks and arrow keys */}
      <div
        className="no-scrollbar flex h-56 flex-col overflow-y-auto overscroll-y-contain px-1 pb-1"
        onClick={onGridClick}
        onFocus={onGridFocus}
        onKeyDown={moveInGrid}
      >
        {showRecent ? (
          <>
            <span className="px-1.5 pt-2 pb-1.5 font-medium text-muted-foreground text-xs leading-none">
              Recent
            </span>
            <div
              className="grid grid-cols-[repeat(11,minmax(0,1.75rem))]"
              data-slot="icon-picker-grid"
            >
              {recent.map(cell("recent"))}
            </div>
          </>
        ) : null}
        <span className="px-1.5 pt-2 pb-1.5 font-medium text-muted-foreground text-xs leading-none">
          Icons
        </span>
        {shown.length > 0 ? (
          <div
            className="grid grid-cols-[repeat(11,minmax(0,1.75rem))]"
            data-slot="icon-picker-grid"
          >
            {shown.map(cell("all"))}
          </div>
        ) : (
          // wrap-anywhere: the query is whatever was typed or pasted.
          <p className="wrap-anywhere m-0 px-1.5 py-1.5 text-muted-foreground text-sm">
            No icons match “{query.trim()}”.
          </p>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Exports
// =============================================================================
export { IconPicker, IconPickerValue };
