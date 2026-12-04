"use client";

// `variant`, `startLine`, `CodeBlockLine` and `CodeBlockFooter` are adapted
// from shadcn/ui's Code Block (MIT).

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useMemo,
} from "react";

import { CopyButton, type CopyButtonProps } from "./copy-button";
import { cn } from "./utils";

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface CodeBlockContextValue {
  code: string;
  diff: boolean;
  highlight: ReadonlySet<number>;
  lineNumbers: boolean;
  startLine: number;
  wrap: boolean;
}

const CodeBlockContext = createContext<CodeBlockContextValue | null>(null);

function useCodeBlock(part: string): CodeBlockContextValue {
  const context = useContext(CodeBlockContext);
  if (!context) {
    throw new Error(`${part} must be used within <CodeBlock>.`);
  }
  return context;
}

// ---------------------------------------------------------------------------
// Variants
// ---------------------------------------------------------------------------

const codeBlockVariants = cva(
  "group/code-block flex min-w-0 flex-col overflow-hidden rounded-lg border",
  {
    variants: {
      variant: {
        default: "border-border bg-muted/40 text-foreground",
        // Failed tool output and errors. The tint is a token, so it follows
        // the theme in both modes.
        destructive: "border-destructive/30 bg-destructive/5 text-destructive",
      },
      size: {
        default: "text-[13px] [--code-block-pad:1rem]",
        sm: "text-xs [--code-block-pad:0.75rem]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

// ---------------------------------------------------------------------------
// CodeBlock
// ---------------------------------------------------------------------------

export interface CodeBlockProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof codeBlockVariants> {
  /** The source shown by `CodeBlockContent` and copied by `CodeBlockCopyButton`. */
  code: string;
  /**
   * Read a leading `+` or `-` on each line as an added or removed line.
   * Applies to the lines `CodeBlockContent` renders from `code`; lines you
   * build yourself take `CodeBlockLine`'s `variant` instead.
   * @default false
   */
  diff?: boolean;
  /**
   * Line numbers to highlight, counted from `startLine`. Applies to the lines
   * `CodeBlockContent` renders from `code`.
   */
  highlightLines?: readonly number[];
  /** @default false */
  lineNumbers?: boolean;
  /**
   * The number of the first line, for a snippet from the middle of a file.
   * @default 1
   */
  startLine?: number;
  /** Wrap long lines instead of scrolling. @default false */
  wrap?: boolean;
}

/**
 * Code, terminal output, logs and diffs, with an optional header and footer.
 *
 * Plain text by design: the component imports no highlighter. For syntax
 * colours, pass `useHighlightedCode` (from `@keystoneui/react/use-highlighted-code`)
 * to `CodeBlockContent`'s `lines`, or build the lines yourself with
 * `CodeBlockLine`.
 */
function CodeBlock({
  className,
  code,
  diff = false,
  highlightLines,
  lineNumbers = false,
  size,
  startLine = 1,
  variant,
  wrap = false,
  ...props
}: CodeBlockProps) {
  const value = useMemo<CodeBlockContextValue>(
    () => ({
      code,
      diff,
      highlight: new Set(highlightLines),
      lineNumbers,
      startLine,
      wrap,
    }),
    [code, diff, highlightLines, lineNumbers, startLine, wrap]
  );

  return (
    <CodeBlockContext.Provider value={value}>
      <div
        className={cn(codeBlockVariants({ size, variant }), className)}
        data-size={size ?? "default"}
        data-slot="code-block"
        data-variant={variant ?? "default"}
        {...props}
      />
    </CodeBlockContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------

function CodeBlockHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex min-h-10 items-center gap-2 border-border border-b bg-muted/60 py-1 ps-(--code-block-pad) pe-1.5 group-data-[size=sm]/code-block:min-h-8 group-data-[variant=destructive]/code-block:border-destructive/20 group-data-[variant=destructive]/code-block:bg-destructive/5",
        className
      )}
      data-slot="code-block-header"
      {...props}
    />
  );
}

const WHITESPACE = /\s+/g;

/**
 * The text a `title` can repeat: the string and number children, joined,
 * with whitespace collapsed. Elements are skipped.
 */
function textOf(children: React.ReactNode): string | undefined {
  let text = "";
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      text += child;
    }
  }
  return text.replace(WHITESPACE, " ").trim() || undefined;
}

/**
 * A title whose text is a path, split after its last `/` or `\`. Leading
 * elements (an icon) are kept. Null when the title is not a path, or has an
 * element after its text.
 */
function splitPath(children: React.ReactNode) {
  const nodes = Children.toArray(children);
  let start = 0;
  while (start < nodes.length && isValidElement(nodes[start])) {
    start++;
  }
  const rest = nodes.slice(start);
  if (
    rest.length === 0 ||
    !rest.every((node) => typeof node === "string" || typeof node === "number")
  ) {
    return null;
  }
  const text = rest.join("").replace(WHITESPACE, " ").trim();
  const cut = Math.max(text.lastIndexOf("/"), text.lastIndexOf("\\")) + 1;
  if (cut === 0 || cut === text.length) {
    return null;
  }
  return {
    directory: text.slice(0, cut),
    file: text.slice(cut),
    lead: nodes.slice(0, start),
  };
}

