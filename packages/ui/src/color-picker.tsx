"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import type * as React from "react";
import { type ChangeEvent, useCallback, useState } from "react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group";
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

const CUSTOM = "__custom";
const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const HASH_RE = /#/g;

const SWATCH_EDGE =
  "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_12%,transparent)]";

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
  /** Show the custom swatch and its hex field. @default true */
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
 * A row of color swatches, chosen like radios, with an optional custom
 * swatch that opens a hex field. Use it inline in a form, or inside a
 * Popover opened from a color dot.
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

  // The custom swatch can be chosen before any hex is typed.
  const [customOpen, setCustomOpen] = useState(false);
  const showCustom = allowCustom && (customOpen || isCustom);
  let selected: string | null = swatch?.value ?? null;
  if (showCustom) {
    selected = CUSTOM;
  }

  const commit = useCallback(
    (next: string) => {
      if (!controlled) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
    },
    [controlled, onValueChange]
  );
  const handleGroupChange = useCallback(
    (next: unknown) => {
      if (next === CUSTOM) {
        setCustomOpen(true);
        return;
      }
      setCustomOpen(false);
      commit(String(next));
    },
    [commit]
  );

  return (
    <div
      className={cn("flex flex-col gap-2", className)}
      data-slot="color-picker"
      {...props}
    >
      <RadioGroupPrimitive
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className="flex flex-wrap items-center gap-0.5"
        disabled={disabled}
        onValueChange={handleGroupChange}
        value={selected}
      >
        {colors.map((color) => (
          <Swatch
            key={color.value}
            label={color.label}
            style={{ backgroundColor: color.value }}
            value={color.value}
          />
        ))}
        {allowCustom ? (
          <>
            <span
              aria-hidden="true"
              className="mx-1.5 h-5 w-px bg-border"
              data-slot="color-picker-separator"
            />
            <Swatch
              label="Custom color"
              style={{
                backgroundImage:
                  "conic-gradient(from 90deg, #f87171, #facc15, #4ade80, #38bdf8, #6366f1, #f9a8d4, #f87171)",
              }}
              value={CUSTOM}
            />
          </>
        ) : null}
      </RadioGroupPrimitive>
      {showCustom ? (
        // Mounted while the custom swatch is chosen: picking a swatch
        // unmounts it, so it starts from the current value each time it
        // opens and the user's typing is never overwritten mid-word.
        <CustomField
          disabled={disabled}
          initial={isCustom && value ? value : ""}
          onCommit={commit}
        />
      ) : null}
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
        // The ring sits around the dot with the surface showing between.
        "ring-0 ring-foreground transition-[box-shadow] duration-(--duration-fast,125ms) ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))",
        "data-checked:ring-2",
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

/** The hex field: commits only a valid color, and keeps what is typed. */
function CustomField({
  disabled,
  initial,
  onCommit,
}: {
  disabled: boolean;
  initial: string;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(initial.replace(HASH_RE, ""));
  const invalid = text.length > 0 && normalizeHexColor(text) === null;
  const preview = normalizeHexColor(text);
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value.replace(HASH_RE, "");
      setText(next);
      const hex = normalizeHexColor(next);
      if (hex) {
        onCommit(hex);
      }
    },
    [onCommit]
  );

  return (
    <InputGroup className="w-44" data-slot="color-picker-custom" size="sm">
      <InputGroupAddon>
        <span
          aria-hidden="true"
          className={cn("size-3.5 rounded-full", SWATCH_EDGE)}
          style={{ backgroundColor: preview ?? "transparent" }}
        />
        <span className="text-muted-foreground">#</span>
      </InputGroupAddon>
      <InputGroupInput
        aria-invalid={invalid || undefined}
        aria-label="Hex color"
        autoCapitalize="off"
        autoComplete="off"
        className="font-mono"
        disabled={disabled}
        maxLength={7}
        onChange={handleChange}
        placeholder="6366f1"
        spellCheck={false}
        value={text}
      />
    </InputGroup>
  );
}

export type { ColorPickerProps };
export { ColorPicker, normalizeHexColor };
