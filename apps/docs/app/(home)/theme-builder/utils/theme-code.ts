import {
  type ChartId,
  chartIds,
  type DensityId,
  densityIds,
  type FontId,
  fontIds,
  k2DensityIds,
  type RadiusId,
  radiusIds,
  type StyleId,
  styleIds,
} from "../constants";
import { type BaseColorId, baseColorIds } from "../theme-data";

/**
 * A theme as a short, URL-safe, human-readable code:
 *
 *   k1_zinc_0.21_0.006_285.885_default_geist
 *   │  │    └─ primary L/C/H ─┘   │       └ font
 *   │  └ base colour             └ radius
 *   └ format version
 *
 *   k2_zinc_0.21_0.006_285.885_default_geist_source-serif_compact
 *                                            └ heading    └ density
 *
 * The code is the whole theme, so `/r/theme/<code>.json` can serve it as a
 * shadcn `registry:theme` item with no storage behind it, and a code pasted
 * into an issue says what it is. The prefix versions the format: a change to
 * the fields gets a new prefix rather than reinterpreting old codes.
 *
 * k2 adds a heading font and a density. A theme that leaves both at their
 * defaults (heading = body font, default density) still encodes as k1, so
 * every code shared before k2 existed round-trips to the same string.
 *
 *   k3_zinc_0.21_0.006_285.885_default_geist_geist_compact_soft_teal
 *                                                  │       │    └ chart colours
 *                                                  │       └ style
 *                                                  └ density
 *
 * k3 adds a style (corners and elevation), chart colours and the cozy
 * density to k2. k4 uses the k3 fields for new Compact themes, where
 * small controls stay at 32px. Older Compact install URLs remain immutable.
 */

export interface ThemeSettings {
  base: BaseColorId;
  chart: ChartId;
  density: DensityId;
  font: FontId;
  /** The heading font; equal to `font` when headings use the body font. */
  heading: FontId;
  primaryC: number;
  primaryH: number;
  primaryL: number;
  radius: RadiusId;
  style: StyleId;
}

const SEPARATOR = "_";
const NUMBER_RE = /^\d+(?:\.\d{1,4})?$/;

/** Trim float noise from a colour-picker drag: 0.2100000001 -> 0.21. */
function short(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function encodeThemeCode(settings: ThemeSettings): string {
  const k1 = [
    settings.base,
    short(settings.primaryL),
    short(settings.primaryC),
    short(settings.primaryH),
    settings.radius,
    settings.font,
  ];
  if (
    settings.chart === "default" &&
    settings.style === "default" &&
    settings.density === "default"
  ) {
    if (settings.heading === settings.font) {
      return ["k1", ...k1].join(SEPARATOR);
    }
    return ["k2", ...k1, settings.heading, settings.density].join(SEPARATOR);
  }
  return [
    settings.density === "compact" ? "k4" : "k3",
    ...k1,
    settings.heading,
    settings.density,
    settings.style,
    settings.chart,
  ].join(SEPARATOR);
}

function inRange(raw: string, min: number, max: number): number | null {
  if (!NUMBER_RE.test(raw)) {
    return null;
  }
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}

function isOneOf<T extends string>(
  list: readonly T[],
  value: string
): value is T {
  return (list as readonly string[]).includes(value);
}

/** The fields after the prefix, split by version; null for a wrong count. */
function fieldsOf(code: string) {
  const [version, ...fields] = code.split(SEPARATOR);
  if (version === "k1" && fields.length === 6) {
    const [base, l, c, h, radius, font] = fields;
    return {
      base,
      l,
      c,
      h,
      radius,
      font,
      heading: font,
      density: "default",
      style: "default",
      chart: "default",
    };
  }
  if (version === "k2" && fields.length === 8) {
    const [base, l, c, h, radius, font, heading, k2Density] = fields;
    // A k2 density is only ever default or compact: reject a density new
    // in k3 spelled as k2, so each theme has one spelling.
    const density = isOneOf(k2DensityIds, k2Density) ? k2Density : "";
    return {
      base,
      l,
      c,
      h,
      radius,
      font,
      heading,
      density,
      style: "default",
      chart: "default",
    };
  }
  if ((version === "k3" || version === "k4") && fields.length === 10) {
    const [base, l, c, h, radius, font, heading, density, style, chart] =
      fields;
    if (version === "k4" && density !== "compact") {
      return null;
    }
    return { base, l, c, h, radius, font, heading, density, style, chart };
  }
  return null;
}

/** The settings a code describes, or null for anything malformed. */
export function decodeThemeCode(code: string): ThemeSettings | null {
  const fields = fieldsOf(code);
  if (!fields) {
    return null;
  }
  const { base, radius, font, heading, density, style, chart } = fields;
  const primaryL = inRange(fields.l, 0, 1);
  const primaryC = inRange(fields.c, 0, 0.4);
  const primaryH = inRange(fields.h, 0, 360);
  if (
    !(
      isOneOf(baseColorIds, base) &&
      isOneOf(radiusIds, radius) &&
      isOneOf(fontIds, font) &&
      isOneOf(fontIds, heading) &&
      isOneOf(densityIds, density) &&
      isOneOf(styleIds, style) &&
      isOneOf(chartIds, chart)
    ) ||
    primaryL === null ||
    primaryC === null ||
    primaryH === null
  ) {
    return null;
  }
  return {
    base,
    chart,
    density,
    font,
    heading,
    primaryC,
    primaryH,
    primaryL,
    radius,
    style,
  };
}
