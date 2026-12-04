/**
 * Theme data for the Keystone UI Theme Builder.
 *
 * Two independent axes:
 *   1. Base color (gray scale) — structural tokens
 *   2. Primary color (accent)  — brand tokens
 *
 * All values are OKLCH, sourced from Tailwind CSS v4 color scales.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BaseColorTokens {
  "--accent": string;
  "--accent-foreground": string;
  "--background": string;
  "--border": string;
  "--border-muted": string;
  "--card": string;
  "--card-foreground": string;
  "--foreground": string;
  "--input": string;
  "--input-bg": string;
  "--muted": string;
  "--muted-foreground": string;
  "--popover": string;
  "--popover-foreground": string;
  "--popup-ring": string;
  "--secondary": string;
  "--secondary-foreground": string;
  "--secondary-hover": string;
  "--skeleton-shimmer": string;
}

export interface BaseColor {
  dark: BaseColorTokens;
  id: BaseColorId;
  label: string;
  light: BaseColorTokens;
}

export interface PrimaryPreset {
  chroma: number;
  darkChroma: number;
  darkHue: number;
  /** Dark-mode OKLCH overrides (lighter variant for dark backgrounds) */
  darkLightness: number;
  hue: number;
  id: PrimaryPresetId;
  label: string;
  lightness: number;
  /** Representative swatch color (light mode) */
  swatch: string;
}

// ---------------------------------------------------------------------------
// IDs
// ---------------------------------------------------------------------------

export const baseColorIds = [
  "zinc",
  "slate",
  "stone",
  "gray",
  "neutral",
  "mauve",
  "olive",
  "mist",
  "taupe",
] as const;
export type BaseColorId = (typeof baseColorIds)[number];

export const primaryPresetIds = [
  "zinc",
  "blue",
  "green",
  "orange",
  "red",
  "rose",
  "violet",
  "emerald",
  "cyan",
] as const;
export type PrimaryPresetId = (typeof primaryPresetIds)[number];

// ---------------------------------------------------------------------------
// Base Colors (gray scales)
// ---------------------------------------------------------------------------

