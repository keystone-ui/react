"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { Check as CheckIcon } from "lucide-react";
import type * as React from "react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

export interface ColorPickerColor {
  /** Read to screen readers and shown as a tooltip. */
  label: string;
  /** Any CSS color. The default palette uses #rrggbb. */
  value: string;
}

/**
 * The default palette: nine hues that hold up as a dot or a fill on light
 * and dark surfaces alike. They are data, not theme tokens, so a label keeps
 * its color when the theme changes. Pass `colors` for your own.
 */
export const COLOR_PICKER_COLORS: readonly ColorPickerColor[] = [
  { label: "Gray", value: "#a1a1aa" },
  { label: "Slate", value: "#8b9bb4" },
  { label: "Indigo", value: "#6366f1" },
  { label: "Sky", value: "#38bdf8" },
  { label: "Green", value: "#4ade80" },
  { label: "Yellow", value: "#facc15" },
  { label: "Orange", value: "#fb923c" },
  { label: "Pink", value: "#f9a8d4" },
  { label: "Red", value: "#f87171" },
];

const DEFAULT_CUSTOM = "#6366f1";
const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const HASH_RE = /#/g;
const RAINBOW =
  "conic-gradient(from 90deg, #f87171, #facc15, #4ade80, #38bdf8, #6366f1, #f9a8d4, #f87171)";
const HUE_TRACK =
  "linear-gradient(to bottom, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)";
const SWATCH_EDGE =
  "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_12%,transparent)]";
const MOTION =
  "duration-(--duration-base,180ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))";

/** The longest computed transition on `element`, duration plus delay, in ms. */
function transitionTimeMs(element: HTMLElement | null): number {
  if (!element) {
    return 0;
  }
  const toMs = (value: string) => {
    const number = Number.parseFloat(value);
    if (!Number.isFinite(number)) {
      return 0;
    }
    return value.trim().endsWith("ms") ? number : number * 1000;
  };
  const style = getComputedStyle(element);
  const durations = style.transitionDuration.split(",").map(toMs);
  const delays = style.transitionDelay.split(",").map(toMs);
  return Math.max(
    0,
    ...durations.map(
      (duration, i) => duration + (delays[i % delays.length] ?? 0)
    )
  );
}

// ---------------------------------------------------------------------------
// Color math (pure, exported for tests and reuse)
// ---------------------------------------------------------------------------

/**
 * A hex color as typed ("F00", "#12ab9F") in canonical `#rrggbb` lowercase
 * form, or null when it is not one.
 */
function normalizeHexColor(input: string): string | null {
  const match = input.trim().match(HEX_RE);
  if (!match) {
    return null;
  }
  const hex = match[1].toLowerCase();
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  return `#${full}`;
}

