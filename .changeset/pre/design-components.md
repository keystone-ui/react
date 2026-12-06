---
"@keystoneui/react": patch
---

Design polish across the components: a toast raised in a hidden tab waits to be seen, a SelectionBar confirm prompt waits for the person, footers and form button rows stack the primary action on top, and touch drags follow the finger that started them

A toast raised while the page is hidden, such as one from a background save, now holds its timer until the page is visible again, then runs its full timeout. Before, it could time out before anyone saw it. A promise toast's success or error state is held the same way.

SelectionBar's confirm prompt no longer cancels itself after 4 seconds. It stays until the person presses the action again, presses anywhere else, moves focus away or presses Escape, or until the prompt's `confirmLabel` changes. When the action's `onClick` returns a promise, `doneLabel` shows once that promise fulfils, and not at all if it rejects, so a failed copy no longer reads "Copied". The bar takes a rejection as "not done" and does not report it, so report the failure in the handler before rethrowing. The selected count uses tabular digits, so the bar no longer shifts as the count changes.

`DrawerFooter` now stacks its actions in reverse, like `ModalFooter` and `AlertDialogFooter` on a phone: with the dismissive action first and the primary last, the primary sits on top. If a drawer footer of yours lists the primary action first, swap the two. A horizontal `Field` that holds only buttons wraps the same way when it runs out of room, so `Cancel` then `Submit` puts Submit above Cancel instead of below it.

`PromptInputTools` now renders with `display: contents`, so its tools wrap across the whole `PromptInputToolbar` instead of inside their own box, and a cut tool label gets the full toolbar width. Layout classes on `PromptInputTools` (a gap, padding, a margin) no longer apply; put spacing on `PromptInputToolbar`. The attachments row fades at the edge it scrolls past. A `MessageHeader` wraps between the name and the time instead of breaking either one.

A wrapped labelled `Countdown` no longer ends a line on a separator: each colon now sits in the gap before the unit that follows it, so it wraps with that unit. The run's gap grows from 0.75em to 1.75em because it now holds the colon too, so the units sit within 2px of where they were. The compact form is unchanged.

`CopyButton` runs an `onClick` you pass before copying, instead of letting it replace the copy, and skips the copy when that handler calls `preventDefault()`. So `<TooltipTrigger render={<CopyButton />} />` copies too. When you give it your own `aria-label`, the name stays and a polite live region beside the button announces "Copied"; before, your label hid the confirmation. The region has no `status` role, so your own `getByRole("status")` queries are unaffected. `CodeBlockCopyButton` gets the same announcement.

`InputOTP`'s loading state uses `Spinner`, hidden from assistive technology. An emoji in `EmojiPicker` now draws at the full 20px in a 28px cell. `Toggle` presses to the same 0.98 scale as `Button`. The end fade of `ks-scroll-fade-x` now reaches zero in a right-to-left row scrolled to its end.

`TableColumnResizer` gives a finger a 24px handle, reaching inward from the head's end edge and capped at a third of the head, so a narrow column keeps the rest for its own label or sort button. The handle stays 8px under a mouse. On touch, a sort button that fills its head gives the last 12px of its width (16px in a small table) to the handle, so a tap there no longer sorts. A column resize and a `ColorPicker` drag now follow the pointer that started them: a second finger landing on the handle or the field no longer moves it, and lifting that finger no longer ends the drag.