export const baseColors: Record<BaseColorId, BaseColor> = {
  zinc: {
    id: "zinc",
    label: "Zinc",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.141 0.005 285.823)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.141 0.005 285.823)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.141 0.005 285.823)",
      "--secondary": "oklch(0.967 0.001 286.375)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.21 0.006 285.885)",
      "--muted": "oklch(0.967 0.001 286.375)",
      "--muted-foreground": "oklch(0.552 0.016 285.938)",
      "--accent": "oklch(0.967 0.001 286.375)",
      "--accent-foreground": "oklch(0.21 0.006 285.885)",
      "--border": "oklch(0.92 0.004 286.32)",
      "--border-muted": "oklch(0.92 0.004 286.32 / 0.5)",
      "--popup-ring": "oklch(0.92 0.004 286.32 / 0.1)",
      "--input": "oklch(0.92 0.004 286.32)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.141 0.005 285.823)",
      "--foreground": "oklch(0.985 0 0)",
      "--card": "oklch(0.21 0.006 285.885)",
      "--card-foreground": "oklch(0.985 0 0)",
      "--popover": "oklch(0.21 0.006 285.885)",
      "--popover-foreground": "oklch(0.985 0 0)",
      "--secondary": "oklch(0.274 0.006 286.033)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.985 0 0)",
      "--muted": "oklch(0.274 0.006 286.033)",
      "--muted-foreground": "oklch(0.705 0.015 286.067)",
      "--accent": "oklch(0.274 0.006 286.033)",
      "--accent-foreground": "oklch(0.985 0 0)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  slate: {
    id: "slate",
    label: "Slate",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.129 0.042 264.695)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.129 0.042 264.695)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.129 0.042 264.695)",
      "--secondary": "oklch(0.968 0.007 247.896)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.208 0.042 265.755)",
      "--muted": "oklch(0.968 0.007 247.896)",
      "--muted-foreground": "oklch(0.554 0.046 257.417)",
      "--accent": "oklch(0.968 0.007 247.896)",
      "--accent-foreground": "oklch(0.208 0.042 265.755)",
      "--border": "oklch(0.929 0.013 255.508)",
      "--border-muted": "oklch(0.929 0.013 255.508 / 0.5)",
      "--popup-ring": "oklch(0.929 0.013 255.508 / 0.1)",
      "--input": "oklch(0.929 0.013 255.508)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.129 0.042 264.695)",
      "--foreground": "oklch(0.984 0.003 247.858)",
      "--card": "oklch(0.208 0.042 265.755)",
      "--card-foreground": "oklch(0.984 0.003 247.858)",
      "--popover": "oklch(0.208 0.042 265.755)",
      "--popover-foreground": "oklch(0.984 0.003 247.858)",
      "--secondary": "oklch(0.279 0.041 260.031)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.984 0.003 247.858)",
      "--muted": "oklch(0.279 0.041 260.031)",
      "--muted-foreground": "oklch(0.704 0.04 256.788)",
      "--accent": "oklch(0.279 0.041 260.031)",
      "--accent-foreground": "oklch(0.984 0.003 247.858)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  stone: {
    id: "stone",
    label: "Stone",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.147 0.004 49.25)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.147 0.004 49.25)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.147 0.004 49.25)",
      "--secondary": "oklch(0.97 0.001 106.424)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.216 0.006 56.043)",
      "--muted": "oklch(0.97 0.001 106.424)",
      "--muted-foreground": "oklch(0.553 0.013 58.071)",
      "--accent": "oklch(0.97 0.001 106.424)",
      "--accent-foreground": "oklch(0.216 0.006 56.043)",
      "--border": "oklch(0.923 0.003 48.717)",
      "--border-muted": "oklch(0.923 0.003 48.717 / 0.5)",
      "--popup-ring": "oklch(0.923 0.003 48.717 / 0.1)",
      "--input": "oklch(0.923 0.003 48.717)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.147 0.004 49.25)",
      "--foreground": "oklch(0.985 0.001 106.423)",
      "--card": "oklch(0.216 0.006 56.043)",
      "--card-foreground": "oklch(0.985 0.001 106.423)",
      "--popover": "oklch(0.216 0.006 56.043)",
      "--popover-foreground": "oklch(0.985 0.001 106.423)",
      "--secondary": "oklch(0.268 0.007 34.298)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.985 0.001 106.423)",
      "--muted": "oklch(0.268 0.007 34.298)",
      "--muted-foreground": "oklch(0.709 0.01 56.259)",
      "--accent": "oklch(0.268 0.007 34.298)",
      "--accent-foreground": "oklch(0.985 0.001 106.423)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  gray: {
    id: "gray",
    label: "Gray",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.13 0.028 261.692)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.13 0.028 261.692)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.13 0.028 261.692)",
      "--secondary": "oklch(0.967 0.003 264.542)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.21 0.034 264.665)",
      "--muted": "oklch(0.967 0.003 264.542)",
      "--muted-foreground": "oklch(0.551 0.027 264.364)",
      "--accent": "oklch(0.967 0.003 264.542)",
      "--accent-foreground": "oklch(0.21 0.034 264.665)",
      "--border": "oklch(0.928 0.006 264.531)",
      "--border-muted": "oklch(0.928 0.006 264.531 / 0.5)",
      "--popup-ring": "oklch(0.928 0.006 264.531 / 0.1)",
      "--input": "oklch(0.928 0.006 264.531)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.13 0.028 261.692)",
      "--foreground": "oklch(0.985 0.002 247.839)",
      "--card": "oklch(0.21 0.034 264.665)",
      "--card-foreground": "oklch(0.985 0.002 247.839)",
      "--popover": "oklch(0.21 0.034 264.665)",
      "--popover-foreground": "oklch(0.985 0.002 247.839)",
      "--secondary": "oklch(0.278 0.033 256.848)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.985 0.002 247.839)",
      "--muted": "oklch(0.278 0.033 256.848)",
      "--muted-foreground": "oklch(0.707 0.022 261.325)",
      "--accent": "oklch(0.278 0.033 256.848)",
      "--accent-foreground": "oklch(0.985 0.002 247.839)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  neutral: {
    id: "neutral",
    label: "Neutral",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.145 0 0)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.145 0 0)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.145 0 0)",
      "--secondary": "oklch(0.97 0 0)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.205 0 0)",
      "--muted": "oklch(0.97 0 0)",
      "--muted-foreground": "oklch(0.556 0 0)",
      "--accent": "oklch(0.97 0 0)",
      "--accent-foreground": "oklch(0.205 0 0)",
      "--border": "oklch(0.922 0 0)",
      "--border-muted": "oklch(0.922 0 0 / 0.5)",
      "--popup-ring": "oklch(0.922 0 0 / 0.1)",
      "--input": "oklch(0.922 0 0)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.145 0 0)",
      "--foreground": "oklch(0.985 0 0)",
      "--card": "oklch(0.205 0 0)",
      "--card-foreground": "oklch(0.985 0 0)",
      "--popover": "oklch(0.205 0 0)",
      "--popover-foreground": "oklch(0.985 0 0)",
      "--secondary": "oklch(0.269 0 0)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.985 0 0)",
      "--muted": "oklch(0.269 0 0)",
      "--muted-foreground": "oklch(0.708 0 0)",
      "--accent": "oklch(0.269 0 0)",
      "--accent-foreground": "oklch(0.985 0 0)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  // Mauve, olive, mist and taupe are shadcn's base colors mapped onto these
  // tokens, the same values as packages/ui/registry/themes/<name>.json. Two
  // olive steps are darker than shadcn's, to clear 4.5:1:
  //   - light --muted-foreground 0.58 -> 0.56: 4.26 -> 4.63 on white;
  //   - dark --secondary/--muted/--accent 0.286 -> 0.274: a soft red Badge
  //     on a selected (bg-muted) table row measured 4.43 -> 4.60.
  mauve: {
    id: "mauve",
    label: "Mauve",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.145 0.008 326)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.145 0.008 326)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.145 0.008 326)",
      "--secondary": "oklch(0.96 0.003 325.6)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.212 0.019 322.12)",
      "--muted": "oklch(0.96 0.003 325.6)",
      "--muted-foreground": "oklch(0.542 0.034 322.5)",
      "--accent": "oklch(0.96 0.003 325.6)",
      "--accent-foreground": "oklch(0.212 0.019 322.12)",
      "--border": "oklch(0.922 0.005 325.62)",
      "--border-muted": "oklch(0.922 0.005 325.62 / 0.5)",
      "--popup-ring": "oklch(0.922 0.005 325.62 / 0.1)",
      "--input": "oklch(0.922 0.005 325.62)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.145 0.008 326)",
      "--foreground": "oklch(0.985 0 0)",
      "--card": "oklch(0.212 0.019 322.12)",
      "--card-foreground": "oklch(0.985 0 0)",
      "--popover": "oklch(0.212 0.019 322.12)",
      "--popover-foreground": "oklch(0.985 0 0)",
      "--secondary": "oklch(0.263 0.024 320.12)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.985 0 0)",
      "--muted": "oklch(0.263 0.024 320.12)",
      "--muted-foreground": "oklch(0.711 0.019 323.02)",
      "--accent": "oklch(0.263 0.024 320.12)",
      "--accent-foreground": "oklch(0.985 0 0)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  olive: {
    id: "olive",
    label: "Olive",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.153 0.006 107.1)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.153 0.006 107.1)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.153 0.006 107.1)",
      "--secondary": "oklch(0.966 0.005 106.5)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.228 0.013 107.4)",
      "--muted": "oklch(0.966 0.005 106.5)",
      "--muted-foreground": "oklch(0.56 0.031 107.3)",
      "--accent": "oklch(0.966 0.005 106.5)",
      "--accent-foreground": "oklch(0.228 0.013 107.4)",
      "--border": "oklch(0.93 0.007 106.5)",
      "--border-muted": "oklch(0.93 0.007 106.5 / 0.5)",
      "--popup-ring": "oklch(0.93 0.007 106.5 / 0.1)",
      "--input": "oklch(0.93 0.007 106.5)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.153 0.006 107.1)",
      "--foreground": "oklch(0.988 0.003 106.5)",
      "--card": "oklch(0.228 0.013 107.4)",
      "--card-foreground": "oklch(0.988 0.003 106.5)",
      "--popover": "oklch(0.228 0.013 107.4)",
      "--popover-foreground": "oklch(0.988 0.003 106.5)",
      "--secondary": "oklch(0.274 0.016 107.4)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.988 0.003 106.5)",
      "--muted": "oklch(0.274 0.016 107.4)",
      "--muted-foreground": "oklch(0.737 0.021 106.9)",
      "--accent": "oklch(0.274 0.016 107.4)",
      "--accent-foreground": "oklch(0.988 0.003 106.5)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  mist: {
    id: "mist",
    label: "Mist",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.148 0.004 228.8)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.148 0.004 228.8)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.148 0.004 228.8)",
      "--secondary": "oklch(0.963 0.002 197.1)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.218 0.008 223.9)",
      "--muted": "oklch(0.963 0.002 197.1)",
      "--muted-foreground": "oklch(0.56 0.021 213.5)",
      "--accent": "oklch(0.963 0.002 197.1)",
      "--accent-foreground": "oklch(0.218 0.008 223.9)",
      "--border": "oklch(0.925 0.005 214.3)",
      "--border-muted": "oklch(0.925 0.005 214.3 / 0.5)",
      "--popup-ring": "oklch(0.925 0.005 214.3 / 0.1)",
      "--input": "oklch(0.925 0.005 214.3)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.148 0.004 228.8)",
      "--foreground": "oklch(0.987 0.002 197.1)",
      "--card": "oklch(0.218 0.008 223.9)",
      "--card-foreground": "oklch(0.987 0.002 197.1)",
      "--popover": "oklch(0.218 0.008 223.9)",
      "--popover-foreground": "oklch(0.987 0.002 197.1)",
      "--secondary": "oklch(0.275 0.011 216.9)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.987 0.002 197.1)",
      "--muted": "oklch(0.275 0.011 216.9)",
      "--muted-foreground": "oklch(0.723 0.014 214.4)",
      "--accent": "oklch(0.275 0.011 216.9)",
      "--accent-foreground": "oklch(0.987 0.002 197.1)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },

  taupe: {
    id: "taupe",
    label: "Taupe",
    light: {
      "--background": "oklch(1 0 0)",
      "--foreground": "oklch(0.147 0.004 49.3)",
      "--card": "oklch(1 0 0)",
      "--card-foreground": "oklch(0.147 0.004 49.3)",
      "--popover": "oklch(1 0 0)",
      "--popover-foreground": "oklch(0.147 0.004 49.3)",
      "--secondary": "oklch(0.96 0.002 17.2)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, black)",
      "--secondary-foreground": "oklch(0.214 0.009 43.1)",
      "--muted": "oklch(0.96 0.002 17.2)",
      "--muted-foreground": "oklch(0.547 0.021 43.1)",
      "--accent": "oklch(0.96 0.002 17.2)",
      "--accent-foreground": "oklch(0.214 0.009 43.1)",
      "--border": "oklch(0.922 0.005 34.3)",
      "--border-muted": "oklch(0.922 0.005 34.3 / 0.5)",
      "--popup-ring": "oklch(0.922 0.005 34.3 / 0.1)",
      "--input": "oklch(0.922 0.005 34.3)",
      "--input-bg": "transparent",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.06)",
    },
    dark: {
      "--background": "oklch(0.147 0.004 49.3)",
      "--foreground": "oklch(0.986 0.002 67.8)",
      "--card": "oklch(0.214 0.009 43.1)",
      "--card-foreground": "oklch(0.986 0.002 67.8)",
      "--popover": "oklch(0.214 0.009 43.1)",
      "--popover-foreground": "oklch(0.986 0.002 67.8)",
      "--secondary": "oklch(0.268 0.011 36.5)",
      "--secondary-hover": "color-mix(in oklch, var(--secondary) 97%, white)",
      "--secondary-foreground": "oklch(0.986 0.002 67.8)",
      "--muted": "oklch(0.268 0.011 36.5)",
      "--muted-foreground": "oklch(0.714 0.014 41.2)",
      "--accent": "oklch(0.268 0.011 36.5)",
      "--accent-foreground": "oklch(0.986 0.002 67.8)",
      "--border": "oklch(1 0 0 / 10%)",
      "--border-muted": "oklch(1 0 0 / 5%)",
      "--popup-ring": "oklch(1 0 0 / 3%)",
      "--input": "oklch(1 0 0 / 10%)",
      "--input-bg": "oklch(1 0 0 / 3%)",
      "--skeleton-shimmer": "oklch(1 0 0 / 0.1)",
    },
  },
};