/** Hue 0–360, saturation and value 0–1. */
interface Hsv {
  h: number;
  s: number;
  v: number;
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** `#rrggbb` to HSV, or null for anything that is not a hex color. */
function hexToHsv(hex: string): Hsv | null {
  const norm = normalizeHexColor(hex);
  if (!norm) {
    return null;
  }
  const r = Number.parseInt(norm.slice(1, 3), 16) / 255;
  const g = Number.parseInt(norm.slice(3, 5), 16) / 255;
  const b = Number.parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d !== 0) {
    if (max === r) {
      h = ((g - b) / d) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h *= 60;
    if (h < 0) {
      h += 360;
    }
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** HSV to `#rrggbb`. */
function hsvToHex({ h, s, v }: Hsv): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const sector = Math.floor((((h % 360) + 360) % 360) / 60);
  const [r, g, b] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][sector] as [number, number, number];
  const hex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Whether dark text reads better than white on a hex color. */
function prefersDarkText(hex: string): boolean {
  const norm = normalizeHexColor(hex) ?? "#000000";
  const channel = (i: number) => {
    const c = Number.parseInt(norm.slice(i, i + 2), 16) / 255;
    return c <= 0.039_28 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.4;
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------------------------------------------------------------------------
// ColorPicker
// ---------------------------------------------------------------------------

interface ColorPickerProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "value"
  > {
  /** Show the custom swatch, which opens a hue and shade picker. @default true */
  allowCustom?: boolean;
  /** The swatches, in order. @default COLOR_PICKER_COLORS */
  colors?: readonly ColorPickerColor[];
  /** The initial color, uncontrolled. */
  defaultValue?: string | null;
  disabled?: boolean;
  /** Called with the chosen color: a swatch's value, or a custom `#rrggbb`. */
  onValueChange?: (value: string) => void;
  /** The chosen color, controlled. `null` chooses none. */
  value?: string | null;
}

/**
 * A row of color swatches, chosen like radios. The custom swatch at the end
 * opens a picker in place: the row fades out, the picker grows below a
 * header with the color and its hex, and Done returns to the swatches.
 */
function ColorPicker({
  allowCustom = true,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  colors = COLOR_PICKER_COLORS,
  defaultValue = null,
  disabled = false,
  onValueChange,
  value: valueProp,
  ...props
}: ColorPickerProps) {
  const controlled = valueProp !== undefined;
  const [uncontrolled, setUncontrolled] = useState<string | null>(defaultValue);
  const value = controlled ? valueProp : uncontrolled;
  const swatch = value ? colors.find((c) => same(c.value, value)) : undefined;
  const isCustom = Boolean(value) && !swatch;

  const [open, setOpen] = useState(false);
  const customOpen = allowCustom && open;

  const commit = useCallback(
    (next: string) => {
      if (!controlled) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
    },
    [controlled, onValueChange]
  );
  const handleSwatch = useCallback(
    (next: unknown) => commit(String(next)),
    [commit]
  );
  const openCustom = useCallback(() => setOpen(true), []);
  const closeCustom = useCallback(() => setOpen(false), []);

  return (
    <div
      // As wide as its swatches, but never wider than its container: nine
      // swatches and the custom one are ~313px, past a popover on a phone.
      className={cn("inline-flex w-max max-w-full flex-col", className)}
      data-open={customOpen ? "" : undefined}
      data-slot="color-picker"
      {...props}
    >
      {/* The swatch row and the picker's header share one cell, so the
          header takes the row's place and the panel keeps its width. */}
      <div className="grid">
        <div
          className={cn(
            "col-start-1 row-start-1 flex items-center gap-0.5 transition-opacity",
            MOTION,
            customOpen && "pointer-events-none opacity-0"
          )}
          inert={customOpen}
        >
          <RadioGroupPrimitive
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            // Swatches wrap onto more rows when the picker runs out of room;
            // the custom swatch stays beside them, at the row's end.
            className="flex flex-wrap items-center gap-0.5"
            disabled={disabled}
            onValueChange={handleSwatch}
            value={swatch?.value ?? null}
          >
            {colors.map((color) => (
              <Swatch
                key={color.value}
                label={color.label}
                style={{ backgroundColor: color.value }}
                value={color.value}
              />
            ))}
          </RadioGroupPrimitive>
          {allowCustom ? (
            <>
              <span
                aria-hidden="true"
                className="mx-1.5 h-5 w-px bg-border"
                data-slot="color-picker-separator"
              />
              <CustomButton
                chosen={isCustom}
                disabled={disabled}
                onClick={openCustom}
              />
            </>
          ) : null}
        </div>
        {customOpen ? (
          <CustomPanel
            disabled={disabled}
            // Start from the current color, swatch or not, so a drag adjusts it.
            initial={(value && normalizeHexColor(value)) ?? DEFAULT_CUSTOM}
            onCommit={commit}
            onDone={closeCustom}
          />
        ) : null}
      </div>
    </div>
  );
}

function Swatch({
  label,
  style,
  value,
}: {
  label: string;
  style: React.CSSProperties;
  value: string;
}) {
  return (
    <RadioPrimitive.Root
      aria-label={label}
      className={cn(
        "group/swatch relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full outline-hidden",
        // The chosen swatch sits on a soft neutral fill, the same strength as a pressed Toggle; a ring read as a heavy border.
        "transition-[background-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "data-checked:bg-foreground/10",
        "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50"
      )}
      data-slot="color-picker-swatch"
      title={label}
      value={value}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-5 rounded-full transition-[scale] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-hover/swatch:scale-110",
          SWATCH_EDGE
        )}
        style={style}
      />
    </RadioPrimitive.Root>
  );
}

/** The rainbow swatch: opens the picker, and sits on the chosen fill while a custom color is chosen. */
function CustomButton({
  chosen,
  disabled,
  onClick,
  pressed,
}: {
  chosen: boolean;
  disabled: boolean;
  onClick: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      aria-label={pressed ? "Back to swatches" : "Custom color"}
      aria-pressed={pressed ?? chosen}
      className={cn(
        "group/swatch relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full outline-hidden",
        "transition-[background-color] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "aria-pressed:bg-foreground/10",
        "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50"
      )}
      data-slot="color-picker-custom-swatch"
      disabled={disabled}
      onClick={onClick}
      title={pressed ? "Back to swatches" : "Custom color"}
      type="button"
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-5 rounded-full transition-[scale] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-hover/swatch:scale-110",
          SWATCH_EDGE
        )}
        style={{ backgroundImage: RAINBOW }}
      />
    </button>
  );
}