/**
 * The file name or label, on one line, with its text as the `title`. A path
 * is cut in its directories, so "apps/…/route.ts" still names the file.
 */
function CodeBlockTitle({
  children,
  className,
  title,
  ...props
}: React.ComponentProps<"div">) {
  const path = splitPath(children);
  return (
    <div
      className={cn(
        "min-w-0 flex-1 font-medium font-mono text-muted-foreground text-xs group-data-[variant=destructive]/code-block:text-destructive [&_svg:not([class*='size-'])]:size-3.5 [&_svg]:pointer-events-none [&_svg]:me-1.5 [&_svg]:inline-block [&_svg]:shrink-0 [&_svg]:align-[-0.2em]",
        path ? "flex items-center overflow-hidden" : "truncate",
        className
      )}
      data-slot="code-block-title"
      title={title ?? textOf(children)}
      {...props}
    >
      {path ? (
        <>
          {path.lead}
          {/* The path keeps its own direction, so a Latin path on a
              right-to-left page still reads directories then file. The
              directories give way first; the file name is cut only when the
              header is narrower than the file name itself. `whitespace-pre`
              keeps a space beside the separator, which each span would
              otherwise drop at its edge. */}
          <span className="flex min-w-0" dir="auto">
            <span className="min-w-0 overflow-hidden text-ellipsis whitespace-pre">
              {path.directory}
            </span>
            <span className="max-w-full shrink-0 overflow-hidden text-ellipsis whitespace-pre">
              {path.file}
            </span>
          </span>
        </>
      ) : (
        children
      )}
    </div>
  );
}

function CodeBlockActions({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("ms-auto flex shrink-0 items-center gap-1", className)}
      data-slot="code-block-actions"
      {...props}
    />
  );
}

/** Copies the block's `code`. */
function CodeBlockCopyButton({
  "aria-label": ariaLabel = "Copy code",
  size = "icon-xs",
  ...props
}: Omit<CopyButtonProps, "value">) {
  const { code } = useCodeBlock("CodeBlockCopyButton");
  return (
    <CopyButton
      aria-label={ariaLabel}
      data-slot="code-block-copy-button"
      size={size}
      value={code}
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

/**
 * A row below the content, for a Show more toggle, a status or actions. A
 * status breaks anywhere (`wrap-anywhere` lowers the text's min-content in
 * the flex row), so a URL or path in it wraps instead of spilling.
 */
function CodeBlockFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "wrap-anywhere flex min-h-10 items-center gap-2 border-border border-t py-1 ps-(--code-block-pad) pe-1.5 text-muted-foreground text-xs group-data-[size=sm]/code-block:min-h-8 group-data-[variant=destructive]/code-block:border-destructive/20",
        className
      )}
      data-slot="code-block-footer"
      {...props}
    />
  );
}

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

export type CodeBlockLineVariant =
  | "default"
  | "added"
  | "removed"
  | "highlighted";