// ---------------------------------------------------------------------------
// Primary Color Presets
// ---------------------------------------------------------------------------

export const primaryPresets: Record<PrimaryPresetId, PrimaryPreset> = {
  zinc: {
    id: "zinc",
    label: "Zinc",
    swatch: "oklch(0.141 0.005 285.823)",
    lightness: 0.21,
    chroma: 0.006,
    hue: 285.885,
    darkLightness: 0.92,
    darkChroma: 0.004,
    darkHue: 286.32,
  },
  blue: {
    id: "blue",
    label: "Blue",
    swatch: "oklch(0.546 0.245 262.881)",
    lightness: 0.546,
    chroma: 0.245,
    hue: 262.881,
    darkLightness: 0.666,
    darkChroma: 0.245,
    darkHue: 262.881,
  },
  green: {
    id: "green",
    label: "Green",
    swatch: "oklch(0.627 0.194 149.214)",
    lightness: 0.627,
    chroma: 0.194,
    hue: 149.214,
    darkLightness: 0.747,
    darkChroma: 0.194,
    darkHue: 149.214,
  },
  orange: {
    id: "orange",
    label: "Orange",
    swatch: "oklch(0.646 0.222 41.116)",
    lightness: 0.646,
    chroma: 0.222,
    hue: 41.116,
    darkLightness: 0.766,
    darkChroma: 0.222,
    darkHue: 41.116,
  },
  red: {
    id: "red",
    label: "Red",
    swatch: "oklch(0.577 0.245 27.325)",
    lightness: 0.577,
    chroma: 0.245,
    hue: 27.325,
    darkLightness: 0.697,
    darkChroma: 0.245,
    darkHue: 27.325,
  },
  rose: {
    id: "rose",
    label: "Rose",
    swatch: "oklch(0.586 0.253 17.585)",
    lightness: 0.586,
    chroma: 0.253,
    hue: 17.585,
    darkLightness: 0.706,
    darkChroma: 0.253,
    darkHue: 17.585,
  },
  violet: {
    id: "violet",
    label: "Violet",
    swatch: "oklch(0.541 0.281 293.009)",
    lightness: 0.541,
    chroma: 0.281,
    hue: 293.009,
    darkLightness: 0.661,
    darkChroma: 0.281,
    darkHue: 293.009,
  },
  emerald: {
    id: "emerald",
    label: "Emerald",
    swatch: "oklch(0.596 0.145 163.225)",
    lightness: 0.596,
    chroma: 0.145,
    hue: 163.225,
    darkLightness: 0.716,
    darkChroma: 0.145,
    darkHue: 163.225,
  },
  cyan: {
    id: "cyan",
    label: "Cyan",
    swatch: "oklch(0.609 0.126 221.723)",
    lightness: 0.609,
    chroma: 0.126,
    hue: 221.723,
    darkLightness: 0.729,
    darkChroma: 0.126,
    darkHue: 221.723,
  },
};

