import {
  compactDensityVars,
  type FontConfig,
  fontMap,
  radiusCssMap,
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
 * font, and the `--ks-control-*` ladder only for compact density, both in
 * `:root` alone. A theme with neither resolves to exactly what a k1 code
 * always has.
 */
export function resolveThemeVars(settings: ThemeSettings) {
  const { base, primaryL, primaryC, primaryH, radius, font, heading, density } =
    settings;

  const baseColor = baseColors[base];

  const primaryValue = `oklch(${primaryL} ${primaryC} ${primaryH})`;
  const primaryFg = calculatePrimaryForeground(primaryL, primaryC, primaryH);

  const dark = resolveDarkPrimary(primaryL, primaryC, primaryH);
  const darkPrimaryValue = `oklch(${dark.l} ${dark.c} ${dark.h})`;
  const darkPrimaryFg = calculatePrimaryForeground(dark.l, dark.c, dark.h);

  const fontConfig = fontMap[font as keyof typeof fontMap] ?? fontMap.inter;
  const headingConfig = heading === font ? null : fontMap[heading];

  const radiusValue =
    radius === "default"
      ? DEFAULT_RADIUS
      : radiusCssMap[radius as keyof typeof radiusCssMap];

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
    ...(density === "compact" ? compactDensityVars : {}),
  };

  const darkVars: Record<string, string> = {
    ...baseColor.dark,
    "--primary": darkPrimaryValue,
    "--primary-foreground": darkPrimaryFg,
    "--ring": darkPrimaryValue,
    ...destructiveTokens.dark,
    ...statusTokens.dark,
    ...sidebarTokens.dark,
  };

  return { darkVars, fontConfig, headingConfig, lightVars };
}

/** How to load a separate heading font, beside the body font. */
function headingFontComment(heading: FontConfig): string {
  return `
 *
 * Heading font: ${heading.label} (--font-heading, read by Card, Modal,
 * Drawer, AlertDialog, Empty and Questionnaire titles and ks-typeset h1-h4)
 * - Next.js: load it beside the body font and put both variables on <html>
 *     import { ${heading.nextFontImport} } from "next/font/google";
 *     const heading = ${heading.nextFontImport}({ subsets: ["latin"], variable: "${heading.variable}" });
 *     <html className={\`\${font.variable} \${heading.variable}\`}>
 * - Other: add a second link to your <head>:
 *     <link href="${heading.cdnUrl}" rel="stylesheet">`;
}

const COMPACT_DENSITY_COMMENT = `
 *
 * Density: compact. The --ks-control-* values in :root are the ones the
 * density/compact registry item sets, so install one or the other.`;

/**
 * Generate copy-pasteable CSS that users add to their global.css.
 */
export function generateCssOutput(state: ThemeSettings): string {
  const { darkVars, fontConfig, headingConfig, lightVars } =
    resolveThemeVars(state);
  const notes =
    (headingConfig ? headingFontComment(headingConfig) : "") +
    (state.density === "compact" ? COMPACT_DENSITY_COMMENT : "");

  const indent = "  ";
  const lightBlock = Object.entries(lightVars)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");

  const darkBlock = Object.entries(darkVars)
    .map(([k, v]) => `${indent}${k}: ${v};`)
    .join("\n");

  return `/*
 * Keystone UI Theme
 * Replace your global.css with this file.
 *
 * Font: ${fontConfig.label}
 * - Next.js: load via next/font/google and apply the CSS variable to <html>
 *     import { ${fontConfig.nextFontImport} } from "next/font/google";
 *     const font = ${fontConfig.nextFontImport}({ subsets: ["latin"], variable: "${fontConfig.variable}" });
 *     <html className={font.variable}>
 * - Other: add to your <head>:
 *     <link href="${fontConfig.cdnUrl}" rel="stylesheet">${notes}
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
