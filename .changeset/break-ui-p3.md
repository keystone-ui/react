---
"@keystoneui/react": patch
---

Tables, rows, pills and chat parts hold up under worst-case data: long names, emails, URLs and paths, large counts, 320px screens, right-to-left layouts and 200% text.

**Cut values stay readable.** A part that cuts its text with an ellipsis now carries the full text as its `title`, and a `title` you pass still wins. This covers `TraceTitle`, `TraceDescription`, `Tag`, `TagGroupItem`, `FilterChip`, `Suggestion`, `CodeBlockTitle`, `AttachmentTitle`, `AttachmentDescription`, `MessageFooter` text and `PromptInputButton` labels.

**File names and paths keep the part that tells them apart.**

- `AttachmentTitle` and `FileUploadItemName` cut a long name in the middle. The start gives way first, while the last eight characters before the extension and the extension itself stay whole, so `IMG_2025…t_edited.HEIC` and `IMG_2025…d_edited.HEIC` read as two files.
- `AttachmentTitle` now renders the name as separate spans, and so does `FileUploadItemName` for a long name. In tests, find a file name with `getByTitle` instead of `getByText`.
- `CodeBlockTitle` cuts a path such as `apps/web/src/features/billing/route.ts` in its directories, so the file name stays in view.

**Counts and wording.**

- `TablePagination`'s default text reads "3 of 1,284 rows selected." and "Page 2 of 54". It formats counts as en-US and picks "row" or "rows" by count. It no longer shows "row(s)", and it says "3 rows selected." when there is no total. The page number is clamped to the page count.
- `FilterChips` groups counts with en-US separators ("1,284") when no `formatCount` is given.

**Layout.**

- `TablePagination` lays itself out by its own width: below 42rem it hides the page-size select and the first and last page buttons, and puts the selection text on its own line. A footer in a narrow card on a wide screen no longer spills.
- `TableCell` with `wrap` breaks a URL or ID anywhere, but keeps a minimum width of 8rem so ordinary words are not split. Set `--ks-table-wrap-min-width` to change it. Under `layout="fixed"`, a `TableHead` cuts a long label with an ellipsis instead of painting over the next column.
- `Pagination` wraps a window of four-digit pages onto a second centered row instead of running out of its container.
- `SelectionBar` scrolls its actions inside a new `selection-bar-viewport` part that fades the edge which has more to show.
- `FilterChip` is never wider than its row. Its label is cut, and its count stays whole.
- A vertical `TabsList` takes at most half its row. A vertical `TabsTrigger` wraps a long label onto more lines and grows taller than 32px, and its label stays the tab's own text. `TabsContent` wraps a long token.
- `Reel` can shrink beside other items in a flex row.
- `Suggestion` pills are at most 80% of the row.
- `MessageHeader` wraps an unbreakable name, so a `MessageScroller` no longer scrolls sideways. `MessageTyping` keeps the names and "is typing" on one line.
- `QuestionnaireChoices` keeps a long label inside the card. Below 14rem a choice hides its shortcut key, which still works.
- `BubbleReactions` sits in the flow under the bubble. When the reactions are wider than the bubble, they wrap onto another row, and each count stays beside its emoji. The bubble makes room for the extra rows, so the pill never hangs further past the bubble than one row does. `BubbleContent` scrolls a code block sideways instead of clipping it.
- `Attachment` cards keep their 10rem floor only while it fits. `AttachmentDescription` wraps an error reason in full, and progress that is not a number shows as an upload of unknown length.
- `PromptInput` scrolls its attachment chips after about two and a half rows. A chip shows a file icon when an image fails to decode. The toolbar wraps, so the send button stays in view.
- `FileUploadItemError` wraps an error that names the file or carries a request ID.
- `MarkerIcon` stays beside the first line of a label that wraps.
- `CodeBlockFooter` text breaks anywhere, so a URL in a status wraps.

**Terminal output.** `useHighlightedCode` strips ANSI color codes from the plain lines it returns for `"ansi"` before Shiki loads, so the escape sequences never show.