// ---------------------------------------------------------------------------
// Destructive (fixed — not user-configurable)
// ---------------------------------------------------------------------------

export const destructiveTokens = {
  light: {
    "--destructive": "oklch(0.54 0.245 27.325)",
    "--destructive-foreground": "oklch(0.971 0.013 17.38)",
  },
  dark: {
    "--destructive": "oklch(0.704 0.191 22.216)",
    "--destructive-foreground": "oklch(0.258 0.092 26.042)",
  },
};

// ---------------------------------------------------------------------------
// Status tones (fixed — not user-configurable, exactly like destructive)
// ---------------------------------------------------------------------------

export const statusTokens = {
  light: {
    "--success": "oklch(0.627 0.194 149.214)",
    "--success-foreground": "oklch(0.266 0.065 152.934)",
    "--warning": "oklch(0.769 0.188 70.08)",
    // Deliberately dark: near-white on amber-500 is ~1.9:1, a WCAG failure.
    "--warning-foreground": "oklch(0.279 0.077 45.635)",
    "--info": "oklch(0.546 0.245 262.881)",
    "--info-foreground": "oklch(0.97 0.014 254.604)",
    // Text and icon colour on the page. The fills above are under AA as
    // text in light mode; --info is dark enough as it is.
    "--success-text": "oklch(0.527 0.154 150.069)",
    "--warning-text": "oklch(0.536 0.163 48.998)",
  },
  dark: {
    "--success": "oklch(0.723 0.19 149.579)",
    "--success-foreground": "oklch(0.266 0.065 152.934)",
    "--warning": "oklch(0.828 0.189 84.429)",
    "--warning-foreground": "oklch(0.279 0.077 45.635)",
    "--info": "oklch(0.707 0.165 254.624)",
    "--info-foreground": "oklch(0.282 0.091 267.935)",
    "--success-text": "oklch(0.723 0.19 149.579)",
    "--warning-text": "oklch(0.828 0.189 84.429)",
  },
};

