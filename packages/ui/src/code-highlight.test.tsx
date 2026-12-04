// @vitest-environment node

import type * as React from "react";
import { isValidElement } from "react";
import { describe, expect, it } from "vitest";

import {
  highlightCode,
  loadHighlighter,
  resolveColor,
  resolveLanguage,
  stripAnsi,
} from "./code-highlight";

interface Token {
  style: React.CSSProperties;
  text: string;
}

/** A rendered line's tokens, as their text and inline style. */
function tokens(line: React.ReactNode): Token[] {
  return (line as React.ReactElement[]).map((node) => {
    expect(isValidElement(node)).toBe(true);
    const props = node.props as {
      children: string;
      style: React.CSSProperties;
    };
    return { style: props.style, text: props.children };
  });
}

function tokenFor(line: React.ReactNode, text: string): Token {
  const found = tokens(line).find((t) => t.text.includes(text));
  expect(found, `no token containing ${JSON.stringify(text)}`).toBeDefined();
  return found as Token;
}

const HEX = /#[0-9a-f]{3,8}\b/i;
// TypeScript strings paint the `token-string-expression` slot.
const STRING_COLOR =
  /^var\(--ks-code-token-string[\w-]*, var\(--success-text, var\(--success\)\)\)$/;
const TOKEN_COLOR = /^var\(--ks-code-[\w-]+, .+\)$/;

describe("resolveLanguage", () => {
  it("resolves listed languages, aliases and ansi, case-insensitively", () => {
    expect(resolveLanguage("tsx")).toBe("tsx");
    expect(resolveLanguage("TS")).toBe("typescript");
    expect(resolveLanguage("js")).toBe("javascript");
    expect(resolveLanguage("sh")).toBe("bash");
    expect(resolveLanguage("yml")).toBe("yaml");
    expect(resolveLanguage("ansi")).toBe("ansi");
  });

  it("returns null for a language that is not listed", () => {
    expect(resolveLanguage("cobol")).toBeNull();
  });
});

describe("resolveColor", () => {
  it("adds the token fallback to a theme slot", () => {
    expect(resolveColor("var(--ks-code-token-keyword)")).toBe(
      "var(--ks-code-token-keyword, var(--destructive))"
    );
  });

  it("dims a dimmed ANSI slot by half, keeping its fallback", () => {
    expect(resolveColor("var(--ks-code-ansi-red-dim)")).toBe(
      "color-mix(in oklab, var(--ks-code-ansi-red, var(--destructive)) 50%, transparent)"
    );
  });

  it("leaves any other colour alone", () => {
    expect(resolveColor("red")).toBe("red");
    expect(resolveColor(undefined)).toBeUndefined();
  });
});

describe("highlightCode", () => {
  it("returns one node per line, coloured from Keystone tokens only", async () => {
    const code = 'const greeting = "hello";\n\n// done\n';
    const lines = await highlightCode(code, "ts");
    expect(lines).toHaveLength(3);

    const keyword = tokenFor(lines?.[0], "const");
    expect(keyword.style.color).toBe(
      "var(--ks-code-token-keyword, var(--destructive))"
    );
    const string = tokenFor(lines?.[0], "hello");
    expect(string.style.color).toMatch(STRING_COLOR);
    expect(tokenFor(lines?.[2], "done").style.color).toBe(
      "var(--ks-code-token-comment, var(--muted-foreground))"
    );
    // The blank line is an empty token list.
    expect(lines?.[1]).toEqual([]);

    for (const line of lines ?? []) {
      for (const token of tokens(line)) {
        expect(token.style.color ?? "").not.toMatch(HEX);
        if (token.style.color) {
          expect(token.style.color).toMatch(TOKEN_COLOR);
        }
      }
    }
  });

  it("returns null for a language that is not listed", async () => {
    expect(await highlightCode("x", "cobol")).toBeNull();
  });

  it("loads each grammar it lists", async () => {
    const samples: Record<string, string> = {
      bash: "echo $HOME",
      css: ".a { color: red; }",
      diff: "+added",
      html: "<p>hi</p>",
      javascript: "let a = 1",
      json: '{"a": 1}',
      jsx: "<A b={1} />",
      markdown: "# Title",
      python: "def f(): pass",
      sql: "SELECT 1",
      tsx: "const a: number = <A />",
      typescript: "type A = string",
      yaml: "a: 1",
    };
    const results = await Promise.all(
      Object.entries(samples).map(async ([language, code]) => [
        language,
        await highlightCode(code, language),
      ])
    );
    for (const [language, lines] of results) {
      expect(lines, language as string).toHaveLength(1);
    }
  });
});

