import {
  chartVars,
  densityVars,
  type FontConfig,
  fontMap,
  radiusCssMap,
  STYLE_FORCED_RADIUS,
  styleVars,
} from "../constants";
import {
  baseColors,
  calculatePrimaryForeground,
  destructiveTokens,
  findMatchingPreset,
  primaryPresets,
  sidebarTokens,
  statusTokens,
} from "../theme-data";
import { fontInstallCommand } from "./install-command";
import type { ThemeSettings } from "./theme-code";

const DEFAULT_RADIUS = "0.625rem";

/**
 * Resolve dark-mode primary OKLCH values.
 * Uses predefined values for known presets, falls back to a
 * lightness-bump formula for custom slider values.
 */
function resolveDarkPrimary(
  lightL: number,
  lightC: number,
  lightH: number
): { l: number; c: number; h: number } {
  const presetId = findMatchingPreset(lightL, lightC, lightH);
  if (presetId) {
    const preset = primaryPresets[presetId];
    return {
      l: preset.darkLightness,
      c: preset.darkChroma,
      h: preset.darkHue,
    };
  }

  const darkL =
    lightL < 0.4
      ? Math.min(1 - lightL + 0.13, 0.95)
      : Math.min(lightL + 0.12, 0.95);

  return {
    l: Number(darkL.toFixed(3)),
    c: lightC,
    h: lightH,
  };
}

/** A font as the family stack `--font-sans` and `--font-heading` take. */
function familyStack(font: FontConfig): string {
  return `"${font.label}", ${font.generic}`;
}

/**
 * The `:root` and `.dark` custom properties a theme resolves to.
 *
 * `--font-heading` appears only when the heading font differs from the body
 * font, density and style tokens only when they aren't Default (in `:root`
 * alone), and `--chart-*` only for chart colours other than Default, which
 * the default registry style already sets. A theme with none of them
 * resolves to exactly what a k1 code always has.
 */
export function resolveThemeVars(settings: ThemeSettings) {
  const {
    base,
    chart,
    density,
    primaryL,
    primaryC,
    primaryH,
    radius,
    font,
    heading,
    style,
  } = settings;

  const baseColor = baseColors[base];

  const primaryValue = `oklch(${primaryL} ${primaryC} ${primaryH})`;
  const primaryFg = calculatePrimaryForeground(primaryL, primaryC, primaryH);

  const dark = resolveDarkPrimary(primaryL, primaryC, primaryH);
  const darkPrimaryValue = `oklch(${dark.l} ${dark.c} ${dark.h})`;
  const darkPrimaryFg = calculatePrimaryForeground(dark.l, dark.c, dark.h);

  const fontConfig = fontMap[font as keyof typeof fontMap] ?? fontMap.inter;
  const headingConfig = heading === font ? null : fontMap[heading];

  const radiusValue =
    STYLE_FORCED_RADIUS[style] ??
    (radius === "default"
      ? DEFAULT_RADIUS
      : radiusCssMap[radius as keyof typeof radiusCssMap]);
  const charts = chart !== "default";

  const lightVars: Record<string, string> = {
    ...baseColor.light,
    "--primary": primaryValue,
    "--primary-foreground": primaryFg,
    "--ring": primaryValue,
    ...destructiveTokens.light,
    ...statusTokens.light,
    ...sidebarTokens.light,
    "--font-sans": familyStack(fontConfig),
    ...(headingConfig ? { "--font-heading": familyStack(headingConfig) } : {}),
    "--radius": radiusValue,
    ...densityVars[density],
    ...styleVars[style],
    ...(charts ? chartVars(chart, "light") : {}),
  };

  const darkVars: Record<string, string> = {
    ...baseColor.dark,
    "--primary": darkPrimaryValue,
    "--primary-foreground": darkPrimaryFg,
    "--ring": darkPrimaryValue,
    ...destructiveTokens.dark,
    ...statusTokens.dark,
    ...sidebarTokens.dark,
    ...(charts ? chartVars(chart, "dark") : {}),
  };

  return { darkVars, fontConfig, headingConfig, lightVars };
}

/** The font variables, which this file leaves to whatever loads the fonts. */
const FONT_VARS = new Set(["--font-sans", "--font-heading"]);