const codeBlockLineVariants = cva("relative block px-(--code-block-pad)", {
  variants: {
    variant: {
      default: "",
      added: "bg-success/10",
      removed: "bg-destructive/10",
      highlighted: "bg-accent",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

/**
 * The `+` and `−` drawn in the line's start padding. Generated content, so a
 * selection never copies it, while the change still does not rely on colour.
 */
const DIFF_MARKER: Partial<Record<CodeBlockLineVariant, string>> = {
  added:
    "after:pointer-events-none after:absolute after:start-1 after:top-0 after:select-none after:text-(--success-text,var(--success)) after:content-['+']",
  removed:
    "after:pointer-events-none after:absolute after:start-1 after:top-0 after:select-none after:text-destructive after:content-['−']",
};

/** Line numbers are a CSS counter, so selecting and copying never picks them up. */
const LINE_NUMBER =
  "before:me-4 before:inline-block before:w-(--code-block-gutter,2ch) before:select-none before:text-end before:text-muted-foreground/70 before:content-[counter(code-line)] before:[counter-increment:code-line]";

interface LineRowProps extends React.ComponentProps<"span"> {
  marker: boolean;
  variant: CodeBlockLineVariant;
}

function LineRow({
  children,
  className,
  marker,
  variant,
  ...props
}: LineRowProps) {
  const { lineNumbers, wrap } = useCodeBlock("CodeBlockLine");
  const grid = lineNumbers && wrap;
  // An empty line keeps its height, and a selection keeps the blank line.
  // A no-break space, which white-space handling never collapses away.
  const content = isEmpty(children) ? " " : children;
  // In the grid the text needs its own element: a grid drops a bare
  // whitespace-only text run, so a line of spaces or a tab would vanish from
  // a selection.
  const text = grid ? <span>{content}</span> : content;
  return (
    <span
      className={cn(
        codeBlockLineVariants({ variant }),
        lineNumbers && LINE_NUMBER,
        // Wrapped, the number and the code are two columns: the code starts
        // beside its number even when its first token is too long for the
        // row, and its later rows indent.
        grid && "grid grid-cols-[auto_minmax(0,1fr)]",
        marker && DIFF_MARKER[variant],
        className
      )}
      data-slot="code-block-line"
      data-variant={variant}
      {...props}
    >
      {text}
    </span>
  );
}

function isEmpty(children: React.ReactNode): boolean {
  return (
    children === undefined ||
    children === null ||
    children === "" ||
    (Array.isArray(children) && children.length === 0)
  );
}

export interface CodeBlockLineProps extends React.ComponentProps<"span"> {
  /**
   * `added` and `removed` tint the line and draw a `+` or `−` marker that a
   * selection does not copy; `highlighted` calls the line out.
   * @default "default"
   */
  variant?: CodeBlockLineVariant;
}

/**
 * One line of code, for callers that build the lines themselves: highlighted
 * tokens, a diff from structured data, or lines that stream in. Render each
 * one as a child of `CodeBlockContent`.
 */
function CodeBlockLine({ variant = "default", ...props }: CodeBlockLineProps) {
  return <LineRow marker variant={variant} {...props} />;
}

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

const TRAILING_NEWLINE = /\n$/;

type DiffMark = "add" | "remove" | undefined;

function diffMark(line: string): DiffMark {
  if (line.startsWith("+")) {
    return "add";
  }
  if (line.startsWith("-")) {
    return "remove";
  }
}

function lineVariant(mark: DiffMark, highlighted: boolean) {
  if (mark === "add") {
    return "added";
  }
  if (mark === "remove") {
    return "removed";
  }
  return highlighted ? "highlighted" : "default";
}

export interface CodeBlockContentProps extends React.ComponentProps<"pre"> {
  /**
   * What to render for each line of the block's `code`, in place of its plain
   * text: the output of `useHighlightedCode` or `highlightCode`. Line numbers,
   * `highlightLines` and `diff` still apply. A missing entry falls back to the
   * plain line.
   */
  lines?: readonly React.ReactNode[];
}

/**
 * The code itself. Renders `code` line by line (through `lines` when you pass
 * them), or your own `CodeBlockLine`s or markup when you pass children.
 */
function CodeBlockContent({
  children,
  className,
  lines: rendered,
  style,
  ...props
}: CodeBlockContentProps) {
  const { code, diff, highlight, lineNumbers, startLine, wrap } =
    useCodeBlock("CodeBlockContent");
  const lines = code.replace(TRAILING_NEWLINE, "").split("\n");
  const count =
    children === undefined ? lines.length : Children.count(children);
  // The gutter fits the widest number, so line 998 to 1003 stays aligned.
  const gutter = Math.max(2, String(startLine + Math.max(count, 1) - 1).length);

  return (
    <pre
      className={cn(
        "m-0 overflow-x-auto py-(--code-block-pad) text-start font-mono leading-relaxed [counter-reset:code-line] first:rounded-t-[inherit] last:rounded-b-[inherit] focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:-outline-offset-2",
        wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre",
        className
      )}
      data-line-numbers={lineNumbers || undefined}
      data-slot="code-block-content"
      data-wrap={wrap || undefined}
      // Code reads left to right on a right-to-left page too.
      dir="ltr"
      style={
        {
          "--code-block-gutter": `${gutter}ch`,
          ...(startLine === 1
            ? null
            : { counterReset: `code-line ${startLine - 1}` }),
          ...style,
        } as React.CSSProperties
      }
      // A horizontally scrolling region must be reachable by keyboard (WCAG
      // 2.1.1; axe's scrollable-region-focusable).
      // biome-ignore lint/a11y/noNoninteractiveTabindex: scroll container
      tabIndex={0}
      {...props}
    >
      {/* `min-w-fit` lets a scrolled line's background span the whole scroll.
          Under `wrap` it would hold the code at its longest unbreakable
          token (overflow-wrap does not shrink min-content), so it is off. */}
      <code className={cn("block", !wrap && "min-w-fit")}>
        {children ??
          lines.map((line, index) => {
            const number = startLine + index;
            const mark = diff ? diffMark(line) : undefined;
            const highlighted = highlight.has(number);
            return (
              <LineRow
                data-diff={mark}
                data-highlighted={highlighted || undefined}
                data-line={number}
                // Lines are positional and never reorder.
                // biome-ignore lint/suspicious/noArrayIndexKey: a line's index is its identity
                key={index}
                // The `+` or `-` is part of the code here, so no marker.
                marker={false}
                variant={lineVariant(mark, highlighted)}
              >
                {rendered?.[index] ?? line}
              </LineRow>
            );
          })}
      </code>
    </pre>
  );
}

export {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
  codeBlockLineVariants,
  codeBlockVariants,
};