/**
 * The picker that grows in place of the row: the color and its hex on top,
 * then a saturation and brightness field beside a hue slider. Every change
 * is committed as you drag, so the color dot it edits updates live.
 */
function CustomPanel({
  disabled,
  initial,
  onCommit,
  onDone,
}: {
  disabled: boolean;
  initial: string;
  onCommit: (value: string) => void;
  onDone: () => void;
}) {
  // HSV is the state, not the hex: at zero saturation or brightness a hex
  // forgets the hue, and the hue slider must not jump back to red.
  const [hsv, setHsv] = useState<Hsv>(
    () => hexToHsv(initial) ?? { h: 239, s: 0.57, v: 0.95 }
  );
  const hex = hsvToHex(hsv);
  const [text, setText] = useState(hex.slice(1));
  const invalid = text.length > 0 && normalizeHexColor(text) === null;
  // Grown one frame after mount, so the row's height animates open.
  const [grown, setGrown] = useState(false);
  const growNode = useRef<HTMLDivElement | null>(null);
  const growRef = useCallback((node: HTMLDivElement | null) => {
    growNode.current = node;
    if (node) {
      requestAnimationFrame(() => setGrown(true));
    }
  }, []);
  // Closing mirrors opening: the rows shrink back to 0fr, then the panel
  // unmounts. A timer backs up transitionend, which never fires where there
  // is no transition (reduced motion, or a test DOM). It waits as long as
  // the panel's own transition, read at close, plus a frame: with none (a
  // 0s transition under reduced motion) the swatches come back at once.
  const closing = useRef<number | null>(null);
  const finish = useCallback(() => {
    if (closing.current !== null) {
      window.clearTimeout(closing.current);
      closing.current = null;
      onDone();
    }
  }, [onDone]);
  const close = useCallback(() => {
    if (closing.current !== null) {
      return;
    }
    setGrown(false);
    const time = transitionTimeMs(growNode.current);
    closing.current = window.setTimeout(finish, time > 0 ? time + 50 : 0);
  }, [finish]);
  const handleGrowEnd = useCallback(
    (event: React.TransitionEvent<HTMLDivElement>) => {
      if (
        event.target === event.currentTarget &&
        event.propertyName === "grid-template-rows"
      ) {
        finish();
      }
    },
    [finish]
  );
  useEffect(
    () => () => {
      if (closing.current !== null) {
        window.clearTimeout(closing.current);
      }
    },
    []
  );

  const apply = useCallback(
    (next: Hsv) => {
      setHsv(next);
      const nextHex = hsvToHex(next);
      setText(nextHex.slice(1));
      onCommit(nextHex);
    },
    [onCommit]
  );

  const handleHex = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value.replace(HASH_RE, "");
      setText(next);
      const norm = normalizeHexColor(next);
      const parsed = norm ? hexToHsv(norm) : null;
      if (norm && parsed) {
        // Keep the hue the user had when the typed color has none.
        setHsv(
          parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: hsv.h } : parsed
        );
        onCommit(norm);
      }
    },
    [hsv.h, onCommit]
  );

  return (
    <div
      className="col-start-1 row-start-1 flex min-w-0 flex-col"
      data-slot="color-picker-panel"
    >
      <div className="flex h-7 items-center gap-2">
        <button
          aria-label="Done"
          className={cn(
            "group/swatch flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full outline-hidden",
            "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
          )}
          data-slot="color-picker-done"
          onClick={close}
          type="button"
        >
          {/* The same 20px dot as a swatch, so the header lines up with the row it replaced. */}
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-full transition-[scale] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1)) group-hover/swatch:scale-110",
              SWATCH_EDGE
            )}
            style={{
              backgroundColor: hex,
              color: prefersDarkText(hex) ? "#09090b" : "#ffffff",
            }}
          >
            <CheckIcon aria-hidden="true" className="size-3" strokeWidth={3} />
          </span>
        </button>
        <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
          <span className="text-muted-foreground text-xs uppercase tracking-wide">
            Hex
          </span>
          <span className="flex min-w-0 items-center font-mono">
            <span aria-hidden="true" className="text-muted-foreground">
              #
            </span>
            <input
              aria-invalid={invalid || undefined}
              aria-label="Hex color"
              autoCapitalize="off"
              autoComplete="off"
              // 16px on touch: iOS zooms the page into any field under 16px
              // and never zooms back out. 14px, the row's size, only under
              // a fine pointer.
              className="w-[7ch] min-w-0 bg-transparent pointer-fine:text-sm text-base text-foreground outline-hidden aria-invalid:text-destructive"
              disabled={disabled}
              maxLength={7}
              onChange={handleHex}
              spellCheck={false}
              value={text}
            />
          </span>
        </label>
        <CustomButton chosen disabled={disabled} onClick={close} pressed />
      </div>
      {/* Rows animate from 0fr to 1fr: the panel grows to its own height. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity]",
          MOTION,
          grown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
        onTransitionEnd={handleGrowEnd}
        ref={growRef}
      >
        <div className="flex min-h-0 gap-3 overflow-hidden pt-3">
          <SaturationField disabled={disabled} hsv={hsv} onChange={apply} />
          <HueSlider disabled={disabled} hsv={hsv} onChange={apply} />
        </div>
      </div>
    </div>
  );
}

/**
 * Pointer drag with capture: reports the pointer's position in the element,
 * 0–1. The pointer that started the drag owns it: a second finger landing or
 * moving on the field does not make the thumb jump to it.
 */
function useDrag(disabled: boolean, onMove: (x: number, y: number) => void) {
  const activePointer = useRef<number | null>(null);
  const read = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onMove(
      clamp((event.clientX - rect.left) / Math.max(rect.width, 1), 0, 1),
      clamp((event.clientY - rect.top) / Math.max(rect.height, 1), 0, 1)
    );
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId === activePointer.current) {
      activePointer.current = null;
    }
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      const owner = activePointer.current;
      if (disabled || event.button !== 0) {
        return;
      }
      // Another pointer is dragging, and still holds the field.
      if (
        owner !== null &&
        event.currentTarget.hasPointerCapture?.(owner) !== false
      ) {
        return;
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
      activePointer.current = event.pointerId;
      event.currentTarget.focus();
      read(event);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerId === activePointer.current) {
        read(event);
      }
    },
    onPointerUp: end,
    onPointerCancel: end,
    // Capture can be lost without an up or a cancel (the element is hidden
    // mid-drag); without this the next drag would be refused.
    onLostPointerCapture: end,
  };
}

