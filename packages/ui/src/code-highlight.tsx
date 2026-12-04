// Adapted from shadcn/ui's highlighter (MIT).
//
// Syntax highlighting for CodeBlock, kept out of `code-block` so the
// component stays free of dependencies: only this module imports Shiki.
// No "use client": `highlightCode` runs in a Server Component, which keeps
// Shiki out of the client bundle. The client hook is in
// `use-highlighted-code`.

import type * as React from "react";
import {
  createCssVariablesTheme,
  createHighlighterCore,
  type GrammarState,
  type HighlighterCore,
  type ThemedToken,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------

/** Each grammar loads the first time a block uses it. */
const grammars = {
  bash: () => import("shiki/langs/shellscript.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  diff: () => import("shiki/langs/diff.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  javascript: () => import("shiki/langs/javascript.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  markdown: () => import("shiki/langs/markdown.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  tsx: () => import("shiki/langs/tsx.mjs"),
  typescript: () => import("shiki/langs/typescript.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
};

type Grammar = keyof typeof grammars;

const aliases: Record<string, Grammar> = {
  js: "javascript",
  md: "markdown",
  py: "python",
  sh: "bash",
  shell: "bash",
  shellscript: "bash",
  ts: "typescript",
  yml: "yaml",
  zsh: "bash",
};

/** The languages `highlightCode` and `useHighlightedCode` know, plus `ansi`. */
export const highlightLanguages = [
  ...(Object.keys(grammars) as Grammar[]),
  "ansi",
] as const;

/**
 * The grammar a language name resolves to: a listed language, an alias such
 * as `ts` or `sh`, or `ansi` for terminal output. `null` for anything else,
 * which renders as plain text.
 */
export function resolveLanguage(language: string): Grammar | "ansi" | null {
  const name = language.toLowerCase();
  if (name === "ansi") {
    return name;
  }
  if (name in grammars) {
    return name as Grammar;
  }
  return aliases[name] ?? null;
}

// ---------------------------------------------------------------------------
// Theme: Keystone's tokens, through CSS variables
// ---------------------------------------------------------------------------

const PREFIX = "--ks-code-";

/**
 * What each Shiki colour slot falls back to. Every value is a Keystone token,
 * so the colours follow the theme and dark mode with no second Shiki theme.
 * Override a slot with its variable, e.g. `--ks-code-token-keyword`. The
 * status text tokens carry the same inline fallback the components use, so
 * a theme without them still paints.
 */
const SUCCESS_TEXT = "var(--success-text, var(--success))";
const WARNING_TEXT = "var(--warning-text, var(--warning))";
const PURPLE = "color-mix(in oklab, var(--info) 50%, var(--destructive))";
const TEAL = `color-mix(in oklab, var(--info) 50%, ${SUCCESS_TEXT})`;

export const codeHighlightColors: Record<string, string> = {
  foreground: "currentColor",
  background: "transparent",
  "token-comment": "var(--muted-foreground)",
  "token-constant": "var(--info)",
  "token-function": PURPLE,
  "token-keyword": "var(--destructive)",
  "token-link": "var(--info)",
  "token-parameter": WARNING_TEXT,
  "token-punctuation": "currentColor",
  "token-string": SUCCESS_TEXT,
  "token-string-expression": SUCCESS_TEXT,
  "token-inserted": SUCCESS_TEXT,
  "token-deleted": "var(--destructive)",
  "token-changed": WARNING_TEXT,
  "ansi-foreground": "currentColor",
  "ansi-black": "currentColor",
  "ansi-red": "var(--destructive)",
  "ansi-green": SUCCESS_TEXT,
  "ansi-yellow": WARNING_TEXT,
  "ansi-blue": "var(--info)",
  "ansi-magenta": PURPLE,
  "ansi-cyan": TEAL,
  "ansi-white": "var(--muted-foreground)",
  "ansi-bright-black": "var(--muted-foreground)",
  "ansi-bright-red": "var(--destructive)",
  "ansi-bright-green": SUCCESS_TEXT,
  "ansi-bright-yellow": WARNING_TEXT,
  "ansi-bright-blue": "var(--info)",
  "ansi-bright-magenta": PURPLE,
  "ansi-bright-cyan": TEAL,
  "ansi-bright-white": "currentColor",
};

// The theme names its slots without fallbacks; `resolveColor` adds them when
// a token is rendered. Shiki dims an ANSI colour (`ESC[2m`) by rewriting
// `var(--x-ansi-red)` to `var(--x-ansi-red-dim)`, and only a bare variable
// matches, so the fallbacks cannot live in the theme.
const theme = createCssVariablesTheme({
  name: "keystone",
  variablePrefix: PREFIX,
});

// For ANSI, Shiki paints uncoloured text in the theme's foreground and dims
// that too. Naming it as an ANSI slot lets a dimmed default colour through.
// A theme of its own, not a spread of `theme`: Shiki swaps a theme's
// non-hex colours for placeholders in place, and a shared `colors` object
// would leave this one with placeholders it cannot map back.
const ansiTheme = {
  ...createCssVariablesTheme({ name: "keystone-ansi", variablePrefix: PREFIX }),
  fg: `var(${PREFIX}ansi-foreground)`,
  bg: `var(${PREFIX}background)`,
};

const VARIABLE = /^var\(--ks-code-([\w-]+?)(-dim)?\)$/;

/** A theme colour with its token fallback, dimmed by half when Shiki asks. */
export function resolveColor(color: string | undefined): string | undefined {
  const match = color ? VARIABLE.exec(color) : null;
  if (!match) {
    return color;
  }
  const [, slot, dim] = match;
  const fallback = codeHighlightColors[slot];
  const value = fallback
    ? `var(${PREFIX}${slot}, ${fallback})`
    : `var(${PREFIX}${slot})`;
  return dim ? `color-mix(in oklab, ${value} 50%, transparent)` : value;
}

/** TextMate's font style bits (`FontStyle` in `@shikijs/vscode-textmate`). */
const FontStyle = {
  Italic: 1,
  Bold: 2,
  Underline: 4,
  Strikethrough: 8,
} as const;

function hasStyle(fontStyle: number, flag: number): boolean {
  // biome-ignore lint/suspicious/noBitwiseOperators: Shiki packs font styles as bit flags
  return (fontStyle & flag) !== 0;
}

/** The inline style for one token: colour, background and font style. */
export function tokenStyle(token: ThemedToken): React.CSSProperties {
  const style: React.CSSProperties = {};
  const color = resolveColor(token.color);
  if (color) {
    style.color = color;
  }
  const background = resolveColor(token.bgColor);
  if (background) {
    style.backgroundColor = background;
  }
  const fontStyle = token.fontStyle ?? 0;
  if (fontStyle > 0) {
    if (hasStyle(fontStyle, FontStyle.Italic)) {
      style.fontStyle = "italic";
    }
    if (hasStyle(fontStyle, FontStyle.Bold)) {
      style.fontWeight = "bold";
    }
    const lines = [
      hasStyle(fontStyle, FontStyle.Underline) ? "underline" : "",
      hasStyle(fontStyle, FontStyle.Strikethrough) ? "line-through" : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (lines) {
      style.textDecoration = lines;
    }
  }
  return style;
}

// ---------------------------------------------------------------------------
// Highlighter
// ---------------------------------------------------------------------------

let shiki: Promise<HighlighterCore> | undefined;

function getShiki() {
  shiki ??= createHighlighterCore({
    themes: [theme, ansiTheme],
    langs: [],
    // Shiki's JavaScript regex engine: no WASM to fetch or instantiate.
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  return shiki;
}

export type { GrammarState };

export interface HighlightResult {
  /** One React node per line. */
  lines: React.ReactNode[];
  /** The grammar state after the last line; pass it back to continue. */
  state?: GrammarState;
}

export interface Highlighter {
  /** Tokenizes `code`, optionally continuing from an earlier `state`. */
  highlight: (code: string, state?: GrammarState) => HighlightResult;
  /** The grammar this highlighter tokenizes with. */
  language: Grammar | "ansi";
}

function renderLine(tokens: ThemedToken[]): React.ReactNode {
  return tokens.map((token, index) => (
    // Tokens are positional within a line and never reorder.
    // biome-ignore lint/suspicious/noArrayIndexKey: a token's index is its identity
    <span key={index} style={tokenStyle(token)}>
      {token.content}
    </span>
  ));
}

/**
 * Loads Shiki and the language's grammar, then returns a synchronous
 * highlighter for it. `null` for a language that is not listed.
 */
export async function loadHighlighter(
  language: string
): Promise<Highlighter | null> {
  const lang = resolveLanguage(language);
  if (!lang) {
    return null;
  }
  const core = await getShiki();
  if (lang !== "ansi" && !core.getLoadedLanguages().includes(lang)) {
    await core.loadLanguage(grammars[lang]);
  }

  return {
    language: lang,
    highlight(code, state) {
      const tokenize = (text: string) =>
        core.codeToTokens(text, {
          lang,
          theme: lang === "ansi" ? "keystone-ansi" : "keystone",
          grammarState: state,
        }).tokens;

      // ANSI has no grammar state, so each line is tokenized on its own and
      // gets the same colours whether it arrives whole or streams. Colours do
      // not carry from one line to the next.
      const tokens =
        lang === "ansi"
          ? code.split("\n").flatMap((line) => tokenize(line))
          : tokenize(code);

      return {
        lines: tokens.map(renderLine),
        state: lang === "ansi" ? undefined : core.getLastGrammarState(tokens),
      };
    },
  };
}

/**
 * Highlights `code` on the server, or anywhere async is fine: one React node
 * per line, for `CodeBlockContent`'s `lines`. `null` for a language that is
 * not listed.
 */
export async function highlightCode(
  code: string,
  language: string
): Promise<React.ReactNode[] | null> {
  const highlighter = await loadHighlighter(language);
  return highlighter
    ? highlighter.highlight(code.replace(TRAILING_NEWLINE, "")).lines
    : null;
}

const TRAILING_NEWLINE = /\n$/;
// biome-ignore lint/suspicious/noControlCharactersInRegex: ESC starts every ANSI sequence
const ANSI_SEQUENCE = /\u001b\[[\d;?]*[A-Za-z]/g;

/** Terminal output without its colour codes, for copying. */
export function stripAnsi(text: string): string {
  return text.replace(ANSI_SEQUENCE, "");
}
