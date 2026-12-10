import compactDensity from "../../../public/r/density/compact.json";

export const THEME_PREVIEW_ID = "theme-preview";
export const THEME_STYLE_ID = "theme-builder-css";
/** The CSS panel, which the header's code button opens. */
export const THEME_CODE_PANEL_ID = "theme-code-panel";
/**
 * On <html> while a link's theme waits to be applied; app/global.css hides
 * the preview meanwhile.
 */
export const THEME_PENDING_ATTRIBUTE = "data-theme-pending";

// ---------------------------------------------------------------------------
// Radius
// ---------------------------------------------------------------------------

export const radiusIds = [
  "default",
  "none",
  "small",
  "medium",
  "large",
] as const;
export type RadiusId = (typeof radiusIds)[number];

export const radiusOptions: Array<{
  id: RadiusId;
  label: string;
  description?: string;
  cssValue: string | null;
}> = [
  {
    id: "default",
    label: "Default",
    description: "Use radius from style",
    cssValue: null,
  },
  { id: "none", label: "None", cssValue: "0" },
  { id: "small", label: "Small", cssValue: "0.45rem" },
  { id: "medium", label: "Medium", cssValue: "0.625rem" },
  { id: "large", label: "Large", cssValue: "0.875rem" },
];

export const radiusCssMap = Object.fromEntries(
  radiusOptions
    .filter((r) => r.cssValue !== null)
    .map((r) => [r.id, r.cssValue])
) as Record<Exclude<RadiusId, "default">, string>;

// ---------------------------------------------------------------------------
// Fonts
// ---------------------------------------------------------------------------

export const fontIds = [
  "inter",
  "geist",
  "dm-sans",
  "figtree",
  "public-sans",
  "jetbrains-mono",
  "source-serif",
] as const;
export type FontId = (typeof fontIds)[number];

export interface FontConfig {
  cdnUrl: string;
  /**
   * The Fontsource package the font's registry items install outside
   * Next.js. Fontsource registers the family as `<label> Variable`.
   */
  fontsource: `@fontsource-variable/${string}`;
  /** The CSS generic family the stack falls back to. */
  generic: "monospace" | "sans-serif" | "serif";
  id: FontId;
  label: string;
  /** next/font/google import name (e.g. `Inter`, `DM_Sans`) */
  nextFontImport: string;
  variable: string;
}

export const fonts: FontConfig[] = [
  {
    id: "inter",
    fontsource: "@fontsource-variable/inter",
    generic: "sans-serif",
    label: "Inter",
    nextFontImport: "Inter",
    variable: "--font-inter",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap",
  },
  {
    id: "geist",
    fontsource: "@fontsource-variable/geist",
    generic: "sans-serif",
    label: "Geist",
    nextFontImport: "Geist",
    variable: "--font-geist",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap",
  },
  {
    id: "dm-sans",
    fontsource: "@fontsource-variable/dm-sans",
    generic: "sans-serif",
    label: "DM Sans",
    nextFontImport: "DM_Sans",
    variable: "--font-dm-sans",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@100..900&display=swap",
  },
  {
    id: "figtree",
    fontsource: "@fontsource-variable/figtree",
    generic: "sans-serif",
    label: "Figtree",
    nextFontImport: "Figtree",
    variable: "--font-figtree",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=Figtree:wght@300..900&display=swap",
  },
  {
    id: "public-sans",
    fontsource: "@fontsource-variable/public-sans",
    generic: "sans-serif",
    label: "Public Sans",
    nextFontImport: "Public_Sans",
    variable: "--font-public-sans",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=Public+Sans:wght@100..900&display=swap",
  },
  {
    id: "jetbrains-mono",
    fontsource: "@fontsource-variable/jetbrains-mono",
    generic: "monospace",
    label: "JetBrains Mono",
    nextFontImport: "JetBrains_Mono",
    variable: "--font-jetbrains-mono",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@100..800&display=swap",
  },
  {
    // An editorial, print-first face — shadcn's Sera style covers the same
    // ground with a whole style; here it is one font choice.
    id: "source-serif",
    fontsource: "@fontsource-variable/source-serif-4",
    generic: "serif",
    label: "Source Serif 4",
    nextFontImport: "Source_Serif_4",
    variable: "--font-source-serif",
    cdnUrl:
      "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,200..900&display=swap",
  },
];

export const fontMap = Object.fromEntries(
  fonts.map((f) => [f.id, f])
) as Record<FontId, FontConfig>;

// ---------------------------------------------------------------------------
// Density
// ---------------------------------------------------------------------------

/**
 * How big the controls are. Independent of the style, which sets corners
 * and elevation: any density goes with any style.
 */
export const densityIds = ["default", "cozy", "compact"] as const;
export type DensityId = (typeof densityIds)[number];

/**
 * The densities a k2 code can carry. Cozy came with k3, so a cozy theme is
 * always a k3 code and each theme keeps one spelling.
 */
export const k2DensityIds = ["default", "compact"] as const;

export const densityOptions: Array<{
  description: string;
  id: DensityId;
  label: string;
}> = [
  { id: "default", label: "Default", description: "Controls at 40px" },
  { id: "cozy", label: "Cozy", description: "Controls at 36px, as shadcn" },
  {
    id: "compact",
    label: "Compact",
    description: "Every control a rung smaller",
  },
];

/**
 * The `--ks-control-*` ladder a compact theme sets, read from the shipped
 * `density/compact` registry item so the two can never disagree. Imported,
 * not read: `/r/theme` runs on a Worker, which has no filesystem.
 */
