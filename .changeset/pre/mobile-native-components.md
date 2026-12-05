---
"@keystoneui/react": patch
---

Components feel native on a phone: no stuck hover, a visible press, no scroll leaking out of popups, and content clear of the notch

The `hover:` variant in `base.css` now applies under `(hover: hover) and (pointer: fine)`, a mouse or a trackpad. Before, it needed only `(hover: hover)`, and Android phones that report a hover-capable screen kept a tapped control in its hover state. The variant replaces Tailwind's `hover:` for your whole app, so your own `hover:` classes are gated the same way. A device that hovers with a coarse pointer, such as a TV browser, no longer shows hover styles; focus and press styles still show.

Every hover tone in the library has an `active:` twin, the press feedback on a phone. SelectionBar buttons and links and the Combobox chip's remove button replaced Button's hover colours but kept its press colours, so a tap flashed the page's accent on them. A `variant="link"` Button showed nothing on a tap. Tabs, Tag and TagRemove, Toast's buttons, the Table sort button, the SortableList grip, Carousel dots, Badge links and Questionnaire choices now draw their own press in place of the browser's grey tap flash. Checkbox and RadioGroup take `touch-manipulation`, so two quick taps toggle twice instead of zooming. Bubble's linked content applied its hover fill through a raw `:hover` that no media query gated; it now uses the variant. EmojiPicker cells take `touch-manipulation` too, like IconPicker's.

A flick past the end of a Popover, DropdownMenu or Select list, a Command list in a dialog or popover, a Modal, or the EmojiPicker or IconPicker grid now stops there instead of scrolling the page behind it.

Modal, AlertDialog, every Drawer side and a `fixed` or `sticky` SelectionBar keep their content clear of the status bar, the home indicator and a landscape notch. They read `env(safe-area-inset-*)`, which browsers report only when the page sets `viewport-fit=cover`. A sticky SelectionBar now keeps its side gutters; before, the bar reached the column's edges.

ColorPicker's hex field is 16px on touch screens. At 14px, iOS zoomed the page into it on focus.

An Attachment's error reason wraps between words, and hyphenates where the page's `lang` allows, instead of breaking at any letter when a narrow screen leaves it a few letters of room.
