---
"@keystoneui/react": minor
---

Code Block gains syntax highlighting, a start line, a destructive variant, a footer and a line part.

- `CodeBlock` takes `startLine` to number a snippet from the middle of a file. The gutter widens to fit the widest number, and `highlightLines` counts from the same numbers.
- `CodeBlock` takes `variant="destructive"` for failed tool output and errors, tinted from the `--destructive` token.
- New `CodeBlockFooter` part, for a Show more toggle or a status row below the code.
- New `CodeBlockLine` part, with `variant` `default`, `added`, `removed` or `highlighted`, for lines you build yourself. Added and removed lines draw a `+` or `−` marker that a selection does not copy.
- `CodeBlockContent` takes `lines` to render highlighted nodes in place of each line's text, keeping line numbers, `highlightLines` and `diff`.
- `CodeBlockContent` now sets `dir="ltr"`, so code reads left to right on a right-to-left page.
- New `@keystoneui/react/use-highlighted-code` (`useHighlightedCode`) and `@keystoneui/react/code-highlight` (`highlightCode` for Server Components, `stripAnsi`) highlight with Shiki's JavaScript engine: no WASM, 13 languages that load on first use, and `"ansi"` for terminal colours. Colours come from your theme's tokens in light and dark, and while code streams only the new lines are tokenized. Shiki is an optional peer dependency: install `shiki` to use these two subpaths. `@keystoneui/react/code-block` does not import it.
- Existing `CodeBlock` usage is unchanged.