/**
 * Where the fonts come from. The file doesn't declare `--font-sans` or
 * `--font-heading`: a `:root` value would override the variable a font item
 * or next/font sets on <html>, and outside Next.js it would name a family
 * Fontsource doesn't register.
 */
function fontComment(state: ThemeSettings, body: FontConfig): string {
  const heading = state.heading === state.font ? null : fontMap[state.heading];
  const loaded = heading ? [body, heading] : [body];
  const fontsLine = heading
    ? `Fonts: ${body.label} (body, --font-sans) and ${heading.label} (headings,
 * --font-heading, read by Card, Modal, Drawer, AlertDialog, Empty and
 * Questionnaire titles and ks-typeset h1-h4).`
    : `Font: ${body.label} (--font-sans).`;
  const imports = loaded.map((f) => f.nextFontImport).join(", ");
  const nextConsts = [
    `const font = ${body.nextFontImport}({ subsets: ["latin"], variable: "--font-sans" });`,
    ...(heading
      ? [
          `const heading = ${heading.nextFontImport}({ subsets: ["latin"], variable: "--font-heading" });`,
        ]
      : []),
  ];
  const htmlClass = heading
    ? // biome-ignore lint/suspicious/noTemplateCurlyInString: JSX for the reader to copy
      "{`${font.variable} ${heading.variable}`}"
    : "{font.variable}";
  const links = loaded.map(
    (f) => ` *     <link href="${f.cdnUrl}" rel="stylesheet">`
  );
  const rootVars = [
    ` *     --font-sans: ${familyStack(body)};`,
    ...(heading ? [` *     --font-heading: ${familyStack(heading)};`] : []),
  ];

  return ` * ${fontsLine}
 * - shadcn CLI: install the font items. Each loads its font, with next/font
 *   in a Next.js app and Fontsource anywhere else, and sets its variable:
 *     ${fontInstallCommand(state)}
 * - Next.js by hand: load each font on its variable and put it on <html>
 *     import { ${imports} } from "next/font/google";
${nextConsts.map((line) => ` *     ${line}`).join("\n")}
 *     <html className=${htmlClass}>
 * - Other: link the font in your <head> and set the variable in :root
${links.join("\n")}
${rootVars.join("\n")}`;
}

const COMPACT_DENSITY_COMMENT = `
 *
 * Density: compact. The --ks-control-* values in :root are the ones the
 * density/compact registry item sets, so install one or the other.`;

const DENSITY_COMMENT: Partial<Record<ThemeSettings["density"], string>> = {
  compact: COMPACT_DENSITY_COMMENT,
};

const STYLE_COMMENT: Partial<Record<ThemeSettings["style"], string>> = {
  soft: `
 *
 * Style: soft. The --ks-* values in :root round single-line controls into
 * pills and give cards a larger corner and a shadow.`,
  sharp: `
 *
 * Style: sharp. --radius is 0 whatever radius you picked, and
 * --ks-pill-radius squares the Switch and Slider.`,
};

/**
 * Generate copy-pasteable CSS that users add to their global.css.
 */
export function generateCssOutput(state: ThemeSettings): string {
  const resolved = resolveThemeVars(state);
  const { fontConfig } = resolved;
  // This file replaces global.css, so it carries the chart ramp even at the
  // default colours, which the registry item leaves to the default style.
  const lightVars = {
    ...chartVars(state.chart, "light"),
    ...resolved.lightVars,
  };
  const darkVars = { ...resolved.darkVars, ...chartVars(state.chart, "dark") };
  const notes =
    (DENSITY_COMMENT[state.density] ?? "") + (STYLE_COMMENT[state.style] ?? "");

  const indent = "  ";
  const lightBlock = Object.entries(lightVars)
    .filter(([k]) => !FONT_VARS.has(k))
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");

  const darkBlock = Object.entries(darkVars)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");

  return `/*
 * Keystone UI Theme
 * Replace your global.css with this file.
 *
${fontComment(state, fontConfig)}${notes}
 */

@import "tailwindcss";

@import "@keystoneui/react/base.css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-hover: var(--secondary-hover);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-border-muted: var(--border-muted);
  --color-popup-ring: var(--popup-ring);
  --color-input: var(--input);
  --color-input-bg: var(--input-bg);
  --color-ring: var(--ring);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
}

:root {
${lightBlock}
}

.dark {
${darkBlock}
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
}`;
}
