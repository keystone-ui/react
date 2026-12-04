"use client";

// Adapted from shadcn/ui's useHighlightedCode (MIT).

import type * as React from "react";
import { useEffect, useMemo, useState } from "react";

import {
  type GrammarState,
  type Highlighter,
  loadHighlighter,
  resolveLanguage,
  stripAnsi,
} from "./code-highlight";

interface Loaded {
  highlighter: Highlighter | null;
  language: string;
}

interface Done {
  highlighter: Highlighter | null;
  /** The highlighted complete lines. */
  lines: React.ReactNode[];
  /** The grammar state after the last complete line. */
  state?: GrammarState;
  /** The source of the complete lines, through the last newline. */
  text: string;
}

const EMPTY: Done = { highlighter: null, lines: [], text: "" };

/**
 * Highlights `code` on the client: one React node per line, for
 * `CodeBlockContent`'s `lines`. Until Shiki and the grammar load, and for a
 * language that is not listed, it returns the plain lines.
 *
 * While the code streams, it tokenizes only the lines that are new since the
 * last render, starting from the grammar state where the last one ended, so
 * the lines already shown keep the same nodes and React skips them. The last
 * line is still being written and is tokenized on each render.
 */
export function useHighlightedCode(
  value: string,
  language: string
): React.ReactNode[] {
  // A trailing newline would render as an extra empty line.
  const code = value.endsWith("\n") ? value.slice(0, -1) : value;

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const highlighter = loaded?.language === language ? loaded.highlighter : null;

  useEffect(() => {
    let cancelled = false;
    loadHighlighter(language)
      .then((result) => {
        if (!cancelled) {
          setLoaded({ highlighter: result, language });
        }
      })
      .catch(() => {
        // A grammar that fails to load leaves the code as plain text.
        if (!cancelled) {
          setLoaded({ highlighter: null, language });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [language]);

  // Information from the previous render, updated during render: React
  // re-renders straight away with it, before the browser paints.
  const [done, setDone] = useState<Done>(EMPTY);
  let next = done;

  // A new highlighter, or code that no longer extends what was tokenized
  // (an edit, or a new stream), starts over.
  if (next.highlighter !== highlighter || !code.startsWith(next.text)) {
    next = { ...EMPTY, highlighter };
  }

  const end = code.lastIndexOf("\n") + 1;
  if (highlighter && end > next.text.length) {
    const result = highlighter.highlight(
      code.slice(next.text.length, end - 1),
      next.state
    );
    next = {
      highlighter,
      lines: [...next.lines, ...result.lines],
      state: result.state,
      text: code.slice(0, end),
    };
  }

  if (next !== done) {
    setDone(next);
  }

  const tail = code.slice(end);

  return useMemo(() => {
    if (!highlighter) {
      const plain = code.split("\n");
      // Terminal output shows its text, not its colour codes, until Shiki
      // loads, and for good if it fails to.
      return resolveLanguage(language) === "ansi"
        ? plain.map(stripAnsi)
        : plain;
    }
    return [...next.lines, highlighter.highlight(tail, next.state).lines[0]];
  }, [code, highlighter, language, next, tail]);
}