describe("ANSI", () => {
  const ESC = "\u001b";

  it("maps colours, dim, bold, underline and background to tokens", async () => {
    const output = [
      `${ESC}[31mfail${ESC}[39m plain`,
      `${ESC}[2m(4 tests)${ESC}[22m`,
      `${ESC}[2m${ESC}[32mdim green${ESC}[39m${ESC}[22m`,
      `${ESC}[1mbold${ESC}[22m ${ESC}[4munder${ESC}[24m`,
      `${ESC}[41m bg ${ESC}[49m`,
    ].join("\n");
    const lines = await highlightCode(output, "ansi");
    expect(lines).toHaveLength(5);

    expect(tokenFor(lines?.[0], "fail").style.color).toBe(
      "var(--ks-code-ansi-red, var(--destructive))"
    );
    expect(tokenFor(lines?.[0], "plain").style.color).toBe(
      "var(--ks-code-ansi-foreground, currentColor)"
    );
    // Dim on the default colour is not dropped.
    expect(tokenFor(lines?.[1], "(4 tests)").style.color).toBe(
      "color-mix(in oklab, var(--ks-code-ansi-foreground, currentColor) 50%, transparent)"
    );
    expect(tokenFor(lines?.[2], "dim green").style.color).toBe(
      "color-mix(in oklab, var(--ks-code-ansi-green, var(--success-text, var(--success))) 50%, transparent)"
    );
    expect(tokenFor(lines?.[3], "bold").style.fontWeight).toBe("bold");
    expect(tokenFor(lines?.[3], "under").style.textDecoration).toBe(
      "underline"
    );
    expect(tokenFor(lines?.[4], "bg").style.backgroundColor).toBe(
      "var(--ks-code-ansi-red, var(--destructive))"
    );
    // No escape code reaches the text.
    for (const line of lines ?? []) {
      for (const token of tokens(line)) {
        expect(token.text).not.toContain(ESC);
      }
    }
  });

  it("colours a line the same whether it arrives whole or line by line", async () => {
    const highlighter = await loadHighlighter("ansi");
    const first = `${ESC}[32mok${ESC}[39m`;
    const second = `${ESC}[31mno${ESC}[39m`;
    const whole = highlighter?.highlight(`${first}\n${second}`).lines;
    const streamed = [
      ...(highlighter?.highlight(first).lines ?? []),
      ...(highlighter?.highlight(second).lines ?? []),
    ];
    expect(streamed.map(tokens)).toEqual(whole?.map(tokens));
  });

  it("strips escape codes for copying", () => {
    expect(stripAnsi(`${ESC}[1m${ESC}[31mred${ESC}[39m${ESC}[22m done`)).toBe(
      "red done"
    );
  });
});

describe("streaming tokenization", () => {
  it("continues a multi-line construct from the returned grammar state", async () => {
    const highlighter = await loadHighlighter("typescript");
    const code = "/* a\n   b */\nconst c = 1;";
    const whole = highlighter?.highlight(code).lines ?? [];

    const head = highlighter?.highlight("/* a");
    const rest = highlighter?.highlight("   b */\nconst c = 1;", head?.state);
    const streamed = [...(head?.lines ?? []), ...(rest?.lines ?? [])];

    expect(streamed.map(tokens)).toEqual(whole.map(tokens));
    // Without the state the second line would not read as a comment.
    expect(tokenFor(streamed[1], "b").style.color).toBe(
      "var(--ks-code-token-comment, var(--muted-foreground))"
    );
  });
});
