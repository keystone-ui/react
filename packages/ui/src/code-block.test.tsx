import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "./code-block";

const SOURCE = `import { Button } from "@/components/ui/button"

export function Save() {
  return <Button>Save</Button>
}
`;

const LEADING_DIGIT = /^\d/;

function lines(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>("[data-line]")];
}

describe("CodeBlock", () => {
  it("renders one line per source line, ignoring the trailing newline", () => {
    const { container } = render(
      <CodeBlock code={SOURCE}>
        <CodeBlockContent />
      </CodeBlock>
    );
    const rendered = lines(container);
    expect(rendered).toHaveLength(5);
    expect(rendered[0]).toHaveTextContent(
      'import { Button } from "@/components/ui/button"'
    );
    // An empty line keeps its height.
    expect(rendered[1].textContent).toBe(" ");
  });

  it("copies the whole code, not the rendered lines", async () => {
    render(
      <CodeBlock code={SOURCE}>
        <CodeBlockHeader>
          <CodeBlockTitle>save.tsx</CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent />
      </CodeBlock>
    );
    expect(screen.getByText("save.tsx")).toHaveAttribute(
      "data-slot",
      "code-block-title"
    );
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
      writable: true,
    });
    await userEvent.click(screen.getByRole("button", { name: "Copy code" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(SOURCE));
  });

  it("marks highlighted lines", () => {
    const { container } = render(
      <CodeBlock code={SOURCE} highlightLines={[4]}>
        <CodeBlockContent />
      </CodeBlock>
    );
    const highlighted = lines(container).filter((l) => l.dataset.highlighted);
    expect(highlighted.map((l) => l.dataset.line)).toEqual(["4"]);
    expect(highlighted[0]).toHaveClass("bg-accent");
  });

  it("reads +/- prefixes as diff lines only in diff mode", () => {
    const patch = "-const a = 1\n+const a = 2\n const b = 3";
    const { container, rerender } = render(
      <CodeBlock code={patch} diff>
        <CodeBlockContent />
      </CodeBlock>
    );
    expect(lines(container).map((l) => l.dataset.diff)).toEqual([
      "remove",
      "add",
      undefined,
    ]);
    expect(lines(container)[1]).toHaveClass("bg-success/10");

    rerender(
      <CodeBlock code={patch}>
        <CodeBlockContent />
      </CodeBlock>
    );
    expect(lines(container).every((l) => l.dataset.diff === undefined)).toBe(
      true
    );
  });

  it("numbers lines with a CSS counter, so the numbers are never copied", () => {
    const { container } = render(
      <CodeBlock code={SOURCE} lineNumbers>
        <CodeBlockContent />
      </CodeBlock>
    );
    const pre = container.querySelector("pre");
    expect(pre).toHaveAttribute("data-line-numbers");
    expect(lines(container)[0].textContent).not.toMatch(LEADING_DIGIT);
    expect(lines(container)[0].className).toContain("counter(code-line)");
  });

  it("wraps on request and is a focusable scroll region otherwise", () => {
    const { container } = render(
      <CodeBlock code={SOURCE} wrap>
        <CodeBlockContent />
      </CodeBlock>
    );
    const pre = container.querySelector("pre");
    expect(pre).toHaveClass("whitespace-pre-wrap");
    expect(pre).toHaveAttribute("tabindex", "0");
  });

  it("renders highlighted markup passed as children instead of lines", () => {
    const { container } = render(
      <CodeBlock code={SOURCE}>
        <CodeBlockContent>
          <span className="token keyword">import</span>
        </CodeBlockContent>
      </CodeBlock>
    );
    expect(lines(container)).toHaveLength(0);
    expect(container.querySelector(".token")).toHaveTextContent("import");
  });

  it("throws a clear error outside CodeBlock", () => {
    expect(() => render(<CodeBlockContent />)).toThrow(
      "CodeBlockContent must be used within <CodeBlock>."
    );
  });

  it("reads left to right and stays a tab stop on any page", () => {
    const { container } = render(
      <div dir="rtl">
        <CodeBlock code={SOURCE}>
          <CodeBlockContent />
        </CodeBlock>
      </div>
    );
    const pre = container.querySelector("pre");
    expect(pre).toHaveAttribute("dir", "ltr");
    expect(pre).toHaveAttribute("tabindex", "0");
  });

  it("numbers from startLine, highlights by that number and widens the gutter", () => {
    const { container } = render(
      <CodeBlock
        code={"a\nb\nc"}
        highlightLines={[99]}
        lineNumbers
        startLine={98}
      >
        <CodeBlockContent />
      </CodeBlock>
    );
    const pre = container.querySelector("pre") as HTMLElement;
    expect(pre.style.counterReset).toBe("code-line 97");
    // 98 to 100: three digits.
    expect(pre.style.getPropertyValue("--code-block-gutter")).toBe("3ch");
    expect(lines(container).map((l) => l.dataset.line)).toEqual([
      "98",
      "99",
      "100",
    ]);
    expect(lines(container)[1].dataset.highlighted).toBe("true");
  });

  it("leaves the counter to its class when lines start at 1", () => {
    const { container } = render(
      <CodeBlock code={SOURCE} lineNumbers>
        <CodeBlockContent />
      </CodeBlock>
    );
    const pre = container.querySelector("pre") as HTMLElement;
    expect(pre.style.counterReset).toBe("");
    expect(pre.style.getPropertyValue("--code-block-gutter")).toBe("2ch");
  });

  it("tints the destructive variant with tokens", () => {
    const { container } = render(
      <CodeBlock code="Error: ENOENT" variant="destructive">
        <CodeBlockHeader>
          <CodeBlockTitle>Tool failed</CodeBlockTitle>
        </CodeBlockHeader>
        <CodeBlockContent />
      </CodeBlock>
    );
    const root = container.querySelector("[data-slot='code-block']");
    expect(root).toHaveAttribute("data-variant", "destructive");
    expect(root).toHaveClass("border-destructive/30", "text-destructive");
    expect(root).not.toHaveClass("bg-muted/40");
  });

  it("defaults the variant, keeping the original surface", () => {
    const { container } = render(
      <CodeBlock code="x">
        <CodeBlockContent />
      </CodeBlock>
    );
    const root = container.querySelector("[data-slot='code-block']");
    expect(root).toHaveAttribute("data-variant", "default");
    expect(root).toHaveClass("bg-muted/40", "border-border");
  });

  it("renders a footer below the content", () => {
    render(
      <CodeBlock code="x">
        <CodeBlockContent />
        <CodeBlockFooter>
          <button type="button">Show more</button>
        </CodeBlockFooter>
      </CodeBlock>
    );
    const footer = screen.getByRole("button", { name: "Show more" })
      .parentElement as HTMLElement;
    expect(footer).toHaveAttribute("data-slot", "code-block-footer");
    expect(footer.previousElementSibling?.tagName).toBe("PRE");
    // A URL or path in a status wraps instead of spilling out of the row.
    expect(footer).toHaveClass("wrap-anywhere");
  });

  describe("CodeBlockLine", () => {
    function build(variant?: "added" | "removed" | "highlighted") {
      return render(
        <CodeBlock code="ignored" lineNumbers>
          <CodeBlockContent>
            <CodeBlockLine variant={variant}>const a = 1;</CodeBlockLine>
            <CodeBlockLine />
          </CodeBlockContent>
        </CodeBlock>
      );
    }

    it("takes the variant's tint and a marker the text does not hold", () => {
      const added = build("added").container.querySelector<HTMLElement>(
        "[data-slot='code-block-line']"
      ) as HTMLElement;
      expect(added).toHaveAttribute("data-variant", "added");
      expect(added).toHaveClass("bg-success/10");
      expect(added.className).toContain("after:content-['+']");
      // Neither the number nor the marker is text, so neither is copied.
      expect(added.textContent).toBe("const a = 1;");
      expect(added.className).toContain("counter(code-line)");
    });

    it("marks a removed line with a minus sign and highlights on request", () => {
      const removed = build("removed").container.querySelector(
        "[data-slot='code-block-line']"
      );
      expect(removed).toHaveClass("bg-destructive/10");
      expect(removed?.className).toContain("after:content-['−']");

      const highlighted = build("highlighted").container.querySelector(
        "[data-slot='code-block-line']"
      );
      expect(highlighted).toHaveClass("bg-accent");
      expect(highlighted?.className).not.toContain("after:content");
    });

    it("keeps an empty line's height", () => {
      const rendered = build().container.querySelectorAll(
        "[data-slot='code-block-line']"
      );
      expect(rendered[1].textContent).toBe("\u00a0");
    });

    it("sizes the gutter for the lines it is given", () => {
      const { container } = render(
        <CodeBlock code="" lineNumbers startLine={9}>
          <CodeBlockContent>
            <CodeBlockLine>a</CodeBlockLine>
            <CodeBlockLine>b</CodeBlockLine>
          </CodeBlockContent>
        </CodeBlock>
      );
      const pre = container.querySelector("pre") as HTMLElement;
      expect(pre.style.getPropertyValue("--code-block-gutter")).toBe("2ch");
      expect(pre.style.counterReset).toBe("code-line 8");
    });

    it("throws a clear error outside CodeBlock", () => {
      expect(() => render(<CodeBlockLine>x</CodeBlockLine>)).toThrow(
        "CodeBlockLine must be used within <CodeBlock>."
      );
    });
  });

  describe("CodeBlockTitle", () => {
    function title(container: HTMLElement) {
      return container.querySelector(
        "[data-slot='code-block-title']"
      ) as HTMLElement;
    }

    it("gives a label its text as the title", () => {
      const { container } = render(
        <CodeBlockTitle>
          <svg aria-hidden="true" />
          readFile failed
        </CodeBlockTitle>
      );
      expect(title(container)).toHaveAttribute("title", "readFile failed");
      // A label is not a path: one run, cut at the end.
      expect(title(container).querySelectorAll("span")).toHaveLength(0);
    });

    it("cuts a path in its directories, keeping the file name whole", () => {
      const { container } = render(
        <CodeBlockTitle>app/api/chat/route.ts</CodeBlockTitle>
      );
      const node = title(container);
      expect(node).toHaveAttribute("title", "app/api/chat/route.ts");
      expect(node).toHaveTextContent("app/api/chat/route.ts");
      const [directory, file] = node.querySelectorAll("span span");
      expect(directory).toHaveTextContent("app/api/chat/");
      expect(directory).toHaveClass("min-w-0");
      expect(file).toHaveTextContent("route.ts");
      expect(file).toHaveClass("shrink-0");
      // A Latin path reads directories then file on a right-to-left page.
      expect(directory.parentElement).toHaveAttribute("dir", "auto");
    });

    it("keeps a leading icon and joins split text runs", () => {
      const file = "src/stream.test.ts";
      const { container } = render(
        <CodeBlockTitle>
          <svg aria-hidden="true" data-testid="icon" />
          {file}:{12}:{5}
        </CodeBlockTitle>
      );
      const node = title(container);
      expect(node.firstElementChild).toBe(screen.getByTestId("icon"));
      expect(node).toHaveAttribute("title", "src/stream.test.ts:12:5");
      expect(node.querySelectorAll("span span")[1]).toHaveTextContent(
        "stream.test.ts:12:5"
      );
    });

    it("splits a Windows path at its last backslash", () => {
      const { container } = render(
        <CodeBlockTitle>{"C:\\work\\src\\table.tsx"}</CodeBlockTitle>
      );
      expect(
        title(container).querySelectorAll("span span")[1]
      ).toHaveTextContent("table.tsx");
    });

    it("leaves a title alone when it ends in a separator or an element", () => {
      const { container } = render(
        <>
          <CodeBlockTitle>app/api/</CodeBlockTitle>
          <CodeBlockTitle>
            app/route.ts <em>new</em>
          </CodeBlockTitle>
        </>
      );
      for (const node of container.querySelectorAll(
        "[data-slot='code-block-title']"
      )) {
        expect(node.querySelectorAll("span")).toHaveLength(0);
      }
    });

    it("prefers a title you pass", () => {
      const { container } = render(
        <CodeBlockTitle title="Full path">app/route.ts</CodeBlockTitle>
      );
      expect(title(container)).toHaveAttribute("title", "Full path");
    });
  });

  it("renders `lines` in place of each line's text", () => {
    const { container } = render(
      <CodeBlock code={"a\nb"} diff>
        <CodeBlockContent lines={[<em key="a">A</em>]} />
      </CodeBlock>
    );
    const rendered = lines(container);
    expect(rendered[0].querySelector("em")).toHaveTextContent("A");
    // A missing entry falls back to the plain line.
    expect(rendered[1]).toHaveTextContent("b");
  });
});