// ---------------------------------------------------------------------------
// Sidebar surface (aliases — follow whatever the builder produces)
// ---------------------------------------------------------------------------

/**
 * Keystone ships no sidebar; consumers install shadcn's, which reads these.
 * They are aliases rather than literals so a generated theme carries them
 * without the builder having to compute anything: `var(--primary)` resolves
 * against whatever primary the user just picked. Only `--sidebar` differs
 * between modes, because its formula differs rather than its inputs.
 */
export const sidebarTokens = {
  light: {
    "--sidebar":
      "color-mix(in oklch, var(--background) 97%, var(--foreground))",
    "--sidebar-foreground": "var(--foreground)",
    "--sidebar-primary": "var(--primary)",
    "--sidebar-primary-foreground": "var(--primary-foreground)",
    "--sidebar-accent": "var(--accent)",
    "--sidebar-accent-foreground": "var(--accent-foreground)",
    "--sidebar-border": "var(--border)",
    "--sidebar-ring": "var(--ring)",
  },
  dark: {
    "--sidebar": "var(--card)",
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Calculate foreground color for a given primary color.
 * Uses OKLCH perceptual lightness: > 0.65 gets dark text, otherwise white.
 */
export function calculatePrimaryForeground(
  lightness: number,
  chroma: number,
  hue: number
): string {
  if (lightness > 0.65) {
    return `oklch(0.15 ${Math.min(chroma * 0.2, 0.03).toFixed(4)} ${hue.toFixed(2)})`;
  }
  return "oklch(0.985 0 0)";
}

/**
 * Find which preset matches the given OKLCH values, if any.
 */
export function findMatchingPreset(
  lightness: number,
  chroma: number,
  hue: number
): PrimaryPresetId | undefined {
  for (const preset of Object.values(primaryPresets)) {
    if (
      Math.abs(preset.lightness - lightness) < 0.001 &&
      Math.abs(preset.chroma - chroma) < 0.001 &&
      Math.abs(preset.hue - hue) < 0.01
    ) {
      return preset.id;
    }
  }
}
