import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { isValidElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockLine,
} from "./code-block";
import { stripAnsi } from "./code-highlight";
import { useHighlightedCode } from "./use-highlighted-code";

/** Every string the hook asked Shiki to tokenize, in order. */
const tokenized: string[] = [];

vi.mock("./code-highlight", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./code-highlight")>();
  return {
    ...actual,
    loadHighlighter: async (language: string) => {
      const highlighter = await actual.loadHighlighter(language);
      if (!highlighter) {
        return null;
      }
      return {
        ...highlighter,
        highlight: (code: string, state?: actual.GrammarState) => {
          tokenized.push(code);
          return highlighter.highlight(code, state);
        },
      };
    },
  };
});

afterEach(() => {
  tokenized.length = 0;
});

/** Whether the hook has swapped the plain strings for highlighted nodes. */
function isHighlighted(lines: React.ReactNode[]) {
  return lines.length > 0 && typeof lines[0] !== "string";
}

describe("useHighlightedCode", () => {
  it("returns the plain lines until the grammar loads, then nodes", async () => {
    const { result } = renderHook(() =>
      useHighlightedCode("const a = 1;\nconst b = 2;\n", "ts")
    );
    // A trailing newline is not an extra line.
    expect(result.current).toEqual(["const a = 1;", "const b = 2;"]);
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    expect(result.current).toHaveLength(2);
    expect(Array.isArray(result.current[0])).toBe(true);
  });

  it("keeps a language that is not listed as plain text", async () => {
    const { result } = renderHook(() => useHighlightedCode("a\nb", "cobol"));
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current).toEqual(["a", "b"]);
  });

  it("tokenizes only the new lines while code streams", async () => {
    const { result, rerender } = renderHook(
      ({ code }) => useHighlightedCode(code, "ts"),
      { initialProps: { code: "const a = 1;\nconst b" } }
    );
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    const firstLine = result.current[0];
    tokenized.length = 0;

    rerender({ code: "const a = 1;\nconst b = 2;\nconst c = 3;\ncon" });
    expect(result.current).toHaveLength(4);
    // The complete line kept its node, so React skips it.
    expect(result.current[0]).toBe(firstLine);
    // Only the lines that became complete, then the partial tail.
    expect(tokenized).toEqual(["const b = 2;\nconst c = 3;", "con"]);
    for (const line of result.current) {
      expect(Array.isArray(line) || isValidElement(line)).toBe(true);
    }
  });

  it("carries the grammar state across a streamed chunk", async () => {
    const { result, rerender } = renderHook(
      ({ code }) => useHighlightedCode(code, "ts"),
      { initialProps: { code: "/* open\n" } }
    );
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    rerender({ code: "/* open\nstill comment */\n" });
    const [token] = result.current[1] as React.ReactElement<{
      style: React.CSSProperties;
    }>[];
    expect(token.props.style.color).toBe(
      "var(--ks-code-token-comment, var(--muted-foreground))"
    );
  });

  it("starts over when the code stops extending what it tokenized", async () => {
    const { result, rerender } = renderHook(
      ({ code }) => useHighlightedCode(code, "ts"),
      { initialProps: { code: "const a = 1;\nconst b = 2;\n" } }
    );
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    tokenized.length = 0;

    rerender({ code: "let x = 1;\nlet y = 2;\n" });
    // From the first line again: the complete line, then the tail.
    expect(tokenized).toEqual(["let x = 1;", "let y = 2;"]);
  });

  it("strips colour codes from terminal output before Shiki loads", async () => {
    const output = "\u001b[32m✓\u001b[39m src/format.test.ts\n\u001b[31mfail";
    const { result } = renderHook(() => useHighlightedCode(output, "ansi"));
    // The first render, which is also the server render.
    expect(result.current).toEqual(["✓ src/format.test.ts", "fail"]);
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    // The name resolves as Shiki's does, whatever its case.
    const upper = renderHook(() => useHighlightedCode(output, "ANSI"));
    expect(upper.result.current).toEqual(["✓ src/format.test.ts", "fail"]);
  });

  it("keeps escape-like text in other languages as written", async () => {
    const code = "const red = '\u001b[31m';";
    const { result } = renderHook(() => useHighlightedCode(code, "cobol"));
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current).toEqual([code]);
  });

  it("re-highlights when the language changes", async () => {
    const { result, rerender } = renderHook(
      ({ language }) => useHighlightedCode("a: 1", language),
      { initialProps: { language: "yaml" } }
    );
    await waitFor(() => expect(isHighlighted(result.current)).toBe(true));
    rerender({ language: "cobol" });
    // The yaml highlighter is not used for the new language.
    expect(result.current).toEqual(["a: 1"]);
  });
});

describe("with CodeBlock", () => {
  it("renders highlighted lines through `lines`, keeping line features", async () => {
    const code = "const a = 1;\nconst b = 2;";
    function Highlighted() {
      const lines = useHighlightedCode(code, "ts");
      return (
        <CodeBlock code={code} highlightLines={[2]} lineNumbers>
          <CodeBlockContent lines={lines} />
        </CodeBlock>
      );
    }
    const { container } = render(<Highlighted />);
    await waitFor(() =>
      expect(container.querySelector("[data-line] span[style]")).not.toBeNull()
    );
    const rendered = container.querySelectorAll<HTMLElement>("[data-line]");
    expect(rendered).toHaveLength(2);
    expect(rendered[1].dataset.highlighted).toBe("true");
    expect(rendered[0]).toHaveTextContent("const a = 1;");
  });

  it("copies terminal output without its escape codes", async () => {
    const output = "\u001b[32mok\u001b[39m\n\u001b[31mfail\u001b[39m";
    function Terminal() {
      const lines = useHighlightedCode(output, "ansi");
      return (
        <CodeBlock code={stripAnsi(output)}>
          <CodeBlockCopyButton />
          <CodeBlockContent>
            {lines.map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: positional lines
              <CodeBlockLine key={index}>{line}</CodeBlockLine>
            ))}
          </CodeBlockContent>
        </CodeBlock>
      );
    }
    const { container } = render(<Terminal />);
    await waitFor(() =>
      expect(container.querySelector("code span[style]")).not.toBeNull()
    );
    expect(container.querySelector("code")?.textContent).not.toContain(
      "\u001b"
    );
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
      writable: true,
    });
    screen.getByRole("button", { name: "Copy code" }).click();
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("ok\nfail"));
  });
});