const THUMB =
  "pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.4)]";

function SaturationField({
  disabled,
  hsv,
  onChange,
}: {
  disabled: boolean;
  hsv: Hsv;
  onChange: (hsv: Hsv) => void;
}) {
  const drag = useDrag(disabled, (x, y) =>
    onChange({ ...hsv, s: x, v: 1 - y })
  );
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 0.1 : 0.01;
      const moves: Record<string, Partial<Hsv>> = {
        ArrowDown: { v: clamp(hsv.v - step, 0, 1) },
        ArrowLeft: { s: clamp(hsv.s - step, 0, 1) },
        ArrowRight: { s: clamp(hsv.s + step, 0, 1) },
        ArrowUp: { v: clamp(hsv.v + step, 0, 1) },
      };
      const move = moves[event.key];
      if (move && !disabled) {
        event.preventDefault();
        onChange({ ...hsv, ...move });
      }
    },
    [disabled, hsv, onChange]
  );
  const pct = (n: number) => Math.round(n * 100);
  return (
    <div
      aria-disabled={disabled || undefined}
      aria-label="Saturation and brightness"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={pct(hsv.s)}
      aria-valuetext={`Saturation ${pct(hsv.s)}%, brightness ${pct(hsv.v)}%`}
      className={cn(
        "relative h-32 min-w-0 flex-1 cursor-crosshair touch-none rounded-md",
        "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
      )}
      data-slot="color-picker-field"
      onKeyDown={onKeyDown}
      role="slider"
      style={{
        backgroundImage: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvToHex({ h: hsv.h, s: 1, v: 1 })})`,
      }}
      tabIndex={disabled ? -1 : 0}
      {...drag}
    >
      <span
        aria-hidden="true"
        className={THUMB}
        style={{
          backgroundColor: hsvToHex(hsv),
          left: `${hsv.s * 100}%`,
          top: `${(1 - hsv.v) * 100}%`,
        }}
      />
    </div>
  );
}

function HueSlider({
  disabled,
  hsv,
  onChange,
}: {
  disabled: boolean;
  hsv: Hsv;
  onChange: (hsv: Hsv) => void;
}) {
  const drag = useDrag(disabled, (_x, y) =>
    onChange({ ...hsv, h: Math.round(y * 360) % 360 })
  );
  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 10 : 1;
      let h: number | null = null;
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        h = (hsv.h - step + 360) % 360;
      } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        h = (hsv.h + step) % 360;
      }
      if (h !== null && !disabled) {
        event.preventDefault();
        onChange({ ...hsv, h });
      }
    },
    [disabled, hsv, onChange]
  );
  return (
    <div
      aria-disabled={disabled || undefined}
      aria-label="Hue"
      aria-orientation="vertical"
      aria-valuemax={359}
      aria-valuemin={0}
      aria-valuenow={Math.round(hsv.h)}
      className={cn(
        "relative h-32 w-2.5 shrink-0 cursor-ns-resize touch-none rounded-full",
        "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
      )}
      data-slot="color-picker-hue"
      onKeyDown={onKeyDown}
      role="slider"
      style={{ backgroundImage: HUE_TRACK }}
      tabIndex={disabled ? -1 : 0}
      {...drag}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 h-1.5 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/20 bg-white shadow-sm"
        style={{ top: `${(hsv.h / 360) * 100}%` }}
      />
    </div>
  );
}

export type { ColorPickerProps };
export { ColorPicker, hexToHsv, hsvToHex, normalizeHexColor };