export const compactDensityVars: Record<string, string> = Object.fromEntries(
  Object.entries(compactDensity.cssVars.light).map(([name, value]) => [
    `--${name}`,
    value,
  ])
);

/**
 * The `:root` variables each density sets. Compact is exactly the
 * density/compact item: the /r/theme body of every k2 code is frozen
 * (tests/theme-route-k2.test.ts), so it can't grow without changing what a
 * shared code installs.
 */
export const densityVars: Record<DensityId, Record<string, string>> = {
  default: {},
  // shadcn's default button height (h-9). Small controls stay at 32px and
  // lg lands on 44px, the usual touch minimum: every rung on the 4px grid.
  cozy: {
    "--ks-control-xs": "calc(var(--spacing) * 6)",
    "--ks-control-sm": "calc(var(--spacing) * 8)",
    "--ks-control-md": "calc(var(--spacing) * 9)",
    "--ks-control-lg": "calc(var(--spacing) * 11)",
  },
  compact: compactDensityVars,
};

// ---------------------------------------------------------------------------
// Style
// ---------------------------------------------------------------------------

/**
 * A style is a set of shape tokens: corners and elevation. It never sets a
 * colour or a size (density does sizes), so every style combines with every
 * density. The tokens are documented in packages/ui/src/base.css ("Style
 * tokens"); each component falls back to the Default value, so Default sets
 * nothing.
 */
export const styleIds = ["default", "soft", "sharp"] as const;
export type StyleId = (typeof styleIds)[number];

export const styleOptions: Array<{
  description: string;
  id: StyleId;
  label: string;
}> = [
  { id: "default", label: "Default", description: "Keystone as it ships" },
  {
    id: "soft",
    label: "Soft",
    description: "Pill controls, rounder cards with a lift",
  },
  {
    id: "sharp",
    label: "Sharp",
    description: "Square corners everywhere, for mono fonts",
  },
];

/** The `:root` variables each style sets, beyond the colour theme. */
export const styleVars: Record<StyleId, Record<string, string>> = {
  default: {},
  soft: {
    "--ks-control-radius": "9999px",
    "--ks-card-radius": "calc(var(--radius) * 2.6)",
    "--ks-card-shadow":
      "0 1px 2px oklch(0 0 0 / 0.04), 0 8px 24px -8px oklch(0 0 0 / 0.14)",
  },
  sharp: {
    "--ks-pill-radius": "0px",
  },
};

/**
 * Sharp squares every corner, so it owns the radius: the radius setting is
 * ignored under it, as shadcn's Lyra forces "none".
 */
export const STYLE_FORCED_RADIUS: Partial<Record<StyleId, string>> = {
  sharp: "0",
};

// ---------------------------------------------------------------------------
// Chart colours
// ---------------------------------------------------------------------------

/**
 * Categorical chart palettes. Each is the default ramp with its hues rotated
 * and its lightness stagger kept: separation between series comes from
 * lightness, which colour-vision deficiency preserves. Only a few rotations
 * clear every floor in tests/palette.test.ts (card contrast, closest pair,
 * closest pair under protanopia, deuteranopia and tritanopia) on every base,
 * and those are the ones offered; the test checks each palette below.
 *
 * A single-hue ramp from the primary colour, as shadcn offers, is not one of
 * them: five lightnesses of one hue fail the closest-pair floor, so it can't
 * label five categories.
 */
export const chartIds = ["default", "green", "teal"] as const;
export type ChartId = (typeof chartIds)[number];

type Ramp = [string, string, string, string, string];

export const chartPalettes: Record<
  ChartId,
  { dark: Ramp; label: string; light: Ramp }
> = {
  // The ramp in apps/docs/app/global.css and the default registry style.
  default: {
    label: "Default",
    light: [
      "oklch(0.55 0.16 258)",
      "oklch(0.68 0.14 150)",
      "oklch(0.56 0.19 25)",
      "oklch(0.72 0.17 338)",
      "oklch(0.8 0.16 100)",
    ],
    dark: [
      "oklch(0.65 0.16 258)",
      "oklch(0.74 0.14 150)",
      "oklch(0.66 0.18 25)",
      "oklch(0.78 0.16 338)",
      "oklch(0.9 0.16 100)",
    ],
  },
  // Rotated 253°: green leads.
  green: {
    label: "Green",
    light: [
      "oklch(0.55 0.16 151)",
      "oklch(0.68 0.14 43)",
      "oklch(0.56 0.19 278)",
      "oklch(0.72 0.17 231)",
      "oklch(0.8 0.16 353)",
    ],
    dark: [
      "oklch(0.65 0.16 151)",
      "oklch(0.74 0.14 43)",
      "oklch(0.66 0.18 278)",
      "oklch(0.78 0.16 231)",
      "oklch(0.9 0.16 353)",
    ],
  },
  // Rotated 290°: teal leads.
  teal: {
    label: "Teal",
    light: [
      "oklch(0.55 0.16 188)",
      "oklch(0.68 0.14 80)",
      "oklch(0.56 0.19 315)",
      "oklch(0.72 0.17 268)",
      "oklch(0.8 0.16 30)",
    ],
    dark: [
      "oklch(0.65 0.16 188)",
      "oklch(0.74 0.14 80)",
      "oklch(0.66 0.18 315)",
      "oklch(0.78 0.16 268)",
      "oklch(0.9 0.16 30)",
    ],
  },
};

export function chartVars(
  chart: ChartId,
  mode: "dark" | "light"
): Record<string, string> {
  return Object.fromEntries(
    chartPalettes[chart][mode].map((color, i) => [`--chart-${i + 1}`, color])
  );
}
