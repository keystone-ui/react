# @keystoneui/react

## 1.0.0-beta.34

### Patch Changes

- 9d5c21d: **Match the visible and accessible names of counted views**

  ViewSwitcher separates each label from its count in the button text. Voice control users can refer to a view by the name they see, such as “Open 26”.

## 1.0.0-beta.33

### Minor Changes

- 0eea396: **Filter a list with FilterMenu**

  Import `FilterMenu` and `createFilterModel` from `@keystoneui/react/filter-menu`. Define fields for your rows to get a searchable menu, editable filters, an active count and a drawer on phones.
- 0eea396: **Switch between counted views with ViewSwitcher**

  Import `ViewSwitcher` from `@keystoneui/react/view-switcher` to show saved views with optional icons and counts. The buttons stay on one line and scroll to reveal the selected view.

## 1.0.0-beta.32

### Minor Changes

- 4840d70: **Choose one option with SegmentedControl**
  
  Use `SegmentedControl` and `SegmentedControlItem` from `@keystoneui/react/segmented-control` for a row of short choices. Arrow keys move the selection, and pressing the selected item keeps it selected. Pass `name` to include the value in a form.

### Patch Changes

- 5e729cd: **SelectionBar stays dark in both themes and uses consistent text sizes**
  
  In dark mode, the bar now uses your theme's popover surface and text colors. In light mode, it keeps the inverted page colors. The change applies to fixed, sticky and inline bars.
  
  Labels, actions, links and keyboard hints use 14px medium text at every width. Buttons and links use the small control size (32px by default).

## 1.0.0-beta.31

### Minor Changes

- e425687: Card padding follows the density, and a `density/cozy` registry item
  
  A `Card` now takes its padding from the default control height, `--ks-control-md`: 16px less for `size="md"` and 24px less for `size="sm"`, never under 12px. On the default ladder that is exactly the old 24px and 16px, so nothing changes unless a density is set. With `density/compact` (32px controls), cards tighten to 16px and 12px. Before, compact controls sat in cards with default padding. `--ks-card-spacing-md` and `--ks-card-spacing-sm` still override it.
  
  `density/cozy` puts the default control at 36px, shadcn's button height (xs 24 · sm 32 · default 36 · lg 44). Its cards get 20px and 12px.
  
  ```bash
  npx shadcn@latest add https://keystoneui.io/r/density/cozy.json
  ```

### Patch Changes

- 358d129: Avatar: the gaps around overlapped avatars and around a badge are cut out, not drawn as a ring
  
  `AvatarGroup` and `AvatarBadge` used to separate avatars with a 2px ring in the page background color, which showed as an outline in the wrong color on any other surface: a Card, a popover, a muted row. The gap is now cut out of the avatar with a CSS mask, so it shows whatever is behind it, in light and dark mode and right to left.
  
  The cut reads local variables, so it follows the avatar's size: `--ks-avatar-gap` (2px), `--ks-avatar-overlap` (set on `AvatarGroup`, which now applies it as the overlap margin) and `--ks-avatar-badge` (the badge's size). The mask is on `AvatarImage` and `AvatarFallback`; content placed straight in `Avatar` isn't cut.
  
  If you restyled the ring (for example `*:data-[slot=avatar]:ring-card` on the group), that class no longer has a ring to change. To get the ring back, add `[mask-image:none]` to `AvatarImage` and `AvatarFallback` and the ring classes to `Avatar`.

## 1.0.0-beta.30

### Minor Changes

- 4c0a01f: A `Slider` thumb stays inside its track at the minimum and maximum
  
  This changes how every existing `Slider` looks at its ends.
  
  Base UI centers the thumb on the end of the control by default, so at 0% and 100% half the thumb hung past the track. `Slider` now defaults to `thumbAlignment="edge"`, which insets the thumb and ends the indicator under its center. Pass `thumbAlignment="center"` to keep the old placement.

### Patch Changes

- 4c0a01f: Style tokens: corners, card spacing and card shadow read CSS variables
  
  Controls, `Card`, `Switch` and `Slider` now read their corners from `--ks-control-radius`, `--ks-card-radius` and `--ks-pill-radius`. `Card` also reads its padding from `--ks-card-spacing-md` and `--ks-card-spacing-sm`, and its shadow from `--ks-card-shadow`. None of these is defined by default, and each fallback is the value the component used before, so nothing changes unless a theme sets them. The theme builder's Soft and Sharp styles set them. `base.css` documents the full list.

## 1.0.0-beta.29

### Patch Changes

- 9e9f5ad: `PromptInputTextarea` keeps its own ref when you pass one
  
  A ref passed to the textarea, as a Combobox does when it renders it, replaced the prompt's own. The prompt then lost the textarea, so removing a file no longer put focus back in the message. Both refs are now set.

## 1.0.0-beta.28

### Patch Changes

- e0ff0e1: A `FieldTitle` in a horizontal `Field` sizes from its own text
  
  Before, it was `w-fit`, which resolves against the whole row and ignores a sibling's negative margin. Pill recipes that hide a checkbox behind a margin larger than the box and its gap gave the title less width than its text, and `FieldLabel`'s word breaking then split a word like "Referral" mid-way. The title now takes its text's width and still wraps when the row is too narrow.

## 1.0.0-beta.27

### Patch Changes

- f48b1db: `SelectionBarButton` takes a `failedLabel`, shown when the action's promise rejects
  
  When the click handler returns a promise that rejects, such as a clipboard write the browser refuses, the button shows `failedLabel` with an alert icon for the same 1.5 seconds `doneLabel` shows, in the bar's destructive tone, and the bar announces it. Like the done label and the confirm prompt, it keeps its width reserved in a text button, so the bar never changes width; an icon button, or a text button collapsed to its icon, shows the alert alone with the label for screen readers. The bar handles the rejection, so a handler that reports its failure and rethrows is not also logged as unhandled. Without a `failedLabel`, a rejection shows nothing, as before.
  
  The bar's live region reads every done and failed label and every confirm prompt, even the same text twice in a row, so a second refused copy is read again while the first "Copy failed" still shows. The region still empties when the label goes back.

## 1.0.0-beta.26

### Patch Changes

- 4d2fcce: Design polish across the components: a toast raised in a hidden tab waits to be seen, a SelectionBar confirm prompt waits for the person, footers and form button rows stack the primary action on top, and touch drags follow the finger that started them
  
  A toast raised while the page is hidden, such as one from a background save, now holds its timer until the page is visible again, then runs its full timeout. Before, it could time out before anyone saw it. A promise toast's success or error state is held the same way.
  
  SelectionBar's confirm prompt no longer cancels itself after 4 seconds. It stays until the person presses the action again, presses anywhere else, moves focus away or presses Escape, or until the prompt's `confirmLabel` changes. When the action's `onClick` returns a promise, `doneLabel` shows once that promise fulfils, and not at all if it rejects, so a failed copy no longer reads "Copied". The bar takes a rejection as "not done" and does not report it, so report the failure in the handler before rethrowing. The selected count uses tabular digits, so the bar no longer shifts as the count changes.
  
  `DrawerFooter` now stacks its actions in reverse, like `ModalFooter` and `AlertDialogFooter` on a phone: with the dismissive action first and the primary last, the primary sits on top. If a drawer footer of yours lists the primary action first, swap the two. A horizontal `Field` that holds only buttons wraps the same way when it runs out of room, so `Cancel` then `Submit` puts Submit above Cancel instead of below it.
  
  `PromptInputTools` now renders with `display: contents`, so its tools wrap across the whole `PromptInputToolbar` instead of inside their own box, and a cut tool label gets the full toolbar width. Layout classes on `PromptInputTools` (a gap, padding, a margin) no longer apply; put spacing on `PromptInputToolbar`. The attachments row fades at the edge it scrolls past. A `MessageHeader` wraps between the name and the time instead of breaking either one.
  
  A wrapped labelled `Countdown` no longer ends a line on a separator: each colon now sits in the gap before the unit that follows it, so it wraps with that unit. The run's gap grows from 0.75em to 1.75em because it now holds the colon too, so the units sit within 2px of where they were. The compact form is unchanged.
  
  `CopyButton` runs an `onClick` you pass before copying, instead of letting it replace the copy, and skips the copy when that handler calls `preventDefault()`. So `<TooltipTrigger render={<CopyButton />} />` copies too. When you give it your own `aria-label`, the name stays and a polite live region beside the button announces "Copied"; before, your label hid the confirmation. The region has no `status` role, so your own `getByRole("status")` queries are unaffected. `CodeBlockCopyButton` gets the same announcement.
  
  `InputOTP`'s loading state uses `Spinner`, hidden from assistive technology. An emoji in `EmojiPicker` now draws at the full 20px in a 28px cell. `Toggle` presses to the same 0.98 scale as `Button`. The end fade of `ks-scroll-fade-x` now reaches zero in a right-to-left row scrolled to its end.
  
  `TableColumnResizer` gives a finger a 24px handle, reaching inward from the head's end edge and capped at a third of the head, so a narrow column keeps the rest for its own label or sort button. The handle stays 8px under a mouse. On touch, a sort button that fills its head gives the last 12px of its width (16px in a small table) to the handle, so a tap there no longer sorts. A column resize and a `ColorPicker` drag now follow the pointer that started them: a second finger landing on the handle or the field no longer moves it, and lifting that finger no longer ends the drag.

## 1.0.0-beta.25

### Patch Changes

- 5e436bd: Reduced motion is gentler and stops animating what nobody declared, keyboard-opened Select and Combobox lists and keyboard-toggled Accordion and Collapsible panels appear at once, and every transition reads a motion token
  
  The `prefers-reduced-motion: reduce` rule in `base.css` gave every element a 0.01 ms transition. An element's `transition-property` defaults to `all`, so every style change on the page became a real transition: a layout, an outline, a theme switch, a color the element never asked to animate. The rule now sets `transition-duration: 0s` and `transition-delay: 0s`, and a `0s` transition never starts. Animations keep their 0.01 ms duration and a single iteration, so `animationend` still fires. Spinners and indeterminate progress keep moving, and so do Message's typing dots now.
  
  Under reduced motion, the surfaces that appear and leave keep a short opacity fade instead of popping in: Popover, HoverCard, DropdownMenu, Select, Combobox, Tooltip, Modal, AlertDialog, Drawer, Toast, SelectionBar, the MessageScroller jump button and FieldError. They fade in place over the new `--duration-fade` token (125 ms in, 100 ms out) and drop their scale, slide and off-screen transform. Hover and press colors change at once. If your own CSS overrides these surfaces' transitions, check it under reduced motion.
  
  Select and Combobox now mark their popup `data-instant` when it opens or closes from the keyboard, as Base UI does for menus and popovers, so the list appears and leaves without a transition. `Select` and `Combobox` are now thin wrappers around the Base UI roots, with the same props. Accordion and Collapsible do the same for a panel toggled with Enter or Space: it opens and closes at once, while a pointer press keeps the height glide. Accordion's `onValueChange` type now includes Base UI's event details as its second argument, which it already received.
  
  SortableList no longer throws the items that made way back a row on a pointer drop: their transform transition runs only while an item is being dragged (`data-sorting` on each item).
  
  Carousel jumps to a slide from its arrows, the arrow keys and its dots under reduced motion, instead of gliding with Embla's physics. Stepper animates its height only while a step change plays; a resize inside a step, such as an error line appearing, follows the content at once, and reduced motion never animates the height. ColorPicker's custom panel closes at once under reduced motion instead of waiting 400 ms.
  
  Toggle's drawn check takes `--duration-base` like Checkbox's, so the same check draws at the same speed. The MessageScroller jump button leaves at two thirds of its enter time and keeps Button's hover and press fills easing. Toast's buttons, Badge, Breadcrumb links, the Combobox chips field, InputGroup, InputOTP slots, NativeSelect, Tabs triggers, Tag and Textarea now time their color transitions from `--duration-fast` on `--ease-ks-out`, like every other control, instead of Tailwind's 150 ms default curve. ColorPicker and Attachment fall back to 180 ms, the token's value, when `base.css` is missing. The skeleton shimmer sweeps at a constant speed.

## 1.0.0-beta.24

### Patch Changes

- 0d29472: Tabs, RelativeTime, SelectionBar, Carousel and Calendar hold still while content arrives
  
  `TabsIndicator` slides only when the selected tab changes. Before, it also slid whenever the tab list changed size, for example when a web font loaded, a label changed or the container resized. The indicator was then left behind its tab for the length of the slide. Now it follows a resize at once.
  
  A pending `RelativeTime` (rendered on the server without `now`) keeps its line. Before, a pending time on a line of its own took no height, and its row grew by a line when the text arrived after hydration. Pass `now` to render the text on the server too.
  
  `CarouselDots` and `CarouselCounter` are in the server render. Before, they rendered nothing until embla had counted the slides after hydration, and the carousel then grew by their row, 24 to 32px, pushing down everything below it. Now the row is there from the first paint, empty until the dots and the count arrive. A carousel with one scroll snap (a single slide, or slides that all fit in view) keeps the row empty instead of removing it, so it doesn't shrink after hydration either. Leave `CarouselDots` and `CarouselCounter` out of a carousel that never scrolls.
  
  A text `SelectionBarButton` with `doneLabel` or `confirmLabel` is always as wide as the longest of its labels. Before, the button changed width when "Copied" or the confirm prompt appeared and again when it went back on its timer, so the centered bar shrank and every action in it slid sideways with no click. An icon button, or a text button collapsed to its icon below 42rem, now shows the check alone for `doneLabel`, and the label is still announced. An icon button still widens to show the confirm prompt.
  
  `Calendar` shows six weeks in every month (`fixedWeeks` now defaults to `true`), with the next month's days filling the extra rows. Before, a month took four to six rows, so changing the month moved everything below the calendar, and a popover opened above its trigger moved its own month buttons out from under the pointer. Pass `fixedWeeks={false}` to show only the month's own weeks.
- 1065b9b: Components feel native on a phone: no stuck hover, a visible press, no scroll leaking out of popups, and content clear of the notch
  
  The `hover:` variant in `base.css` now applies under `(hover: hover) and (pointer: fine)`, a mouse or a trackpad. Before, it needed only `(hover: hover)`, and Android phones that report a hover-capable screen kept a tapped control in its hover state. The variant replaces Tailwind's `hover:` for your whole app, so your own `hover:` classes are gated the same way. A device that hovers with a coarse pointer, such as a TV browser, no longer shows hover styles; focus and press styles still show.
  
  Every hover tone in the library has an `active:` twin, the press feedback on a phone. SelectionBar buttons and links and the Combobox chip's remove button replaced Button's hover colors but kept its press colors, so a tap flashed the page's accent on them. A `variant="link"` Button showed nothing on a tap. Tabs, Tag and TagRemove, Toast's buttons, the Table sort button, the SortableList grip, Carousel dots, Badge links and Questionnaire choices now draw their own press in place of the browser's gray tap flash. Checkbox and RadioGroup take `touch-manipulation`, so a double tap toggles twice instead of zooming. Bubble's linked content applied its hover fill through a raw `:hover` that no media query gated; it now uses the variant. EmojiPicker cells take `touch-manipulation` too, like IconPicker's.
  
  A flick past the end of a Popover, DropdownMenu or Select list, a Command list in a dialog or popover, a Modal, or the EmojiPicker or IconPicker grid now stops there instead of scrolling the page behind it.
  
  Modal, AlertDialog, every Drawer side and a `fixed` or `sticky` SelectionBar keep their content clear of the status bar, the home indicator and a landscape notch. They read `env(safe-area-inset-*)`, which browsers report only when the page sets `viewport-fit=cover`. A sticky SelectionBar now keeps its side gutters; before, the bar reached the column's edges.
  
  ColorPicker's hex field is 16px on touch screens. At 14px, iOS zoomed the page into it on focus.
  
  An Attachment's error reason wraps between words, and hyphenates where the page's `lang` allows, instead of breaking at any letter when a narrow screen leaves it a few letters of room.

## 1.0.0-beta.23

### Patch Changes

- ee0b7e5: `FieldSeparator` grows with text that wraps
  
  Before, the separator was a fixed 20px tall, so text that wrapped ran over the field or button below it. Text wraps at 200% text on a phone, with a long translation of "Or continue with", or in a narrow column. Now the separator grows with its text and breaks a word wider than the column. The line stays on the middle of the text, and each wrapped line is centered. One line of text, or none, still gives a 20px separator. If you added `h-auto` to work around this, you can leave it in.
- 49184a3: Popups, forms and pickers hold up under worst-case data
  
  Long unbreakable text (an email, a URL, a German compound), translated labels, 200% text, RTL and a 320px phone no longer push labels out of their box, popups off the screen or controls out of their row.
  
  - `SelectItem`, `ComboboxItem`, `CommandItem` and `DropdownMenuItem` ellipsize a long text label and carry the full text as a `title`, including a label passed as an icon plus a `<span>`. `ComboboxContent` is never wider than the screen, `CommandInput` shrinks at large text and `DropdownMenuLabel` wraps a long value.
  - `PopoverContent` and `HoverCardContent` scroll when their content is taller than the room beside the trigger, and wrap a long email, URL or file name. A popover with a `PopoverArrow`, or a `className` that sets its own `overflow`, keeps the old uncapped box. `Tooltip` is never wider than the screen.
  - `InputGroupAddon` no longer sits 7px outside the group, and a long text addon takes at most half the group with an ellipsis and a `title`.
  - `Field` has `min-w-0`, so Fields side by side share their row. A horizontal Field's label takes at most half the row beside an input, select or slider; a checkbox, radio or switch sits beside the label's first line; a row of only buttons (Cancel and Submit) wraps. `FieldSet` and `FieldContent` shrink to their container. `FieldLabel`, `FieldDescription`, `FieldError`, `Description` and `ErrorMessage` wrap a long word, and `Label` breaks a word wider than its box. `Form`, `FieldGroup` in `label` and `RadioGroup` use a column that can shrink.
  - A spaced `ToggleGroup` and nested `ButtonGroup`s wrap. `Toggle` and `ToggleGroupItem` are capped at the row's width and ellipsize a text label with a `title`. `ButtonGroupText` ellipsizes with a `title`. `KbdGroup` wraps its keys.
  - `Calendar` names months in its `locale` in the month dropdown, and at 200% text scrolls sideways inside a phone instead of running past it.
  - `ColorPicker` is never wider than its container and its swatches wrap. `IconPicker`'s icon grid shrinks with the picker, and `IconPickerValue` shows the fallback for an icon the set no longer has. `EmojiPicker` shows the highlighted emoji's name on two lines with a `title`, and is never wider than its container.
  - `InputOTP` slots narrow to fit a dialog on a phone. `SliderValue` stays on one line. A checked `Switch` thumb moves the right way in RTL.
- 857b5bd: Surfaces, overlays and values hold up under worst-case data
  
  Long unbreakable text (an email, a file name, a URL), 200% text, RTL, huge counts and a 320px phone no longer push text out of its box or under its controls.
  
  - Card, Item, Alert, Empty and DescriptionList text wraps inside its surface. `ItemContent` keeps a minimum width, so `ItemActions` wrap below the text instead of squeezing it. `ItemTitle` no longer carries a `line-clamp-1` that never applied; add `truncate` or `line-clamp-1` with `className` for one line. `AlertAction` takes its own row when the alert is narrower than 16rem. DescriptionList puts details at the end of the row in RTL.
  - `ModalTitle` leaves room for the corner close button, which sits at the inline end in RTL. AlertDialog keeps a margin from the viewport and scrolls when it is taller than the screen. Modal, AlertDialog and Drawer titles and descriptions wrap.
  - Toast aligns its icon and close button with the first line, wraps its title, and moves its actions to a row of their own when it is narrower than 22rem.
  - `StatValue` wraps its `StatDelta` under a long figure instead of past the tile's edge, and a delta with a unit stays on one line.
  - A labelled `Countdown` wraps between units when it is wider than its container.
  - `AvatarGroupCount` grows into a pill for a count wider than its circle.
  - `ProgressLabel` wraps beside a `ProgressValue` that stays on one line, with enough line height that wrapped lines don't overlap.
  - `CircularProgressLabel` wraps inside the ring instead of painting over it. A `CircularProgress` whose `min` equals `max` reads full at that value instead of drawing a broken ring.
  - `AccordionTrigger` wraps a long title, keeps its chevron on the first line and aligns the title to the start in RTL.
  - Timeline moves the time under the event when the timeline is narrower than 16rem, and its content wraps. Timeline is now `w-full`, so in a flex row or another parent that sizes it from its content it takes the full width; set a width with `className` to size it otherwise.
  - The default `BreadcrumbSeparator` chevron points the reading direction in RTL.
  - `CarouselDots` wrap onto a second row instead of squeezing every dot when there are many slides.
- 2ca597f: Tables, rows, pills and chat parts hold up under worst-case data: long names, emails, URLs and paths, large counts, 320px screens, right-to-left layouts and 200% text.
  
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
- 3459474: Nested `Trace` detail keeps its width on narrow screens
  
  Before, each `TraceCollapsibleContent` indented by 1.75rem, so the indent doubled with the text. At 200% text on a 320px phone, three levels of nesting took 168px. In test-results-01, a failure three levels deep kept 24px, and its code block clipped its own header. Now the indent grows with the text only in a row at least 20rem wide. In a narrower row it stops growing with the text: it takes 8.75% of the row, but never less than its 28px at the default text size. The same failure now gets 108px and shows its whole header. At the default text size, Trace looks the same as before at every width.

## 1.0.0-beta.22

### Minor Changes

- 76438db: New Mauve, Olive, Mist and Taupe registry themes
  
  Four more registry themes, ported from shadcn's new base colors. Like the existing themes, each one swaps only the structural grays (backgrounds, borders and text):
  
  ```bash
  npx shadcn@latest add https://keystoneui.io/r/themes/mauve.json
  ```
  
  The theme builder offers the four as base colors too, so a theme code from it can pair one with your own primary, radius and font. Two Olive steps are a little darker than shadcn's, so muted text on the page and a soft Badge on a selected table row keep 4.5:1 contrast.
- c424597: New `Message`, `Bubble` and `MessageScroller` components for chat screens.
  
  - `Message` lays out one turn: an avatar beside a column of header, bubbles and footer. `align="end"` mirrors it for the current user's own messages, and `MessageGroup` spaces a run of turns.
  - `Bubble` is the surface the words go on, in six tones: `default`, `muted`, `secondary`, `outline`, `ghost` and `destructive`. `BubbleContent` can render as a button or a link to make the whole bubble pressable, and `BubbleReactions` pins emoji reactions to its edge.
  - `MessageScroller` is the scrolling log of a conversation. It opens at the latest message, follows a streaming reply with `autoScroll` until the reader scrolls up, keeps the reader's place when older messages are prepended, and shows a jump-to-latest button. Its scroll behavior comes from `@shadcn/react` (MIT), pinned to 0.3.1, which `@keystoneui/react` now depends on.
  - `MessageTyping` says someone is writing, as shimmering text or with `MessageTypingDots`.
  - `MessageFooter` is now a fixed 24px row, so the avatar lines up with the last bubble whatever the footer holds.
- 22b5273: New `PromptInput`, `Attachment`, `Marker` and `Suggestions` components for chat screens.
  
  - `PromptInput` is the field a person messages an agent from: attachment chips above a textarea that grows up to a cap, and a toolbar below it. Enter sends and Shift+Enter adds a line, and the Enter that confirms an IME composition never sends. While `status` is `submitted` or `streaming`, the send button becomes a stop button that calls `onStop`. `onSubmit` receives `{ text, files }`; text and files work controlled or uncontrolled, and pasting a file attaches it.
  - `Attachment` shows a file as a chip or a card, with a type icon or an image thumbnail, its size, upload progress, an error state and a remove button named after the file. `formatFileSize` formats a byte count.
  - `Marker` is a note between messages, such as a day divider ("Today"), an event ("Handed to a person") or a live status, with an optional icon.
  - `Suggestions` is a row of suggested prompts that scrolls sideways in a `Reel`. Pressing one calls `onSelect` with its text.
- 9d52ac1: Code Block gains syntax highlighting, a start line, a destructive variant, a footer and a line part.
  
  - `CodeBlock` takes `startLine` to number a snippet from the middle of a file. The gutter widens to fit the widest number, and `highlightLines` counts from the same numbers.
  - `CodeBlock` takes `variant="destructive"` for failed tool output and errors, tinted from the `--destructive` token.
  - New `CodeBlockFooter` part, for a Show more toggle or a status row below the code.
  - New `CodeBlockLine` part, with `variant` `default`, `added`, `removed` or `highlighted`, for lines you build yourself. Added and removed lines draw a `+` or `−` marker that a selection does not copy.
  - `CodeBlockContent` takes `lines` to render highlighted nodes in place of each line's text, keeping line numbers, `highlightLines` and `diff`.
  - `CodeBlockContent` now sets `dir="ltr"`, so code reads left to right on a right-to-left page.
  - New `@keystoneui/react/use-highlighted-code` (`useHighlightedCode`) and `@keystoneui/react/code-highlight` (`highlightCode` for Server Components, `stripAnsi`) highlight with Shiki's JavaScript engine: no WASM, 13 languages that load on first use, and `"ansi"` for terminal colors. Colors come from your theme's tokens in light and dark, and while code streams only the new lines are tokenized. Shiki is an optional peer dependency: install `shiki` to use these two subpaths. `@keystoneui/react/code-block` does not import it.
  - Existing `CodeBlock` usage is unchanged.
- d2d6503: Titles use `--font-heading` when you set it
  
  Card, Modal, Drawer, AlertDialog, Empty and Questionnaire titles, and the `h1` to `h4` headings inside `ks-typeset`, read `--font-heading`, the variable shadcn/ui presets set, as `var(--font-heading, inherit)`. Until you set it, titles and headings keep whatever font they inherit, so nothing changes for an app that doesn't set it.
- d63850c: New `Questionnaire` component for asking one question at a time.
  
  - New `Questionnaire` component (`@keystoneui/react/questionnaire`): a multi-step form that asks one question at a time, for an agent's clarifying questions in a chat or an onboarding flow. Items can be single choice, multiple choice or free text, required or skippable, and can be disabled when an earlier answer makes them irrelevant.
  - The root is a native `<form>`, so answers are read with `FormData` in `onSubmit`. Continue and Submit validate the active item, and an `invalid` item shows your own error message.
  - Keyboard: Enter confirms an answer, letter or number shortcuts pick one (shown in a `Kbd`), and the arrow keys move between answers.
  - `size="sm"` puts the buttons, the text input and the choice rows on the 32px rung for dense screens. Pass `items` to server-render the active question, the progress and the actions.
  - Adds `@shadcn/react` (pinned to 0.3.1) as a dependency, which provides the headless behavior.
- 9c0beab: New `HoverCard` and `Trace` components
  
  - `HoverCard` (`@keystoneui/react/hover-card`) previews what a link points to, such as a profile or a page, when the link is hovered or focused by keyboard. It opens after 600 ms and closes 300 ms after the pointer leaves; set `delay` and `closeDelay` on `HoverCardTrigger` to change that. The card paints the popover surface and sits on the popover layer, above an open Modal or Drawer.
  - `Trace` (`@keystoneui/react/trace`) shows the steps an agent takes while it works: tool calls, searches, file edits, subagents and sources. `TraceLine` takes `status="running" | "error" | "pending"`; a running title shimmers (frozen under reduced motion), a failed row turns destructive, and a pending row fades. `TraceCollapsible`, `TraceCollapsibleTrigger` and `TraceCollapsibleContent` make a row expand, and a link or a Modal, Drawer or Popover trigger wrapped around a line makes it a row too.

## 1.0.0-beta.21

### Patch Changes

- d7d999b: `Button` with `isLoading` no longer sets `aria-busy`, and it stays focusable while it loads.
  
  - `aria-busy` is gone because JAWS can hide the contents of an element marked busy, which would take the button's name with it.
  - A loading button is now unavailable through `aria-disabled` instead of the native `disabled` attribute, so it stays in the tab order. Focus is no longer lost when a pressed button starts loading. Clicks and key presses are still ignored, and it looks the same as before.
  - A button that is also `disabled` stays natively disabled. Pass `focusableWhenDisabled={false}` to get the old behavior.
  
  For tests: a loading button is no longer matched by `toBeDisabled()`; check `aria-disabled="true"` instead. Snapshots lose `aria-busy` and the `disabled` attribute and gain `aria-disabled`.

## 1.0.0-beta.20

### Minor Changes

- 045ce22: SelectTrigger takes `variant="ghost"`: no edge or fill until hover, focus or open, for a select inside a table row. Every trigger's chevron is softer at rest (muted at 70%) and returns to the muted color on hover, focus and while open.
- 846678c: SelectionBar: the bar is now a Base UI Toolbar (one tab stop, arrow keys move between actions) named by its `SelectionBarLabel`. It keeps showing its last contents while it slides out, so a label written from the live count no longer flashes "0 selected", and it ignores clicks during the exit. New `onClear` makes Escape clear the selection and lets `SelectionBarClose` work without an `onClick`. New `position="sticky"` centers the bar on its content column beside a sidebar. Focus returns to where it came from when an action closes the bar, and a persistent live region announces the count. The surface now paints `bg-foreground text-background`, so custom themes reach it, and it sits on `--z-sticky` (30, below drawers) instead of a literal `z-40`. `SelectionBarButton` gains `shortcut`, `confirmLabel`, `doneLabel` and `disabledReason`; disabled buttons stay focusable and set `aria-disabled` instead of `disabled`. Below 42rem of room, an action with an icon and text shows the icon alone (its text stays as the accessible name) and keyboard hints hide; opt out per button with `collapseLabel={false}`.
- 045ce22: ToggleGroup takes `indicator` (`"check"` or `"checkbox"`), set once on the group, so every pressed item shows a drawn check before its label, for a `multiple` group whose items each turn something on. `ToggleGroupItem` takes `indicator` too, to override the group. `ToggleIndicator` is exported from `@keystoneui/react/toggle`.

### Patch Changes

- 045ce22: Checkbox draws its check as a stroke when checked, and runs it back when unchecked, like Toggle's indicator, instead of fading it in. It uses the duration tokens, so reduced motion stops it. The indicator no longer imports `lucide-react`.

## 1.0.0-beta.19

### Minor Changes

- b1b4e98: Badge pads for an avatar, so it works as a link to a record
  
  A `Badge` that holds an `Avatar`, or any element with `data-slot="avatar"`, now places it 4px from its start, as `Tag` and `ComboboxChip` do. Render an outline Badge as a link with the record's avatar first to point at a related record, such as the lead a customer was won from. Before, the avatar sat 9px in unless you set the padding yourself.
- b1b4e98: Badge: quieter neutral text, soft status tones by default, and a new `BadgeDot`
  
  Behavior change for consumers: a status Badge (`success`, `warning`, `info`, `error`) with no `appearance` now draws the soft tint instead of the solid fill. Set `appearance="solid"` to keep a solid Badge, for a count or an alert that has to stand out.
  
  - **Neutral text is quieter.** `secondary`, `outline` and `ghost` painted their text at the full foreground, about 16:1 on the secondary fill, so a label read as loud as a heading. They now paint `text-foreground/70`: a secondary Badge measures 7.26:1 in light mode and 8.18:1 in dark mode on the page, and at least 6.10:1 on a selected table row.
  - **Secondary keeps its fill on a selected row.** `--secondary` and `--muted` are the same color, so a secondary Badge in a selected or hovered table row lost its fill. Its fill is now a translucent foreground tint, 6% in light mode and 10% in dark mode, which always stands a step away from the row under it. A theme's own `--secondary` and `--secondary-foreground` therefore no longer reach Badge.
  - **Borderless soft tints.** The soft appearance drops its border, since a table's row lines already frame each cell. The fill is 10% of the tone in light mode, down from 15%, and stays at 15% for amber and in dark mode. The text colors are unchanged except dark-mode info, lifted from 72.1% to 74% OKLCH lightness: on the slate and gray registry themes it measured 4.50:1 on a selected row, with no margin. Every tone now measures at least 4.61:1 on every table row, card and popover in all five registry themes and in both modes.
  - **`BadgeDot`.** A status dot that works like any icon: put it in as a child, `<Badge variant="success"><BadgeDot />Active</Badge>`. In a soft status tone it paints the tone's 500 step, brighter than the label; in a neutral or solid Badge it takes the label's color. It takes `data-icon`, `inline-start` by default, and a `fill-*` class to recolor it.
  - **Regular weight for quiet Badges.** `secondary`, `outline`, `ghost`, `link` and soft tones are `font-normal` (400) at the default 12px, so a label reads quieter than the controls around it. The `default` variant, solid tones and `size="sm"` keep `font-medium` (500): light text on a strong fill, and 10px text, need the weight to stay legible.
  - **Hover only where it can be clicked.** Every variant's hover style, including `link`'s underline, now applies only when the Badge renders as a link or a button, which also get `cursor-pointer`. A static label no longer reacts to the pointer. `outline` and `ghost` hover with the same tint as `secondary`, which stays visible on a selected row.
  
  To restore the old look on one Badge: `secondary` takes `className="bg-secondary text-secondary-foreground font-medium"`; `outline` and `ghost` take `className="text-foreground font-medium"`; a soft tone's old border is `className="border-current/30"`.
- 911cda9: New ColorPicker
  
  A row of color swatches chosen like radio buttons, with an optional custom swatch that opens a saturation, hue and hex picker in place: the swatches fade and the picker grows below them, so a popover holding it grows instead of opening a second popup. It takes a controlled or uncontrolled `value`, reports `#rrggbb` as you drag or type (never a half-typed hex), and accepts your own palette through `colors`. `COLOR_PICKER_COLORS`, `normalizeHexColor`, `hexToHsv` and `hsvToHex` are exported. Put it in a `Popover` opened from the color dot it changes, as label editors do.
- b1b4e98: `ComboboxChip` takes Tag's shape, and a `removeClassName` prop
  
  Chips in a multiple `Combobox` are now a pill on the `xs` control rung (24px by default, up from 22px) with their text 10px in, matching `Tag`. The remove button is a round 16px button 4px from the chip's end that fills on hover, with a 24px hit area. An avatar (any element with `data-slot="avatar"`) sits 4px from the start.
  
  The padding is now logical. Before, a chip in a right-to-left layout put its text flush against the start edge and left a gap after the remove button.
  
  `removeClassName` styles the remove button, for example a fill that shows before hover, without targeting its `data-slot`.
  
  Breaking: each row of chips grows by 2px. A chips field 32px tall still holds one row.
- b1b4e98: `CommandInput` takes a `size`
  
  `size="sm"` puts the search input on the 32px rung of the control ladder, for a compact command list in a popup on a dense screen, such as a filter menu beside `size="sm"` buttons. The default stays 40px. The input now fills its group, so the group's size alone sets its height.
- b1b4e98: `CommandList` works from the keyboard without a search box
  
  CommandList: a Command without a CommandInput is now usable from the keyboard. The list joins the tab order, so Tab reaches it, the arrow keys move through the items and Enter picks one; screen readers follow the highlighted item through the list's `aria-activedescendant`. Name the list with its `label` prop. With a CommandInput, nothing changes: focus stays in the input.
- b1b4e98: New `EmojiPicker` component
  
  EmojiPicker: a new component for picking an emoji, built on frimousse. `EmojiPicker`, `EmojiPickerSearch` (on the 32px rung), `EmojiPickerContent` (28px cells, categories, a spinner while loading, a message when nothing matches) and `EmojiPickerFooter` (a bar of one height that shows "Select an emoji…" and then the highlighted emoji and its name, so the grid never moves; with a skin-tone button at the end, as frimousse has, which `skinToneSelector={false}` removes). Arrow keys from the search move through the grid and Enter picks. The emoji data downloads from jsDelivr by default; set `emojibaseUrl` to serve it from your own origin, or `resolveEmojiData` to supply it.
- 911cda9: FilterChips are soft by default, and never primary
  
  The selected chip is now a faint foreground fill with full-strength text, and the other chips are an edge and muted text, so a filter row no longer competes with the primary button or tab above it. `appearance="solid"` fills the selected chip instead, with the foreground rather than `--primary`. Breaking: a row that relied on the solid primary pill now renders soft; add `appearance="solid"` to keep a filled pill. The root's `className` and `render` state gains `appearance`, and the row carries `data-appearance`.
- b1b4e98: Hooks install from the registry, and a new `useReducedMotion` hook
  
  `useMediaQuery` and the new `useReducedMotion` are registry items (`use-media-query`, `use-reduced-motion`), so a copied block can depend on them instead of carrying its own media-query hook. `npx shadcn@latest add https://keystoneui.io/r/use-media-query.json` writes the hook to your hooks directory.
  
  `useReducedMotion` reports whether the viewer has asked for reduced motion. Use it for motion that CSS cannot reach, such as the Web Animations API or a chart library that animates from script; `base.css` already stops CSS transitions under that preference. It is exported from `@keystoneui/react/hooks`.
- b1b4e98: New `IconPicker` component
  
  IconPicker: a new component for the icon a page, project or saved view carries, as Notion and Linear pick one. An Emoji tab (the EmojiPicker) and an Icons tab with a filter, Shuffle and a color button on one 32px row, six colors from theme tokens in a small popover, recently used icons, and a grid of 28px lucide icons, edge to edge, that the arrow keys move through. The value is one string, the emoji or `"rocket blue"`, or `null` from Remove; `IconPickerValue` draws it and `parseIconPickerValue` reads it. `onValueChange` also says what changed the value, so a picker in a popover can close on a pick and stay open while a color or Shuffle changes the icon. Pass `icons` for your own set.
- b1b4e98: Popup rows are 32px, and 28px when compact
  
  Menu, select, combobox and command rows drop from 36px to 32px, the `sm` rung of the control ladder, so a menu opened from a `size="sm"` toolbar has rows the height of the buttons beside it without a prop. `size="compact"` on `DropdownMenuContent`, `SelectContent` or `ComboboxContent` now gives 28px rows, for a long list in a dense popup. Breaking: a popup that set `size="compact"` to get 32px rows now gets 28px; remove the prop to keep 32px.
- b1b4e98: Add RelativeTime and useRelativeTime, how long ago something happened
  
  `@keystoneui/react/relative-time` renders a `<time>` element whose text says how long ago `date` was, such as "5 minutes ago" or "2 weeks ago", with `dateTime` set to the ISO string. `date` takes a `Date`, epoch milliseconds or an ISO string. It formats with `Intl.RelativeTimeFormat` in `locale` (default `en-US`), picks one unit from the elapsed time (now under a minute, then minutes, hours, days, weeks under 35 days, months and years) and rounds down. `numeric="auto"` switches to Intl's natural wording, "yesterday" or "last week". A future date reads "in 3 days"; use Countdown for deadlines. Every mounted RelativeTime shares one timer, which wakes when any instance's text changes and stops when the last one unmounts; `live={false}` turns updates off. Without `now`, the server and the hydrating client render an empty `<time>` with its `dateTime`; with `now`, both render the text against it, then the device clock takes over. The default `title`, the full date and time, appears after hydration. The root renders text only, so it can sit inside a paragraph, and sets no color. `useRelativeTime` returns the signed value and unit for a custom layout.
- 911cda9: Add the `settings-02` block, and retire `settings-01`
  
  `settings-02` is a multi-page settings area: grouped page nav, a search that finds any setting and jumps to its row, a drawer nav on phones, and pages for profile, preferences, notifications, the workspace, people, security, billing, the audit log, tags, statuses, the sidebar, AI agents, an app library and API keys. Breaking: `settings-01` is retired and its registry item no longer exists; install `settings-02` instead.
- 911cda9: New SortableList
  
  A vertical list whose items people reorder by dragging a handle or with the keyboard (Space to pick up, the arrow keys to move, Space to drop, Escape to cancel), with each move announced by the item's name. `SortableList` takes the ids in order and reports the new order through `onValueChange`; `SortableItem` moves as a whole and only `SortableHandle` starts a drag, so controls inside an item keep working. Built on dnd-kit, which `@keystoneui/react` now depends on.
- b1b4e98: `useTableColumnWidths` can keep widths across reloads
  
  Pass `storageKey` and the widths are saved to `localStorage` once a resize settles, and restored after the first render, so a server render and hydration still agree. Saved widths are clamped to the current limits and unknown columns are ignored; `reset()` clears the saved entry.
- b1b4e98: Pin table columns with `pinned`
  
  `TableHead` and `TableCell` take `pinned`, which keeps a column in view while the table scrolls sideways. The column sticks at the inline start and paints its row's background, so the scrolled cells never show through it on a hovered or selected row. The last pinned column draws an edge once the table has scrolled; the edge is reserved from the start, so no column shifts. A second pinned column starts at `--ks-pin-offset`, the width of the pinned columns before it.
  
  `TableRow` exposes its background as `--ks-row-bg` for this, and the table's scroll container gets `data-scrolled` while it is scrolled sideways.
- b1b4e98: Table rows share the header's height, and sticky headers keep their divider
  
  **Breaking for custom row borders:** tables now use separate borders drawn on the cells, so a `border-b` or `divide-y` on a `TableRow`, `TableHeader`, `TableFooter` or `TableBody` no longer paints. Move it to the cells. See the last paragraph.
  
  Body rows used to size to their content under a fixed-height header: 37px for text, 38px with a badge, 49px with an `icon-sm` row-actions button, all under a 40px header. Now `size` sets the header and the body together, on the control ladder:
  
  - **`size="sm" | "default" | "lg"`**: 32, 40 or 48px rows. `lg` is new. The height is a minimum, so a cell that wraps to two lines still grows. Cells have 12px side padding (8px at `sm`) and no vertical padding except 4px at `lg`, so a 32px control or a name over an email fits a 40px row.
  - **`size="sm"` keeps 14px text.** It used to switch the body, footer and caption to 12px. Add `text-xs` on the `Table` if you want the old type size.
  - **`stickyHeader`**: pins the header to the top of a height-capped container: `<Table stickyHeader containerClassName="max-h-96 overflow-y-auto">`. The header paints `--ks-table-surface`, which a filled `Card` sets to `--card`, so it no longer shows as a band in dark mode. `Modal`, `Drawer`, `AlertDialog` and `Popover` set it to `--popover` for the same reason.
  - **Sticky headers keep their divider.** The divider was drawn on the header row, and with collapsed borders it stayed behind when the header stuck. Tables now use `border-separate border-spacing-0` and every cell draws its own divider, which also fixes rows that measured on half pixels (36.5px). Headers made sticky with the old class recipe keep their divider too.
  - **`layout="fixed"` and `truncate`**: a fixed table takes its column widths from the `TableHead`s, and a `truncate` cell cuts its text with an ellipsis instead of widening the table.
  - **Quieter headers.** `TableHead` is regular weight in `text-muted-foreground`, so the data carries the emphasis. The column you sort by returns to `text-foreground`. Add `font-medium text-foreground` to a head to restore the old look.
  - **`wrap`** on a `TableCell` lets a value run onto more lines, with vertical padding (4, 8 or 12px at `sm`, `default` and `lg`) so wrapped lines keep clear of the dividers. A `wrap` cell that fits one line keeps the row at its size.
  - **Resizable columns.** `TableColumnResizer` goes inside a `TableHead` and resizes its column by drag, arrow keys (flipped in RTL), Home/End and double-click or Enter to reset. It is a focusable `separator` with `aria-valuenow`. `useTableColumnWidths` holds the widths, clamps them and gives the total width for the table.
  - **`dividers="grid"`** adds a line between columns as well as under each row, for dense, spreadsheet-like tables. `variant="card"` ignores it.
  - **Checkbox cells keep their end padding.** The shadcn `pr-0` on any head or cell holding a checkbox is gone: a squeezed selection column put the checkbox 1px from the next column's line. A selection column is now 40px (32px at `sm`).
  - **`TableHead` aligns to `text-start`**, so headers follow the cells in RTL. It was `text-left`.
  - **Selected rows** also highlight with `data-selected`, as well as shadcn's `data-state="selected"`. It is a presence attribute, so set it only on selected rows.
  
  If you styled rows or sections with borders, move them to the cells: in the separate border model a `border-b` on a `TableRow`, `TableHeader` or `TableFooter` paints nothing. If you set a height or vertical padding on cells to line rows up, remove it and pick a `size` instead.
- b1b4e98: `TableHeader` and `TableFooter` take their own `size`
  
  Table: `TableHeader` and `TableFooter` take a `size` of their own, so a row-height setting can change the rows while the header and footer keep the 40px rung (`<Table size={rowHeight}>` with `size="default"` on both). Inline padding stays with the `Table`, so labels and totals keep lining up with their cells. Row heights are now inherited custom properties declared by the `Table` and its sections, which also lets a cell's own height class (`className="h-14"`) replace the rung at every size; it used to lose at `sm` and `lg`.
- b1b4e98: Horizontal line tabs sit flush with the content below them
  
  `TabsList variant="line"` in a horizontal `Tabs` no longer pads its triggers or its own sides. The underline is now exactly as wide as the label, the first label lines up with the content edge below, and the labels are spaced by a 24px gap instead of padding. Vertical line tabs, morphing line tabs (`morphing`, whose padding is part of how the active tab grows) and the default (pill) tabs are unchanged.
  
  Breaking: if you relied on the old padding, add `className="px-2"` to each `TabsTrigger` and `className="gap-1 px-1"` to the `TabsList`.
- b1b4e98: Add `Timeline` for activity feeds, record histories and audit logs
  
  `@keystoneui/react/timeline` is an ordered list of events with a line joining each event's marker to the next:
  
  - **`Timeline`** renders an `ol`; `size="sm"` gives 32px rows instead of 40px, on the control ladder.
  - **`TimelineGroup`** puts a run of events under a heading ("September") and labels its list with it. The line stops at a group's last event, so it never crosses a heading.
  - **`TimelineItem`** lays out a **`TimelineMarker`** (an avatar, an icon, or empty for a dot), the **`TimelineContent`** sentence with the verb in a muted **`TimelineAction`**, and a **`TimelineTime`** that renders a `time` element at 12px. Pass `render={<RelativeTime date={…} />}` to let RelativeTime write and update the time while the row keeps its column.
  
  The marker and the line are decorative and hidden from assistive tech, so name who or what in the sentence.
- 911cda9: Toggle: an `indicator` prop for a row of toggles that each turn something on. `"check"` slides a check in before the label while pressed, widening the toggle smoothly from its usual width. `"checkbox"` keeps a box before the label that fills and draws a check, so nothing moves. Both draw the check with a stroke rather than fading it in.

### Patch Changes

- b1b4e98: A highlighted `CommandItem` leaves a nested Checkbox alone
  
  Command: a highlighted item now recolors only its direct children, as Select and DropdownMenu items do, and leaves a Checkbox alone. A checked Checkbox inside a highlighted item kept a white tick on its light fill in dark mode, and the tick faded out and back when the highlight moved.
- b1b4e98: `CommandList` follows a `CommandInput` added or removed later
  
  The list checked for a search box only when it mounted, so an input rendered later left the list as a second Tab stop, and removing the input left the list unreachable. It now updates whenever the input comes or goes.
- b1b4e98: A non-modal Drawer leaves the page beside it usable
  
  `<Drawer modal={false}>` with `overlayClassName="hidden"` used to block clicks on the page anyway: the full-screen viewport that positions the drawer sat over everything. The viewport now lets presses through and the drawer takes them, so the page beside a non-modal drawer takes clicks. Add `disablePointerDismissal` to the root to keep the drawer open while it does. A modal drawer still blocks the page, with or without its overlay.
- 911cda9: FilterChips inside a `Reel` stays on one line, so the Reel scrolls it with its arrows and fade instead of the row wrapping. You no longer need `w-max flex-nowrap` on the row.
- 911cda9: InputGroup: an addon holding only a `Kbd` now sits as far from the side as from the top and bottom, at `sm` and `default`, instead of 12px in from the side.
- 911cda9: Pickers keep a popover's rounded corners
  
  `IconPicker` and `EmojiPicker` take their container's corner radius. Inside a `Popover`, their square background used to paint over the popover's rounded corners and its ring. To round a picker on its own, pass a radius in `className` (for example `rounded-lg`).
- b1b4e98: Registry items list every package they import
  
  `npx shadcn add` installs a component's listed packages and nothing else. Timeline left out `@base-ui/react`; Checkbox, Radio Group, Input OTP, Copy Button and Date Input left out `lucide-react`; Field and Input Group left out `class-variance-authority`. Each now lists them, so adding one of these to an app without those packages no longer leaves an unresolved import.
- 911cda9: Select: options inside a `SelectGroup` sit 4px from the popup's sides, the same as ungrouped options and as their top inset; the group no longer adds 4px of its own. A `SelectLabel` lines up with its options' text.
- 911cda9: Select options sit inside the popup
  
  `SelectContent` now pads its list on every side (`p-1`), as `DropdownMenuContent` and `ComboboxList` already did. A highlighted option no longer runs edge to edge in the popup, and an option's text now sits 12px in, lined up with the trigger's text.
- b1b4e98: `SelectionBarLink` no longer underlines on hover
  
  The link already fills its background on hover, so the underline doubled it and broke into pieces under a count such as "Select all 20". Hover shows the fill alone.
- 911cda9: Softer control edges in dark mode
  
  Dark `--input` drops from 15% to 10% white and `--input-bg` from 5% to 3%, the "input at 30%" the fill was always meant to be. Inputs, select triggers, outline buttons, toggles and filter chips lose about a third of their edge contrast against a card, and their hover fill (`bg-input/50`) still reads above the resting one. Light mode is unchanged. An app that preferred the stronger edge can set `--input: oklch(1 0 0 / 15%)` and `--input-bg: oklch(1 0 0 / 5%)` in its `.dark` block.
- b1b4e98: Pinned cells match the footer and card rows, and skip hidden columns
  
  A `pinned` cell in a `TableFooter` painted the page color, an opaque block in the footer's muted band; it now paints the footer's own fill, and a pinned cell in a `variant="card"` row paints the row's. The edge a pinned column draws once the table scrolls now goes on the last pinned column even when a hidden column sits between pinned ones, such as an ID hidden on phones.
- 911cda9: A pressed toggle reads as pressed
  
  Toggle and ToggleGroup fill a pressed item with the foreground at 8% (10% in dark), with full-strength text, the selected filter chip's recipe. In dark mode the outline variant's own resting fill used to outrank the pressed fill, so a pressed outline toggle looked identical to an unpressed one but for its text color. `secondary` keeps its solid fill, and a consumer's `active:` or `dark:active:` classes still win as before.

## 1.0.0-beta.18

### Minor Changes

- 780faa7: Destructive colors now meet WCAG AA contrast in light and dark mode
  
  The label on a destructive Button did not reach the 4.5:1 contrast ratio WCAG AA asks of normal text. It now does in the style item, all six registry themes and every theme the theme builder generates:
  
  - **Light mode.** `--destructive` is a little darker: `oklch(0.577 0.245 27.325)` becomes `oklch(0.54 0.245 27.325)`. Only the lightness changes; the hue and chroma are the same, and `--destructive-foreground` is still near-white. Label contrast as a browser paints it rises from 4.36:1 to 4.85:1, and from 4.13:1 to 4.54:1 under `hover:bg-destructive/90`. `text-destructive` error text on the page rises from 4.76:1 to 5.30:1.
  - **Dark mode.** `--destructive-foreground` changes from near-white `oklch(0.971 0.013 17.38)` to a dark red, `oklch(0.258 0.092 26.042)`, like the dark-mode success, warning and info foregrounds. `--destructive` itself is unchanged. Label contrast rises from 2.65:1 to 5.58:1, and to at least 4.61:1 under hover. The same dark red marks an invalid checked Checkbox or Radio in dark mode. A darker red with white text could not reach 4.5:1 without pulling `text-destructive` on the dark page below 4.5:1, so the foreground flips instead. `text-destructive` stays at 6.88:1 on the page. A disabled destructive Button's label in dark mode is now as faint as it already was in light mode, about 1.5:1 instead of 3:1.
  
  If you installed the style or a theme before this release, your CSS still has the old values. Run the same add command again, for example `npx shadcn add https://keystoneui.io/r/themes/zinc.json`, or `npx shadcn add https://keystoneui.io/r/theme/<code>.json` for a theme from the theme builder. You can also edit the two values by hand: `--destructive` in `:root`, and `--destructive-foreground` in `.dark`.
- 6aaeef7: Success and warning text now meet WCAG AA contrast in light mode
  
  `--success` and `--warning` are tuned as fills, for a Progress bar or a filled chip. As text on white they measured 3.22:1 and 2.15:1, under the 4.5:1 WCAG AA asks of normal text, and StatDelta, Toast and Alert painted them as text or icons.
  
  - **New `--success-text` and `--warning-text` tokens**, as the `text-success-text` and `text-warning-text` utilities. In light mode they are darker versions of the same hues: `oklch(0.527 0.154 150.069)` for success and `oklch(0.536 0.163 48.998)` for warning, the same amber as the soft warning Badge's text. In dark mode they equal the fills, which already measure at least 7.68:1 and 10.19:1.
  - **StatDelta.** The `positive` and `warning` tones paint the text tokens. On the page, a card or a popover, success text rises from 3.22:1 to 4.94:1 and warning text from 2.15:1 to 5.47:1.
  - **Toast and Alert icons.** The success and warning icons paint the text tokens too. Toast's icons rise to the same figures. On an Alert's tint, the success icon rises from 2.87:1 to 4.41:1 and the warning icon from 1.98:1 to 5.06:1.
  - `--success` and `--warning` are unchanged, so every fill, Progress bar and SelectionBar tone looks as it did. `--info` and `--destructive` need no text token: they measure 5.26:1 and 5.30:1 on white.
  
  The style item and every theme the theme builder generates now declare both tokens; the six registry themes carry no status tones and are unchanged. If you installed the style before this release, your CSS has no `--success-text` or `--warning-text`. The components read each token with its fill as an inline fallback, and `base.css` registers the utilities the same way, so nothing loses its color: an older theme paints exactly what it painted before, still under AA. That includes StatDelta, Alert or Toast source added from the registry onto an older `@keystoneui/react`. Use `text-success-text` and `text-warning-text` in your own markup only once your `@keystoneui/react` includes this release, since the utilities come from its `base.css`. To get the new contrast, run `npx shadcn add https://keystoneui.io/r/default.json` again, run `npx shadcn add https://keystoneui.io/r/theme/<code>.json` for a theme from the theme builder, or add the four values by hand: `--success-text: oklch(0.527 0.154 150.069)` and `--warning-text: oklch(0.536 0.163 48.998)` in `:root`, and `--success-text: oklch(0.723 0.19 149.579)` and `--warning-text: oklch(0.828 0.189 84.429)` in `.dark`.
  
  The MCP server's theme guidance now points status text at `text-success-text` and `text-warning-text`. `keystoneui audit --theme` and the theme builder's contrast panel also measure `--success-text` and `--warning-text` on the page. For a theme without them, the audit measures `--success` and `--warning`, which is what paints, and says so.

### Patch Changes

- bfe3190: Accordion: every part has a `data-slot`
  
  `Accordion`, `AccordionItem`, `AccordionHeader`, `AccordionTrigger` and `AccordionPanel` now render `data-slot="accordion"`, `"accordion-item"`, `"accordion-header"`, `"accordion-trigger"` and `"accordion-panel"`, like every other component's parts. Target them in CSS or tests with `[data-slot="accordion-trigger"]` instead of Base UI's internal attributes. Nothing else about the markup changes.
- e559f38: Checkbox: an invalid, checked checkbox is red in dark mode too
  
  In dark mode a checked `Checkbox` with `aria-invalid` painted the primary fill instead of the destructive one, so the error state disappeared once the box was ticked. A redundant `dark:data-checked:bg-primary` class outranked `aria-invalid:data-checked:bg-destructive`; it is removed, and the checked fill is unchanged everywhere else. Radio was not affected.
- cdba1ea: README: point the theming and AI agent links at the restructured Getting Started docs (the theme tokens reference and the AI agents section).
- 26e8e89: Registry style: the base layer's `@apply` rules now reach your CSS
  
  `npx shadcn add https://keystoneui.io/r/default.json` wrote `@apply: border-border outline-ring/50;` and `@apply: bg-background text-foreground;` into your global CSS. Tailwind ignores a declaration named `@apply:`, so unthemed borders (table rows, separators) drew in the text color and `body` had no theme background, which left a dark-mode page white. The style item now writes each rule as an at-rule (`@apply border-border outline-ring/50;`). If you installed the style before this release, remove the colon after `@apply` in those two rules, or run the add command again.

## 1.0.0-beta.17

### Minor Changes

- f864bf7: Combobox and Button: icon-only controls and loading buttons have an accessible name
  
  Four controls had no name for a screen reader, or lost it:
  
  - The chevron button of `ComboboxInput` is named "Options", with its open or closed state in `aria-expanded`. Under a Base UI `Field.Label` or Base UI's `Combobox.Label` it takes that label as its name instead. A Keystone `FieldLabel` names the input only, so beside it the chevron is "Options".
  - `ComboboxClear`, including the one `<ComboboxInput showClear>` renders, is named "Clear selection" by visually hidden text inside the button, and no `title` is added. `<label for>`, `title`, `aria-label` or `aria-labelledby` each replace it, on `ComboboxClear` or on the element you pass as `render`, and so does visible text inside the element you pass as `render`. Children given to `ComboboxClear` itself are not rendered; `aria-label={undefined}` and `title={undefined}` keep it. Clear omits its hidden fallback when the title contains non-whitespace text, using the render element's `title` prop if present and Clear's own `title` otherwise.
  - A `ComboboxChip`'s remove button is named "Remove" followed by what the chip shows ("Remove Next.js"). Use "Remove" alone when the chip contributes no accessible text. The browser computes the name from the chip itself, so it follows the chip's content when that changes, leaves out text hidden by CSS and icons hidden with `aria-hidden`, and is in server-rendered HTML.
  - A `Button` with `isLoading` keeps its label as its name and sets `aria-busy="true"`. The label is now hidden with `opacity-0` instead of `invisible`, so the button's size and the spinner's position are unchanged.
  
  The chip's children and layout are unchanged. `showRemove` adds a root ID if needed. Only the default name adds the word and ID references. Forward the root `id` when referenced. Set `aria-labelledby` on the chip or render element and forward it unchanged, or supply `removeLabel`. With the default name, the remove button gains `aria-labelledby` and, before its icon, a hidden, empty `<span role="img" aria-label="Remove">`.
  
  Each render reads children once. Use a repeatable iterable or array across renders, including development Strict Mode.
  
  Which of your own names win:
  
  - If you label the chip yourself, the remove button follows: with `aria-label` it is "Remove" plus your label; with `aria-labelledby` it is "Remove" plus the elements you reference. Give a chip you name with `aria-label` a role that can be named, such as `role="group"`.
  - The new optional `removeLabel` prop replaces a chip's whole default name with a plain `aria-label`. A blank `removeLabel` keeps the default.
  - If you replace the clear button's content through `render`: Name icon-only replacements with `aria-label` or `aria-labelledby`. For visible text, replace the rendered button's children. For a title-based name, forward the supplied title unchanged.
  - On the default button, `ComboboxClear` keeps your `title` alongside your `aria-label`. A `title` prop on the element passed directly to `render` overrides Clear's `title`, even when that prop is `undefined`. To keep the chosen `title` on the final button, forward it unchanged through every nested `render`.
  - On a `ComboboxTrigger` or `Button` you render yourself, your `aria-label` or `aria-labelledby` is kept; `ComboboxTrigger` itself has no default name.
  - The chevron and clear button inside `ComboboxInput` take no props, so their defaults cannot be replaced there. To name them yourself, set `showTrigger={false}` and `showClear={false}` and compose your own named `ComboboxTrigger` and `ComboboxClear`.
  
  For tests: a query by role and name finds these buttons, for example a button named "Options", "Clear selection" or "Remove …". The chip's `textContent` is unchanged. Clear's `textContent` includes "Clear selection" while the fallback is present. A loading button's label is now transparent (`opacity: 0`) instead of `visibility: hidden`. With library CSS in Chromium and WebKit, Playwright's `isVisible()` is true for the loading label and jest-dom's `toBeVisible()` is false. Without CSS both are true. In jsdom 30.1.2 jest-dom returns true with or without the compiled CSS. Snapshots of these buttons may gain `aria-label`, `aria-busy` or `aria-labelledby`, the clear button gains a visually hidden span, a chip's remove button gains its hidden word, and the chip root an `id`.
- ffb6165: Strings: replace the built-in English with a StringsProvider
  
  `@keystoneui/react/strings` adds `StringsProvider`, which replaces the library's built-in English for everything inside it. Wrap your app once:
  
  ```tsx
  import { StringsProvider, type StringsOverrides } from "@keystoneui/react/strings";
  
  const strings: StringsOverrides = { modal: { close: "Fermer", footerClose: "Fermer" } };
  
  <StringsProvider strings={strings}>
    <App />
  </StringsProvider>
  ```
  
  With no provider nothing changes: every component renders the same English as before. A part's own prop or children still win over the provider. Nested providers merge, the nearest winning per key; a key left out or set to `undefined` inherits, and `""` is kept. Pass a stable object (a module constant or `useMemo`), since every new `strings` object re-renders the components that read it.
  
  In this release Modal reads it: `modal.close` names ModalContent's corner close button and `modal.footerClose` is the text of ModalFooter's close button. Other components keep their built-in English.
  
  The subpath also exports `useStrings(namespace)`, the frozen English as `defaultStrings` (readable in `"use client"` files only), and the types `KeystoneStrings` and `StringsOverrides`; type your translations as `StringsOverrides`. The registry adds a `strings` item, installed with Modal.

### Patch Changes

- 8dc9076: Slide the sidebar's phone drawer open and closed
  
  The sidebar installed by `admin-01`, `sidebar` and `npm/sidebar` now slides its phone drawer open and closed like a Drawer, and a swipe to close no longer snaps it back open for a frame. If you already installed the sidebar, re-add the same registry item or remove `data-slot="sidebar"` from the phone `<DrawerContent>` in your `components/sidebar.tsx`.
- 1e69df8: Badge: soft status text stays readable on a selected or hovered table row
  
  Four soft status text colors are slightly adjusted, on every surface: in light mode the warning and error text is a little darker, and in dark mode the info and error text is a little lighter. Only lightness changes; the hue, the tinted fill and the border are unchanged, and success, light-mode info and dark-mode warning are untouched. A soft Badge's text now reaches a 4.5:1 contrast ratio on a selected or hovered table row (`bg-muted`, `bg-muted/50`) as well as on the page background; before, light warning and error and dark info and error fell slightly short on a selected row.
- 2c1ce64: Outline Button text color at rest and when disabled
  
  At rest, the default text color for an enabled outline Button has changed from its parent's text color to `text-foreground`. In the FileUpload form example, the "Choose files" label now appears in the foreground color at rest beside the muted dropzone instructions. To keep that muted look at rest, put `className="text-muted-foreground"` on the enabled Button itself.
  
  In light and dark themes, a disabled outline Button defaults to `text-foreground/50` at rest, on hover, while pressed and with `aria-expanded="true"`. This covers the `disabled` prop, a Button disabled by a `<fieldset disabled>`, a disabled native button passed to `render`, `disabled` with `focusableWhenDisabled`, and a disabled Button rendered as a link.
  
  Previously, the focusable and link forms defaulted to their parent's text color at rest, and a native button with the `disabled` prop defaulted to full-strength foreground when expanded.
- dd8f182: FileUpload: an empty list no longer adds a gap under the dropzone
  
  An empty `FileUploadList` no longer adds a gap beneath the dropzone (12px with the default spacing). While it has no rows the list is visually hidden (`sr-only`) instead of a 0px flex item: it stays in the DOM, with its `ref`, `role="list"` and your `className`, and stays exposed to assistive technology, so its accessible name and references to it remain available while it is empty. To keep the old gap, add `empty:not-sr-only` to its `className`. A negative margin you added to cancel the gap can go. With files, the list's layout is unchanged.
- 523fcba: Pagination: a page link with `href` is a link, not a button
  
  `PaginationLink` with `href` now renders a plain `<a>` with the same classes as a ghost (or, when active, outline) `Button`, instead of an anchor rendered through `Button`, which gave it `role="button"`. It now has the link role and no `tabindex`, follows on Enter, and no longer follows on Space. `PaginationPrevious`, `PaginationNext`, `PaginationFirst` and `PaginationLast` with `href` change the same way. Classes, `data-slot="pagination-link"`, `data-active` and `aria-current="page"` are unchanged.
  
  A `PaginationLink` (or Previous, Next, First, Last) without `href`, paging by `onClick`, is now a native `<button type="button">` element instead of an `<a>`. Enter and Space both run `onClick`, as before.
  
  What you may have to change: a test that finds a page link with `href` by role `button` must find it by role `link`. The `ref` type follows `href`: with `href` it is an `HTMLAnchorElement` ref, as before, and a button ref is a type error; without `href` it may be an `HTMLButtonElement` ref. An `HTMLAnchorElement` ref still compiles on a control without `href`, or with an `href` that can be `undefined`, but when `href` is absent it receives the `<button>`. Event handlers on a control without `href` are still typed for an anchor (`event.currentTarget` is typed `HTMLAnchorElement`) while the element is a `<button>`. A control whose `href` is added or removed between renders is a new DOM node (an `<a>` replaced by a `<button>`, or the reverse) and loses focus if it had it. A control with `href` no longer carries `type="button"`. A control with `href` gets an ordinary React click event with no `preventBaseUIHandler`, and `preventDefault()` in its `onClick` cancels the navigation. A control without `href` is a native button. When a `<fieldset disabled>` or a `disabled` prop passed from JavaScript or in a prop spread makes the control match `:disabled`, both the inactive (ghost) and active (outline) variants now use the disabled styles of `Button`. The label defaults to `text-foreground/50`, the cursor becomes `not-allowed` and the button stays at full size when pressed. The old anchor kept its enabled appearance. When an active page control is kept focusable with `disabled` and `focusableWhenDisabled`, its label changes from full-strength foreground to `text-foreground/50` at rest, on hover and while pressed, even with `aria-expanded="true"`. An inline callback ref that reads anchor members (such as `el?.href`) on a control without `href`, or with `href={undefined}`, no longer compiles, because the element is a `<button>`. With `href=""`, DOM Testing Library finds the control by neither the `link` nor the `button` role, so a test fixture needs a non-empty URL. Previously, in a client render, `PaginationLink` with an HTML label (`dangerouslySetInnerHTML`) rendered the HTML with or without `href` only for explicitly passed `children={undefined}` or `children={null}`. Omitting `children` or passing text or `false` made React throw. `PaginationPrevious`, `PaginationNext`, `PaginationFirst` and `PaginationLast` supplied their own children and threw with or without `href`. Now, without `href`, TypeScript accepts the HTML-label prop on all five controls and they drop it at runtime. A `PaginationLink` without `href` that previously showed an HTML label when you explicitly passed `children={undefined}` or `children={null}` now drops the label and renders an empty button. `PaginationLink` shows its children, so pass the label as children. The directional controls keep their own content. Dropping a non-nullish label logs one error per render when `process.env.NODE_ENV` evaluates to anything other than `"production"`. With no replacement and no global `process`, the drop is silent. With `href`, `PaginationLink` renders the HTML when `children` is omitted, `undefined` or `null`. React throws for HTML combined with text or `false`, and for HTML on any directional link.
- 16e6972: RollingNumber's digits keep their width on hinted text
  
  RollingNumber now sets `text-rendering: geometricPrecision` on its root. Where the system rounds each glyph to whole pixels (hinted text, common on Linux), tabular digits differed by a pixel or two each, so a number changed width as its digits changed. In our Linux Chromium measurements with Geist, changing only the digits at the same length now keeps the figure's width; a sign, a separator or a change of length still changes it. The figure is no longer hinted, which is most visible at small sizes, and where text was hinted its width changes once on upgrade (a 12px `1,284` measured about 4px narrower). To restore the browser's default, pass `className="[text-rendering:auto]"`: it replaces the root's value.
  
  Countdown sets the same value on its root, so its placeholder, plain digits, separators and labels render like its animated digits. In our Linux Chromium measurements with Geist, the placeholder and two-digit cells keep the same boxes from the server HTML to the hydrated value; a compact day count or a value past two digits can still widen its cell. Its text is no longer hinted either. `className="[text-rendering:auto]"` on a Countdown restores the browser's default for all of it.
- 25f4b37: Point the dropdown submenu chevron left with a right-to-left `DirectionProvider`
  
  Inside a right-to-left Base UI `DirectionProvider`, the `DropdownMenuSubTrigger` chevron used to point right and now points left. With `<html dir="rtl">` and no provider, it points right. Wrap your right-to-left menu in `<DirectionProvider direction="rtl">` to use the left-pointing chevron.
  
  When a right-to-left row has space left over beside its label, the chevron can now move to the row's inline end (on the left).
- a9a1986: A dropdown submenu prefers the left side inside a right-to-left DirectionProvider
  
  Inside a right-to-left Base UI `DirectionProvider`, `DropdownMenuSubContent` with no `side` now prefers the left: when there is room, it opens to the left of its row and slides out from the row. Before, it preferred the right. For a horizontal row laid out right to left, the left edge is its inline end. Menus without a right-to-left `DirectionProvider` are unchanged, including under `dir="rtl"` on the document alone. An explicit `side` sets the preference in either direction, and Base UI can flip it to the other side when there is no room, as it does the default; set `side="right"` to keep the former placement.

## 1.0.0-beta.16

### Patch Changes

- 91ff1fb: Badge: the link variant's hover underline shows at `size="sm"`
  
  A `<Badge variant="link" size="sm">` painted no hover underline: the 4px offset put the line outside the 16px box, where the Badge's overflow clip removed it. The link variant now uses `underline-offset-2`, like a linked status Badge, so the underline is visible at `size="sm"`; at the default size it sits 2px higher than before. Measured in Chromium.

## 1.0.0-beta.15

### Minor Changes

- 157364d: Badge: status tones in solid and soft appearances
  
  Badge has four status tones, `variant="success"`, `variant="warning"`, `variant="info"` and `variant="error"`, and a new `appearance` prop that draws each of them `"solid"` (the default) or `"soft"`, a tinted fill with a border in the tone's color. The status colors are Tailwind palette steps chosen for Badge, with a pair for light and one for dark; no theme token changes. A status Badge rendered as a link keeps its fill on hover and underlines its text. Other variants ignore `appearance`.
  
  Behavior change for consumers: a Badge with `variant="destructive"` now draws the solid red by default. Use `appearance="soft"` for the tinted look, which now has a border, a slightly deeper red in light mode and a slightly fainter tint in dark mode. Prefer `variant="error"`: `destructive` is deprecated on Badge and will be removed in a later release. The red is now a fixed palette red, like the other three tones, so a Badge no longer follows a customized `--destructive` token; only its focus-ring color modifiers (`focus-visible:ring-destructive/20`, `dark:focus-visible:ring-destructive/40`) still do. Button's `destructive` variant and the `--destructive` token are unchanged.
- 72b9d83: Add `overlayClassName` to ModalContent, DrawerContent and AlertDialogContent
  
  Each part renders its own overlay, so until now the overlay could only be restyled with global CSS. The new `overlayClassName` prop is merged over the overlay's default classes, so yours win: `bg-black/20` lightens it and `hidden` removes it. Omitted, nothing changes. Hiding the backdrop preserves the default focus trap and document scroll lock.
- 1390ce0: Morphing Tabs: the pill stays within the tabs it moves between
  
  In a `morphing` `TabsList`, the selection pill (and the line variant's bar) could pass the outer edges of the tabs it moved between while a label grew. In the default font, the old pill crossed a participating tab's outer edge by up to about 2px for pill, 8px for rounded and 19px for line. At the end of the list the corresponding maxima were 0px, about 4px and about 15px. On the documented short-label switches the edge paths closely match the previous release. The filled pill keeps its round caps during the glide.
  
  Behavior change for consumers (no prop, export, slot, class or element changes):
  
  - During a glide the pill sets inline `left`, `top`, `width`, `height`, `right: auto` and `bottom: auto`. At rest it removes its geometry and preserves unrelated inline declarations. Update style snapshots or read the bounding box. Motion previously supplied transform, transform origin and shared-layout opacity and pointer-event styles. A `ResizeObserver` on the pill now sees its animated layout size. The controller samples author insets when the switch starts, and its inline geometry takes precedence while moving. Percentage insets and the line's bar height are sampled when the switch starts; a change to them during the switch shows when it ends. Remove positional and size transitions, including `transition-all`, from the pill slot. Color and opacity transitions can remain.
  - The pill no longer joins an app's `LayoutGroup` or a parent `motion` element's `layout` animation.
  - At rest, inserting, reordering or closing tabs moves the pill with its tab immediately. Removing the active tab as its neighbor becomes active places the pill directly on the neighbor.
  - If a participating tab is disconnected or belongs to another list when the controller next checks, the glide ends and the pill returns to its CSS position.
  - On each frame the controller can measure a connected list with positive width and height, the pill stays within the outer edges of the tabs taking part in the glide, to within one CSS pixel. These include the tabs involved in earlier selections during the same glide. This holds under positive, axis-aligned ancestor scales. The pill's inset and minimum-size rules must allow it to fit. Changes after the controller's frame pass, rotations, skews, perspective, reflections, transforms between the list and its tabs, and CSS animation or transitions on pill geometry fall outside it. Tabs moved between lists by DOM manipulation, a tab rendered through a portal into a container that another component removes, and glides between tabs more than about 100,000 CSS pixels apart are also outside it.
  - `<MotionConfig reducedMotion="always">`, a static `MotionConfig` and the system's reduced-motion setting still make the pill jump.
  - Resizing the window during a switch: the pill keeps following the tabs instead of finishing early.
  - A rapid selection starts the next glide from the pill's current box, clipped to the span of the tabs after the selection commits. If the boxes no longer overlap, the pill appears on the selected tab. It did not carry velocity before either; the docs no longer say it does.
  
  The registry Tabs item includes the new controller, and the base stylesheet comment explains why the leaving panel is hidden.

## 1.0.0-beta.14

### Major Changes

- 6b938a5: Scrollable Tabs scroll in a Reel
  
  `<TabsList scrollable>` keeps its look (a bare chevron at each edge with more tabs, and an edge fade) and is now built on [Reel](/docs/components/reel). For users of `scrollable`:
  
  - The scroll arrows are no longer buttons. They are not Tab stops, so the tab order loses up to two stops: none when the tabs fit, one at either end, two in between. They are not in the accessibility tree, and a press does not take focus. Tab enters the list at its one roving tab stop, and the arrow keys, Home and End move between tabs as before.
  - A press on an arrow scrolls 80% of the visible width instead of 150px. Under `prefers-reduced-motion` it jumps instead of gliding.
  - Arrows still show on every device, phones included. Each arrow shows when more than 1px remains in its direction. Previously the left arrow appeared at any positive scroll offset in left-to-right layouts.
  - The chevron no longer draws over a tab. While an arrow shows, the first five spacing units (1.25rem with the default spacing scale) of the row on that side are hidden, track included. At the default 16px root and spacing scale this leaves 20px of clear surface, including at the end before any scrolling. The fade beyond that strip is 2rem deep where scroll-driven animations are supported. Browsers without scroll-driven animations also hide the row beneath each visible chevron and draw a fixed gradient after the strip. Previously they showed the tab at full opacity beneath the chevron. The arrow and its hidden strip appear and disappear together, at once.
  - Hovering or pressing an arrow turns the chevron to the foreground color. At the default 16px root and spacing scale, the press target is 24px wide (previously 22px) and spans the list's height.
  - The active tab is brought into view when the list appears and when another tab becomes active, if the list has room and the tab has width at that moment. A later resize does not bring it into view again. The first reveal, and a reveal when the list regains room after being hidden, jump; later ones glide, or jump under reduced motion. A tab that is already clear issues no scroll, so a glide in flight continues. A change of the active tab from code scrolls the list to it as well, replacing a scroll in progress, including someone's swipe. A tab focused from the keyboard is moved clear the same way, instantly. At those defaults the reveal aims for 52px of clearance, as far as the scroll range allows. A tab wider than the space aligns at its start. None of this moves focus or scrolls the page.
  - In `morphing` mode, Reel uses the trigger's width at the time of the reveal. If its label grows afterwards, part of the label can remain under the fade or outside the viewport. This is most likely on a tab near the end of the row.
  - The scroller contains horizontal overscroll (`overscroll-behavior-x: contain`), so a sideways swipe at either end no longer scrolls or navigates the page.
  - In right-to-left, a scrollable list's fade, arrows and paging mirror, as described for Reel. Put the explicit `dir` on an ancestor of the whole list (the `Tabs` root works); `dir` on `TabsList` alone is below the arrows. The arrows' sides and the paging follow the computed direction, and the fade and the chevrons follow the nearest explicit `dir`. Base UI's `DirectionProvider` still sets the arrow keys' direction. The rest of Tabs' right-to-left support is unchanged.
  - Arrow availability now also updates when tabs are added, removed or relabelled without the list changing size.
  - At root font sizes below 16px the list keeps at least 4px of padding so focus outlines are not clipped; at a 10px root it is 3px taller.
  - Combining `scrollable` with vertical Tabs still scrolls horizontally.
  - To choose when the arrows show or how they look, leave `scrollable` off and wrap the `TabsList` in your own `Reel`. Reel finds the active tab by its `aria-selected`.
  - Change the fade's depth with `--ks-reel-fade-size` on `Tabs` or any ancestor, for example `className="[--ks-reel-fade-size:1rem]"`.
  - The `@keystoneui/react/tabs` entry point now statically imports Reel, which imports Button, whether or not `scrollable` is set. Installing `tabs` from the registry also installs `reel` and its `button` dependency.
  - **Breaking for anyone who styles or tests the scrollable list:**
    - `data-slot="tabs-list-wrapper"`, `"tabs-list-scroll"` and `"tabs-scroll-button"` are removed. Use `reel`, `reel-viewport` and `reel-arrow`. `reel-arrow` is the chevron's picture, a `span`. The element that takes the press is its parent, `[data-slot="reel"] > span[data-side]`.
    - Both arrows are always in the DOM, hidden with `visibility`, and come after the scroller. Selectors relying on the old buttons, their labels, their order or their focus no longer match.
    - The accessible names "Scroll tabs left" and "Scroll tabs right" are gone, so `getByRole("button", { name: "Scroll tabs right" })` no longer finds anything.
    - `[data-scrollable]` moves from the scroller to `[data-slot="tabs-list"]`.
    - The registered lengths `--tabs-fade-left` and `--tabs-fade-right` and the `tabs-scroll-fade` keyframes are removed. `--ks-reel-fade-size` sets one depth for both edges; it does not replace two independently animated lengths.
  
  Tabs now stores a function-valued selection or `defaultValue` without invoking the function. Previously, initializing or updating Tabs' internal state could call it. In uncontrolled morphing lists this could put the pill and expanded label on the tab matching the return value, or leave them without a matching tab. Morphing lists also keep the pill and label on the previous selection when a user activation is canceled and clear them for a controlled null selection.

### Minor Changes

- 8bd6f76: Add Countdown and useCountdown, the time left until a deadline
  
  `@keystoneui/react/countdown` shows the time left until `target` (a `Date` or epoch milliseconds) as compact digits (`01:36:53`, or `2d 04:12:33` with days) or as labelled groups (`variant="labelled"`), in three sizes. It rounds up to the smallest unit it displays and works the value out from the clock on every tick, so a late tick, a background tab or a sleeping device may skip values but the next tick shows the right one. With matching props and compatible Intl locale data, the server and the hydrating client render the same `--` placeholders. After hydration, a valid target and a finite clock reading produce the live value. `onComplete` runs once when the current run completes. Changing to another target and back starts a new run. The root defaults to `role="timer"` and the accessible name "Time remaining". Countdown leaves `aria-live` unset. Visually hidden text exposes the remaining time in words using `locale`, which defaults to `en-US`. `animated` renders each value as a RollingNumber that rolls down, so every Countdown build includes RollingNumber's code. `useCountdown` returns the same parts as numbers for a custom layout. Copying the compact form gives its text once; copying the labelled form gives each label and value once, on separate lines (tested in Chromium).
- 6b938a5: Reel: plain arrows and an adjustable fade
  
  - `arrowVariant="plain"` draws each arrow as a bare chevron in the muted text color, with no fill, border or shadow, for a row with its own track, such as tabs. A bare chevron cannot cover what is under it, so while a plain arrow shows, Reel hides the first five spacing units (1.25rem with the default spacing scale) of the row on that side, and the fade starts after that. This also holds in browsers without scroll-driven animations. `arrowVariant="default"` (the default) is the round outlined arrow. `arrows` still decides when either style can show.
  - Set `--ks-reel-fade-size` (a length with a unit) on the Reel or an ancestor to choose the depth of the soft fade. Unset, it is 3rem where an arrow can show (2rem for plain arrows) and 1.5rem elsewhere.
  - Reel clears a keyboard-focused or current item by the greater of 48px, the arrow's width, and any hidden strip plus the fade depth, wherever the available scroll range allows.
  - The scroller is its own stacking context in every browser, so an arrow stays above row items that set a `z-index`.
  - Reel also treats `aria-selected="true"` as current. A row that already contains an element with `aria-selected="true"` (a tab, a listbox option) is now scrolled to it when the Reel gains room or the selection changes; when several items are marked, the first in DOM order is used, so an earlier selected element takes precedence over a later `aria-current` or `data-selected` item.
- fe1420f: Add RollingNumber, a formatted number whose changed digits roll
  
  `@keystoneui/react/rolling-number` prints `value` exactly as `Intl.NumberFormat(locale, format)` does and, when `value` changes, rolls only the digits that changed, one row each, up when the value rose and down when it fell (`trend` fixes the direction). The roll is a CSS transition timed by `--duration-slow` and is skipped under `prefers-reduced-motion` and with `animated={false}`. In animated mode, assistive technology receives one visually hidden formatted value and the moving digits are hidden. With `animated={false}`, the visible text is the accessible value. Copying the number gives the same text as copying the plain formatted number, once (tested in Chromium). The default locale is `en-US`; for consistent server and client text, use the same value and formatting options, a locale supported by both runtimes, and compatible Intl locale data. A number that gains or loses a digit changes width at once, and in mixed-direction text, the placement of digit groups, signs, currency and percent symbols can differ from plain text.
  
  RollingNumber passes `locale` and `format` untouched to `new Intl.NumberFormat(locale, format)` each time React calls it, so the text and any error are Intl's. It compares the options Intl resolved (`resolvedOptions()`) with those of the render before. When they are the same, changed digits roll, even if you pass a new object every render. When they differ, the number snaps to the new text.
  
  `format` and `locale` must be plain data. When the number or its resolved formatting changes, React calls the component again and Intl reads the inputs again. StrictMode adds another call during development. A digit that rolls adds one more call two frames later. An options object or locale whose getters return a different value, or throw, on a later read is not supported. An object edited in place is read again the next time the component renders.

## 1.0.0-beta.13

### Minor Changes

- f0bed28: Add FileUpload
  
  `@keystoneui/react/file-upload` chooses files by picker, drop or opt-in paste, validates them and keeps a `File[]` of new files, with rows that show the app's upload status, progress and errors. It never uploads: the app does, and a hidden form input mirrors the value for native submit, reset and `required`.
- 681a513: Add Reel, a native sideways scroller for one row of controls
  
  `@keystoneui/react/reel` wraps exactly one row (a list of links, FilterChips) and scrolls it sideways when it is wider than its container. Each edge fades only where there is more to scroll, through a mask on the row (`ks-scroll-fade-x`), so it works on any surface. With `arrows="pointer"` (the default) an arrow appears at each end that has more to scroll, only on a device with a mouse or trackpad; `"always"` and `"none"` override that. A press scrolls 80% of the visible width.
  
  - Arrows are never Tab stops, are hidden from assistive technology, and a press on one does not take focus.
  - Reel clears a keyboard-focused or current item by the greater of 48px and the fade depth wherever the available scroll range allows. An item wider than the clear space aligns at inline start. Reel reveals the current item (the first with a nonempty `aria-current` other than `false`, or with FilterChips' `data-selected` present and other than `false`, comparing each value case-insensitively) at mount, on regaining room, and when a different item becomes current, provided the Reel's last measured content width and the item's bounding-box width are both positive. Reel preserves focus and the page's scroll position. Giving the item width later does not by itself trigger a reveal. If the current item gets its width later, or is moved to another row, give the Reel a new `key` or unmark the item and mark it again in a later update.
  - Reduced motion turns the glide into a jump. To align the arrows' sides and paging (computed direction) with the fade and chevrons (the nearest explicit `dir="ltr"` or `dir="rtl"` on the Reel or an ancestor), put the explicit direction on an ancestor of the whole Reel and let the scroller and arrows inherit it.
- 10f0257: TablePagination shows the row count on phones
  
  `TablePaginationInfo` now shows at every width: below `lg` it sits on its own row above the controls instead of being hidden, so a footer that renders a count grows from 32px to 60px on phones, and from `lg` up the default layout does not change. Because the component now sets `lg:` layout classes, an unprefixed layout class of your own, such as `flex-wrap` on `TablePagination` or `flex-none` or a `w-*` width on `TablePaginationInfo`, now loses to them from `lg` up; prefix it with `lg:` to keep it there. A footer with an empty info slot is unchanged at every width; a slot that holds only whitespace or an empty wrapper element is not empty, so that footer keeps the extra row. To keep the old behavior in a composed footer, pass `className="hidden lg:block"` to `TablePaginationInfo`; a props-driven footer has no info element to take a class, so pass `className="[&_[data-slot=table-pagination-info]]:max-lg:hidden"` to `TablePagination` instead.

### Patch Changes

- 6528145: Table state without rows in the admin-01 table files
  
  The installed `use-data-table.ts` now also exports `useTableState`, which holds the table's filters, sort, page, page size, selection and hidden columns without any rows. `useDataTable` accepts the same config and returns the same named fields. `FilteredEmpty` takes an optional `emptyTitle`, shown when nothing is filtered in place of "No … yet". Existing copies behave as before. The files ship in `admin-01`, `users-01` and `npm/users-01`.
- d5d9981: Add a package flavour of the sidebar
  
  For apps that use the `@keystoneui/react` package instead of vendored components: `npx shadcn@latest add https://keystoneui.io/r/npm/sidebar.json` installs the same `sidebar.tsx`, importing `@keystoneui/react/*`, and is tested with 1.0.0-beta.11. It installs `@base-ui/react` unpinned, so keep yours at the version `@keystoneui/react` pins.
- 681a513: Fix `ks-scroll-fade-x` fading the wrong edges in right-to-left
  
  In a right-to-left container the inline start is the right edge, but the mask was always drawn from the left, so at the start of the row the visible right edge faded and the left edge, with more content beyond it, did not. The horizontal fade follows the nearest `dir="ltr"` or `dir="rtl"` on the scroller or an ancestor. A CSS direction or `dir="auto"` inherits the fade setting from that boundary. With neither boundary the fade defaults to LTR. Explicit LTR rows and the default LTR gradient render as before. The vertical fade is unchanged.
- 5aaf279: Use the sidebar's 18rem phone drawer width
  
  The sidebar installed by `admin-01`, `sidebar` and `npm/sidebar` now opens an 18rem drawer on either side at phone widths.

## 1.0.0-beta.12

### Minor Changes

- 0db2e76: Add `FilterChips`: pill-shaped choices that filter one list in place
  
  `FilterChips` with `FilterChip` (`@keystoneui/react/filter-chips`) is a single-choice row on a radio group: at most one chip is selected, the selected chip cannot be switched off, and a chip can show a result count. An unselected chip with a count of 0 is disabled unless `disableEmpty={false}`, and `formatCount` prints every count.
- 761d5a1: Tag gains a `remove` prop that puts the X beside the toggle
  
  New: pass the remove button as `remove`, `<Tag remove={<TagRemove onClick={…} />}>React</Tag>`. Tag then renders a pill `<span data-slot="tag">` holding the toggle `<button data-slot="tag-toggle">` and the remove button side by side, so there is no longer a button inside a button (invalid HTML, which React warns about and which can break hydration). It looks the same as before. Clicking the X does not toggle the tag. When the tag is disabled, its X is disabled too.
  
  On a Tag with `remove`, `className`, `style`, `dir` and `hidden` go to the pill, so layout and hiding classes act on the whole pill, X included. `ref`, `aria-*`, other `data-*` attributes and event handlers go to the toggle button. The pill carries `data-pressed` and `data-disabled`: style its states with `data-pressed:` and `data-disabled:`, because `aria-pressed:`, `disabled:` and `focus-visible:` classes do not match a `span`.
  
  `remove` is typed `Exclude<ReactNode, true>`. `null`, `undefined`, `false` and `""` render a plain Tag, so `remove={canRemove && <TagRemove />}` works (but `0` is given: `remove={count && <TagRemove />}` renders a pill reading "0"); a bare `<Tag remove>` is a type error (and a plain Tag at runtime). Any other value renders the pill, even one that renders nothing. A wrapper that forwards the prop should type it `TagProps["remove"]`, since a `ReactNode` may be `true`. Pass one remove control per Tag: two `TagRemove`s overlap.
  
  What a removable Tag costs compared with the child form:
  
  - `justify-*`, `gap-*` and `cursor-*` classes act on the pill, not on the label row inside the toggle. In a stretched pill the label stays centered; `[&>[data-slot=tag-toggle]]:justify-start` puts it at the start (the X stays at the end).
  - `ref` lands on the toggle and `style` on the pill, so a library that measures the ref and moves the styled element (drag and drop, an anchored popup) sees two different elements.
  - A custom control that is not a `TagRemove` is not disabled with the Tag: it stays tabbable and clickable.
  - A `Tag remove` placed directly in a plain Base UI `ToggleGroup` gets none of the X's key handling: arrows, Home and End pressed on the X act from the group's current item rather than from the X's own Tag, and Shift+Tab goes to the previous tab stop rather than to the X's own toggle. Inside a group, use `TagGroup` with `onRemove`.
  
  Unchanged: a Tag without `remove` renders exactly as before, and `<Tag>React<TagRemove /></Tag>` (the X as a child) still works and still renders the X inside the toggle. Use `remove` in new code.
  
  `TagGroupItem` keeps its API, but with `onRemove` on the `TagGroup` each item now renders as `<span data-slot="tag-group-item">` holding `<button data-slot="tag-toggle">` and `<button data-slot="tag-remove">`. If you select on the old structure, check:
  
  - `[data-slot="tag-group-item"]` is now the pill `span`; the button with `aria-pressed` is its `[data-slot="tag-toggle"]` child, and the label is inside that button.
  - `[data-slot="tag-remove"]` is the toggle's next sibling, not its child.
  - A `ref` or `data-testid` on the item lands on the toggle button; `className` lands on the pill, so `justify-*`, `gap-*` and `cursor-*` no longer reach the label row (see above).
  - The toggle's accessible name is now its label alone ("Alpha", not "Alpha Remove"); the X is a separate button named "Remove". A test that finds the toggle by its old name needs the new one.
  - Arrow keys, Home and End pressed on an X move from its own item with the group's orientation, and Shift+Tab goes back to that item, as before. Inside a Base UI `Toolbar` the Toolbar's orientation rules and Home and End do nothing, as before. One difference: in a group with `loopFocus={false}`, an arrow on the first or last X that cannot move now leaves focus on that item's toggle rather than on the X.
  - A custom remove control inside a `TagGroup` still uses the child form (`<TagGroupItem>Alpha<TagRemove>…</TagRemove></TagGroupItem>`), which nests a button in a button as before.
  - Turning `onRemove` on or off at runtime keeps each item's pressed state and focus, but remounts the label's children.

### Patch Changes

- 64d078a: Function `className` now works on every Accordion part and on `CollapsibleContent`.
  
  `Accordion`, `AccordionItem`, `AccordionHeader`, `AccordionTrigger`, `AccordionPanel` and `CollapsibleContent` accept `className` as a function of the part's state (`className={(state) => state.open ? "…" : "…"}`), as their types already declared. Before this, the function was silently dropped and none of its classes reached the element. The function is now called with the Base UI state and its result is merged over the part's own classes, exactly as a string `className` is. A string `className` behaves as before.
- 7f0520f: Carousel auto-hide arrows keep Button's transitions
  
  With `autoHideArrows`, the previous and next arrows transitioned only `opacity`: the fade's `transition-opacity` replaced Button's own transition list, so the hover color and press scale snapped. The arrows now fade and keep every transition Button has.
- 0a93a81: CodeBlock `wrap` wraps unbreakable tokens
  
  With `wrap`, a line with no break opportunity (a URL, a hash, a base64 string) now wraps instead of scrolling sideways. With `lineNumbers` as well, a wrapped line starts beside its number and its later rows indent past the gutter. Blocks without `wrap` are unchanged.
- 373ccef: Disabled Checkbox and RadioGroupItem dim outside a Field
  
  A disabled `Checkbox` or `RadioGroupItem` now dims to 50% opacity and shows the not-allowed cursor on its own, not only inside a disabled `Field`. Base UI renders both controls as a `<span>`, which `:disabled` never matches, so the `disabled:` styles did nothing; they now key on Base UI's `data-disabled` attribute as well. Inside a disabled `Field` the control stays at 50%: it does not dim twice.
- 3303f33: DropdownMenuSubContent honours its size prop
  
  `<DropdownMenuSubContent size="compact">` now renders 32px items, as `<DropdownMenuContent size="compact">` does. The prop was typed but never reached the popup, so a compact submenu kept 36px rows. A submenu still does not inherit its parent menu's size: pass `size="compact"` to both.
- 4792f53: Breadcrumb links, carousel dots, Tabs scroll buttons, Toast action and cancel buttons, and the CodeBlock scroll region show the library's keyboard focus outline
  
  They showed the browser's own 1px focus ring. They now draw the same 2px `ring/50` outline as `Button`, offset 2px. `CodeBlockContent` draws it 2px inside its edge, because the `CodeBlock` root clips anything outside.
- 744cea3: `TagRemove` and the `Toast` close button show a keyboard focus outline again
  
  Both paired `outline-none` with `focus-visible:outline-2`. In Tailwind v4, `outline-none` also sets `--tw-outline-style: none`, and `outline-2` reads that variable, so the focus outline computed to `none`. They now draw the same 2px `ring/50` outline, offset 2px, as `Button`. A mouse click still shows no outline.
- 4b77d23: Function `className` now works on 91 more parts whose type accepts one.
  
  Base UI lets `className` be a function of the part's state (`className={(state) => state.checked ? "…" : "…"}`). The prop types of 91 parts already declared it, across Button, Checkbox, Switch, RadioGroup, Toggle, ToggleGroup, Tag, TagGroup, Tabs, Slider, Progress, CircularProgress, Avatar, InputOTP, Select, Combobox, DropdownMenu, Popover, Tooltip, Modal, Drawer, AlertDialog, Carousel arrows, CopyButton, CodeBlock's copy button, InputGroupButton and SelectionBar. Before this, those parts silently dropped the function. Now Base UI calls it with the part's state, and the result is merged over the part's own classes exactly as a string `className` is. A string `className` behaves as before.
  
  `ComboboxInput`'s `className` type now accepts only a string. It applies `className` to its `InputGroup` wrapper, which is a plain element, so the function its type used to accept was silently dropped; passing one is now a type error. Props typed with Base UI's wider type (for example `ComboboxPrimitive.Input.Props`) no longer spread into `ComboboxInput` without a type error, even when their `className` is a string; type them as `ComboboxInputProps` instead, or omit or narrow `className`.
  
  `@keystoneui/react/utils` gains `mergeClassName(base, className)`, the helper these parts use. A registry install receives it inlined into each component file that needs it, so `@/lib/utils` still only has to provide `cn`.
- b9d362f: Add package flavours of users-01 and filter-pills
  
  For apps that use the `@keystoneui/react` package instead of vendored components: `r/npm/users-01.json` and `r/npm/filter-pills.json` install the same files, importing `@keystoneui/react/*`. `npm/users-01` needs 1.0.0-beta.11 or later; `npm/filter-pills` is tested with 1.0.0-beta.11. Both need a `components.json`. Existing items are unchanged.
- 7a09053: Install the sidebar on its own
  
  The collapsible sidebar from `admin-01` is now its own registry item, installed with `npx shadcn@latest add https://keystoneui.io/r/sidebar.json`. It writes the same `components/sidebar.tsx` the block ships. The docs now say that `SidebarInset` already sets `min-w-0`, and that passing `open` and `onOpenChange` does not stop the `sidebar_state` cookie from being written.
- 235e208: Disabled Slider thumb no longer dimmed twice
  
  A disabled `Slider` dimmed its thumb to 50% on top of the 50% already applied to `SliderControl`, so the thumb showed at 25% opacity, fainter than the track and range around it. The thumb now inherits the control's dimming only and matches the rest of the disabled slider at 50%. Cursor, track and range are unchanged.
- d6e6f7c: Long TagGroupItem labels end in an ellipsis
  
  A `TagGroupItem` label too long for its container now ends in an ellipsis, as a `Tag` label does, and the remove button from `onRemove` stays visible inside the pill. Before, the label was cut off with no ellipsis and pushed the remove button out of view. Short labels look the same as before, including a `{" "}` between an icon and the label.
  
  This also fixes `Tag`: an ordinary space on its own between parts, such as `<Icon />{" "}<strong>Label</strong>`, no longer adds a second 4px gap and widens the pill. A non-breaking space is still part of the label.
- 8c3d012: Joined ToggleGroup items no longer shrink while pressed
  
  Joined items (`spacing` 0, the default) no longer shrink while held and gain press feedback using their variant's hover tokens; spaced groups and a single `Toggle` keep their press scale. Your `hover:` fill can give way while held, and `dark:hover:` does so in dark `outline` (including on items); `dark:hover:` in `default` and `secondary` retains its previous precedence, other on-item appearance is unchanged, and press fills can be customized with `active:` or with `dark:active:` to override dark rules.
- 903710b: ToggleGroup: vertical groups move focus with the Up and Down arrows
  
  `<ToggleGroup orientation="vertical">` stacked its items but still moved focus with ArrowLeft and ArrowRight, because `orientation` only set `data-orientation` and never reached the Base UI primitive. It is now passed through, so a vertical group responds to ArrowUp and ArrowDown. Horizontal groups, including their mirrored arrows under `dir="rtl"`, are unchanged.
- effa2c7: Add the users-01 block
  
  The admin users table on its own (filter pills, sort and columns menus, a selection bar, a user record view and URL-synced state), installing the same files as `admin-01`. The `admin-01` tables now also show rows that arrive after mount.

## 1.0.0-beta.11

### Minor Changes

- 95fc36f: Nested bottom drawers now stack. A `Drawer` rendered inside another drawer's `DrawerContent` already nested in Base UI, but nothing showed it: the front drawer covered the one behind. Now, while a nested drawer is open, the drawer behind steps back (5% narrower and 0.75rem higher per drawer in front of it) and takes the front drawer's height, so its top edge peeks out above the front one the way an iOS sheet stacks. Swiping the front drawer down eases the one behind back into place rather than snapping at the end.
  
  `DrawerContent` no longer carries `h-auto`. Its height is still `auto` by default; while a nested drawer is open it follows Base UI's measured heights so the change can animate. That rule lives in `@layer components`, so an `h-*` class you pass to `DrawerContent` still wins.
- 95fc36f: `Stepper` steps move faster, and `StepperContent` can stop animating its height.
  
  The step transition is a 350 ms spring (the length of an iOS push), down from 500 ms. A step is a drill-in made several times in a session, in and back out, and half a second each way made every edit through a stepped drawer feel slow.
  
  `StepperContent` takes `animateHeight` (default `true`). Turn it off where the container is a fixed height anyway (a sheet pinned to a set height, say) and the measured height would otherwise be animated, on the main thread, for no visible change.

## 1.0.0-beta.10

### Patch Changes

- 76a0eb7: No motion on keyboard and high-frequency surfaces, where any duration reads as lag:
  
  - Dropdown menus (and sub-menus), Popover and Tooltip open and close instantly whenever Base UI marks the popup `data-instant`: a menu or popover opened from the keyboard or dismissed with Escape, a tooltip opened on focus, closed on press/Escape, or hopping between triggers in a delay group. Pointer opens keep their transition.
  - `CommandDialog` content appears and leaves at once (it now carries `data-command`, which `base.css` keys on). The overlay keeps its short fade.
  - Tabs' morphing pill and label settle without bounce (same 400 ms spring, `bounce: 0`), and the label's fade runs on its own 125 ms tween while its width stays on the spring.
  - Focus rings on Input, InputGroup, Textarea, InputOTP, Select, NativeSelect and Tag's remove button are instant: `box-shadow` is out of their transition lists. Table rows no longer transition their hover background.
  - `dashboard-01` and `admin-01` charts animate once on mount (400 ms, ease-out) instead of replaying a 1.5s entrance on every legend toggle or range change, via a `useMountOnlyAnimation` hook next to `useReducedMotion`.
  - `admin-01`'s sidebar toggles instantly from the ⌘B / Ctrl+B shortcut; the click path moves from `duration-200 ease-linear` to the `--duration-base` / `--ease-ks-out` tokens.
- 76a0eb7: Mobile-native polish:
  
  - **No focus zoom on touch.** Input, Textarea, InputOTP, InputGroup, DateInput, NativeSelect, CommandInput, Combobox and ComboboxChips render at 16px under a coarse pointer and 14px only under a fine pointer (`pointer-fine:text-sm`). The old `md:text-sm` gate keyed off width, so iPads (wide, but touch) zoomed on every field, and NativeSelect, CommandInput and ComboboxChips were 14px everywhere. Mouse and trackpad users still see 14px; touch devices get 16px at every width. Control heights come from `--ks-control-*` and are unchanged.
  - **Modal `scrollBehavior="inside"`** caps the popup at `calc(100dvh - 2rem)` and scrolls it, so long content no longer runs off a phone screen with nothing to scroll.
  - **Drawer** top/bottom caps use `80dvh` instead of `80vh`, so the sheet tracks the mobile URL bar instead of hiding under it.
  - **Carousel**: the track sets `touch-action: pan-y pinch-zoom` (`pan-x` when vertical), so a vertical swipe across a horizontal carousel scrolls the page. Auto-hidden arrows are always visible on touch and when focused from the keyboard. Dots keep their 8px look with a 24px-tall hit area.
  - **Button and Toggle** drop the gray `-webkit-tap-highlight-color` flash; both already have their own `active:` feedback.
  - **ResizableHandle** hit area widens from 4px to 12px.
  - **CommandInput** defaults `enterKeyHint="search"` (overridable).
  - Sign-in and sign-up blocks set `autoComplete` and `enterKeyHint` on their fields.
  
  Drawer, Toast and SelectionBar's `env(safe-area-inset-*)` padding only applies when the page sets `viewport-fit=cover`; the installation guide now says so.
- 3238121: Raise the `motion` dependency floor to `^14.6.0`. Since 14.2, Motion runs `x`/`y` animations on the compositor, so Stepper's slide no longer drops frames when the main thread is busy. It also dedupes with the version the docs already used.
- 3238121: Motion that read as animated but snapped now animates, and every transition times itself from the motion tokens:
  
  - Tailwind v4's `scale-*` / `translate-*` set the standalone `scale` / `translate` properties, so `transition-[transform,…]` never animated them. Button's press, the Checkbox and Radio indicators, the Slider thumb's drag grow and SelectionBar's rise now transition (`transition-[scale,…]` / `[translate,…]`).
  - Checkbox's indicator now animates out on uncheck (it was hidden instantly) and, like Radio's, starts from `scale(0.9)` instead of `0.5`.
  - SelectionBar's enter now plays: it mounts into the visible state with `@starting-style` from-values instead of a batched rAF, exits faster than it enters, unmounts on `transitionend`, and drops its permanent `will-change`. Uses `--ease-ks-out` instead of a private curve.
  - Literal `duration-150` / `duration-200` / `duration-[160ms]` / `duration-100` across Accordion, Collapsible, Carousel dots, Checkbox, Radio, Switch, Input, Select, Item and Button now resolve to `--duration-fast` / `--duration-base`.
  - Switch thumb moves on `--ease-ks-in-out`; Toggle gets the same `active:` press scale as Button; Dropdown sub-menus get the 4px slide toward their trigger like every other popup.
  - CopyButton crossfades its copy/check icons; FieldError fades in (opacity only).
- 76a0eb7: Survive worst-case content and make the popup z-index scale real.
  
  - **Popup layering**: Select, Combobox, DropdownMenu (and its submenus), Popover and Tooltip put `isolate z-50` on the Base UI Positioner, which scoped the popup's own `--z-popover` / `--z-dropdown` / `--z-tooltip` z-index to that stacking context. Every popup actually sat at 50, level with an open Modal, and a tooltip could not rise above a dropdown. The token now lives on the Positioner (`z-(--z-popover,60)` and friends), so the documented 60 / 70 scale applies.
  - **Select**: a long value now ellipsizes inside the trigger instead of pushing the chevron out of it (`SelectTrigger` gains `min-w-0 max-w-full`, `SelectValue` is a block that ellipsizes). Long option labels ellipsize too: `SelectItem`'s label no longer has `shrink-0`. The popup is capped at `--available-width`.
  - **Popup rows**: plain-text labels in `ComboboxItem`, `CommandItem` and the DropdownMenu items are wrapped in a span that ellipsizes, so a long email no longer overflows a fixed-height row. Rows stay 36px; for a two-line row pass `className="h-auto min-h-9 py-1.5"`.
  - **Popup width**: DropdownMenu, its submenus and Popover are capped at `--available-width`, so they never grow past the viewport on a phone.
  - **Pagination**: `PaginationLink` without a `size` is now an `sm` button with a square minimum (`min-w-(--ks-control-sm) px-2`) instead of a fixed `icon-sm` square, so a page like `1,284` widens the link rather than spilling out of it. An explicit `size` still wins.
  - **Tag / ComboboxChip**: no longer `shrink-0`; they cap at their container (`max-w-full min-w-0`) and their text label ellipsizes while the remove button stays visible.
  - **Tooltip / Breadcrumb**: unbroken strings (URLs, emails) now wrap anywhere instead of overflowing; breadcrumb items get `min-w-0`.
- df42a50: Toast fixes for phones and for close callbacks:
  
  - Centered toasts (`top-center`, `bottom-center`) no longer render half off-screen on phones; the centring translate now applies from `sm` up only. On desktop they are truly centered again (the viewport's 16px margin used to shift them right).
  - The viewport is placed with safe-area-aware offsets (`max(1rem, env(safe-area-inset-*))`, `0.5rem` side gutters below `sm`) instead of a margin plus padding that the absolutely positioned toasts ignored, so toasts clear the notch and home indicator.
  - Toasts swipe toward the edge they sit on: top positions swipe up, left positions swipe left, centered positions only vertically. Previously every toast swiped down or right.
  - `onDismiss` and `onAutoClose` are no longer mutually exclusive. The close button, `cancel`, `action` and `toast.dismiss()` call `onDismiss`; the duration running out calls `onAutoClose` (falling back to `onDismiss`). Swipe and Escape are unattributed and follow the auto-close path. Before, setting both meant `onDismiss` never fired and `onAutoClose` fired on manual closes too.
  - The `action` button now closes the toast after running its `onClick`, like `cancel`.
  - Exits run at 0.6x the enter time, and a swiped toast finishes on `--duration-slow`; opacity eases on `--ease-ks-out`.
  - Long unbroken descriptions (URLs, ids) wrap instead of overflowing, and the `action`/`cancel` buttons get a 44px-tall tap area.

## 1.0.0-beta.9

### Minor Changes

- 7ea7d25: Add `CodeBlock`: code, terminal output, logs and diffs, with an optional header and copy button.
  
  ```tsx
  <CodeBlock code={source} lineNumbers highlightLines={[4]}>
    <CodeBlockHeader>
      <CodeBlockTitle>save-button.tsx</CodeBlockTitle>
      <CodeBlockActions>
        <CodeBlockCopyButton />
      </CodeBlockActions>
    </CodeBlockHeader>
    <CodeBlockContent />
  </CodeBlock>
  ```
  
  - `lineNumbers` numbers lines with a CSS counter, so a copied selection never includes them.
  - `highlightLines` takes 1-based line numbers.
  - `diff` reads a leading `+` / `-` as an added / removed line, tinted from `--success` / `--destructive`.
  - `wrap` wraps long lines, and `size="sm"` suits tool output.
  - No highlighter ships with it: pass your highlighter's markup as `CodeBlockContent`'s children, and the copy button still copies the plain `code`.
- bd4b984: The control height ladder reads from CSS variables: `--ks-control-xs`, `--ks-control-sm`, `--ks-control-md` and `--ks-control-lg` (24 · 32 · 40 · 48px by default, defined in `base.css` from `--spacing`).
  
  Button, Input, InputGroup, SelectTrigger, NativeSelect, Toggle and TableHead use `h-(--ks-control-md,2.5rem)` and its siblings instead of a literal `h-10`, so you can change density with one set of values instead of a fork of every control. Override them app-wide in `:root`, or for one area with a class: `<section className="[--ks-control-md:2rem]">`. Rendered sizes are unchanged at the defaults, and each class carries its default as a fallback.
  
  A `className="h-12"` override on a control still wins: tailwind-merge reads `h-(--var)` as a height.
- 1f85f8a: Add the `density/compact` registry item: the control ladder one step denser (xs 24 · sm 28 · default 32 · lg 40) for dense app screens.
  
  ```bash
  npx shadcn@latest add https://keystoneui.io/r/density/compact.json
  ```
  
  It sets the four `--ks-control-*` variables and nothing else (colors, radius and spacing are untouched), so it composes with any theme. To make only one area denser, set the variables on a container instead.
- 950c703: Add the `ks-scroll-fade`, `ks-scroll-fade-x` and `ks-shimmer` utilities to `base.css`.
  
  - `ks-scroll-fade` / `ks-scroll-fade-x` fade a scroll container's edges only where there is more to scroll, through a scroll-driven animation and a mask: no listener, no overlay. Tune the depth with `--ks-scroll-fade-size`. Browsers without scroll-driven animations show no fade and still scroll.
  - `ks-shimmer` sweeps a light highlight across text for live status ("Thinking…"). Its period derives from `--duration-slow`, so `prefers-reduced-motion` freezes it.
  
  Both are Tailwind `@utility`s, emitted only where used. They are documented on the new Theming → CSS Utilities page.
  
  The names carry `ks-` because `shadcn/tailwind.css` defines its own `scroll-fade` and `shimmer`, and Tailwind applies both rules when two utilities share a name. With the prefix, a keystone app with shadcn's chat components keeps both working.
- 1ead81c: **Alert, Toast and SelectionBar take their status color from tokens.** Add the `--info` token.
  
  The three components hard-coded Tailwind's palette with `dark:` overrides: the warning Alert was `yellow`, every other warning in the library was the `--warning` amber, and none of them followed a theme.
  
  - **Behavior change for consumers** of `Alert`: the status variants now tint the surface and color the icon from `--success`, `--warning`, `--destructive` (for `error`) and the new `--info`. Title and description stay neutral (`text-card-foreground` / `text-muted-foreground`), as Toast's already do. The status tokens are tuned as fills, and `text-warning` on a tint is under 2:1.
  - `Toast` icons use the same four tokens.
  - `SelectionBar`'s `success` and `destructive` tones mix their token toward `--background`, which lightens them on the dark bar and darkens them on the light one.
  - New `--info` / `--info-foreground` tokens (blue). `base.css` registers `--color-info` with a light-mode fallback, so an app whose theme predates the token still gets `bg-info` / `text-info`; add `--info` to `:root` and `.dark` (see the theming docs) to re-step it for dark mode.
  
  `status-tokens.test.ts` now fails on any chromatic palette class in component source outside Badge.
- d607481: Add `ks-typeset`: one class that styles rendered markdown, CMS HTML and chat replies.
  
  ```tsx
  <article className="ks-typeset">{content}</article>
  ```
  
  It ships in `base.css` as a Tailwind `@utility`, so it is emitted only where you use it and takes variants (`md:ks-typeset`). Headings, paragraphs, lists, links, quotes, inline and block code, tables and images all draw from your theme tokens. Three custom properties tune it (`--ks-typeset-size`, `--ks-typeset-leading` and `--ks-typeset-flow`), and everything inside is sized in `em`, so one property rescales the block.
  
  Every rule is wrapped in `:where()`, so a class on an element inside wins, and no rule depends on later siblings, so content streamed in at the end never restyles what is already rendered.

### Patch Changes

- 7f510e0: Add the `bet-slip-01` block: a sportsbook bet slip with singles and accumulator modes, live odds changes the punter must accept before placing, and a responsible-gambling daily limit that blocks an over-limit stake. The limit is checked before the odds, so accepting a new price is never a way past a limit. Money is integer cents throughout and every figure is `tabular-nums`.
- 0587c0d: Add the `filter-pills` registry item: admin-01's filter row (`FilterTrigger`, `OptionPill`, `DateRangePill`, `AddFilterMenu` and `usePillRow`), installable without the rest of the block (`npx shadcn@latest add https://keystoneui.io/r/filter-pills.json`). It is built from admin-01's own source, so the two never drift.
- e03a733: **Registry installs get Keystone's components, in the directory you configured.**
  
  - **Fix:** every Keystone item named its Keystone dependencies by bare name (`"button"`, `"input-group"`), and a bare name is an address in *shadcn's* registry. Installing `combobox` by URL therefore wrote shadcn's Radix Button, Input, InputGroup and Textarea beside Keystone's combobox, and they have a different API. Dependencies are now full URLs (`https://keystoneui.io/r/button.json`).
  - **Fix:** `admin-01` depended on shadcn's `sidebar` item, and that item's dependencies replaced Keystone's Button, Input, Separator, Skeleton and Tooltip with shadcn's. The block now ships its sidebar, adapted onto Keystone primitives, as `components/sidebar.tsx`.
  - **Fix:** `profile-dropdown-01` imported `circular-progress` without declaring it, so its install did not typecheck.
  - `registry:ui` files target `@ui/<name>.tsx`, which follows your `aliases.ui` instead of always writing `components/ui/`. This requires shadcn CLI 4.7 or later.
  
  `pnpm smoke:install` (now in CI) installs every ui item, and each block on its own, into fresh Vite, Next.js and custom-alias projects with the real shadcn CLI, then typechecks the result.
- 2dafae2: Add the `settings-01` block: an account settings page with a validated profile form that only enables Save for a real change, notification switches, a sessions table with sign-out, and a delete-account confirmation that requires the email typed back.
- e1cd688: Components carry their `base.css` motion and layering tokens inline as fallbacks: `z-(--z-modal,50)`, `duration-(--duration-base,180ms)`, `ease-(--ease-ks-out,cubic-bezier(0.23,1,0.32,1))`.
  
  A component installed from the registry can be newer than the `base.css` in your project, and Open in v0 loads no `base.css` at all. Without the fallbacks a missing token meant `z-index: auto` (a modal rendering under the page) and no transition. Rendered values are unchanged when `base.css` is present. A test fails on any token read without a default.

## 1.0.0-beta.8

### Major Changes

- f594a22: **Motion tokens renamed, reduced motion reworked, scrollbar skin now opt-in.**
  
  Breaking:
  
  - `--ease-out` and `--ease-in-out` are now `--ease-ks-out` and `--ease-ks-in-out`. Declared in `@theme`, the old names made Tailwind emit `ease-out` / `ease-in-out` utilities that replaced the framework's own curves in every consumer app. Update any `var(--ease-out)` / `ease-[var(--ease-out)]` reference to the new names; the bare `ease-out` / `ease-in-out` utilities in your app now mean what Tailwind says they mean.
  - The `prefers-reduced-motion` rule no longer uses `!important`. It still stops every Tailwind utility and every library transition, but your own rules that set a duration themselves (`a { transition: color 200ms }`, `html { scroll-behavior: smooth }`, or a `--duration-*` override placed after the import) are no longer forced to zero; give them a reduced-motion rule of their own.
  - `Drawer` now layers at `--z-drawer` (40), below `Modal` (50). A drawer opened from inside a modal renders behind it; before, both sat at 50 and DOM order decided.
  - `Progress` and `CircularProgress` fill transitions run at `--duration-slow` (250 ms) instead of 500 ms.
  - The thin, token-colored scrollbar skin no longer applies to every element. Add `ks-scrollbar` to `<html>` to restore it everywhere, or to a single scroll container.
  
  Reduced motion:
  
  - The rule is unlayered and `!important`-free, so any selector of your own can override it, and it zeroes the `--duration-*` tokens so the library's own transitions stop too. Spinners (`.animate-spin`) and indeterminate progress (`[data-indeterminate]`) keep animating, and the view-transition pseudo-elements are zeroed as well.
  
  Component fixes:
  
  - `Calendar` keeps the grid mounted across selections. The sub-components passed to react-day-picker were defined inline and remounted every cell on each click.
  - `Carousel` removes its embla `reInit` listener on unmount and memoises the context value.
  - `DateInput` merges a forwarded ref with its own, so the picker button works with callback refs (react-hook-form's `register()`).
  - `Stepper` derives the slide direction during render; 1 → 2 → 1 no longer enters from the wrong side. `StepperContent` exposes `data-direction`.
  - `Drawer`, `Toast`, `Progress`, `CircularProgress` and `TabsIndicator` use the `--duration-*`, `--ease-ks-*` and `--z-*` tokens; the tab indicator slides with a transform instead of `top` / `left`.
  - `Card`, `Separator` and `Kbd` drop `"use client"`.
  - `package.json` declares `"sideEffects": ["**/*.css"]` instead of `false`. The JS was already tree-shakeable; the fix is that a bare `import "@keystoneui/react/base.css"` is no longer dropped by bundlers that honour the flag.

### Patch Changes

- 56852fe: **Modal, AlertDialog and Drawer now use the popover surface.** They painted with `bg-background`, the page's own color, so in dark mode a modal over its dimmed backdrop all but disappeared. They now paint `bg-popover text-popover-foreground` like every other floating surface, and Modal and AlertDialog take the same `ring-popup-ring` hairline as the popups. Light mode is unchanged: both tokens are white in every shipped theme.

## 1.0.0-beta.7

### Minor Changes

- db5e214: Upgrade `react-day-picker` 9.14 → 10.0.
  
  **Public API change (minor):** `Calendar` forwards its props straight to `DayPicker`, so the props, slots, and aliases that v10 removes are gone from `Calendar` as well. They are now type errors, and at runtime they do nothing without warning:
  
  | Removed | Use instead |
  | --- | --- |
  | `fromDate` / `fromMonth` / `fromYear` | `startMonth` (and `disabled={{ before }}` for dates) |
  | `toDate` / `toMonth` / `toYear` | `endMonth` (and `disabled={{ after }}` for dates) |
  | `initialFocus` | `autoFocus` |
  | `onDayKeyUp`, `onDayKeyPress`, `onDayPointerEnter/Leave`, `onDayTouch*`, `onWeekNumberClick` | handle events in a custom `DayButton` / `WeekNumber` |
  | `formatters.formatMonthCaption` / `formatYearCaption`, `labels.labelDay` / `labelCaption` | `formatCaption` / `formatYearDropdown`, `labelDayButton` / `labelGrid` |
  | `components.Button` | `components.NextMonthButton` / `PreviousMonthButton` |
  | `classNames.table` (and other deprecated `UI` keys) | `classNames.month_grid` |
  
  Other notes:
  
  - Persian, Hijri, and other non-Gregorian calendars moved to separate `@daypicker/*` packages, and the `react-day-picker/persian` and similar subpaths are gone.
  - `date-fns` 4 and `@date-fns/tz` stay regular dependencies; no peer changes.
  - The calendar looks the same as before.

### Patch Changes

- 05d90fa: `AccordionTrigger` now shows a disabled state: `cursor-not-allowed` and `opacity-50`, applied for both the native `disabled` attribute and Base UI's `data-disabled`. Before this, a disabled trigger looked interactive and kept the pointer cursor.
- 5e668e3: Upgrade `@base-ui/react` 1.8.0 → 1.9.0. No keystoneui API changes; Base UI added, removed, or renamed no components.
  
  Behavior changes inherited from upstream:
  
  - `AccordionTrigger` (and Collapsible triggers) now render the native `disabled` attribute instead of `aria-disabled` when disabled (#5607). If you assert `aria-disabled="true"` in tests, switch to `toBeDisabled()`.
  - Select / Combobox / Autocomplete: automatic popup unmounting is no longer tied to `actionsRef` (#5734). Call `eventDetails.preventUnmountOnClose()` in `onOpenChange` to keep the popup mounted after close.
  - Checkbox, Radio Group and Switch prefer `aria-label` over an associated `<label>` for the accessible name (#5787).
  - Scroll Area's viewport no longer has `role="presentation"` (#5813).
  - Many fixes for Drawer on iOS (virtual keyboard spacing, swipe velocity on 120 Hz input), Menu/Popover focus-guard loops, and faster mounting for large Select/Combobox lists.
- 36cc83b: Upgrade dependencies to latest.
  
  **Runtime deps of `@keystoneui/react`:** `lucide-react` 1.41 → 1.55,
  `tailwind-merge` 3.6 → 3.7, `react-resizable-panels` 4.12 → 4.14, `motion` 12.43 → 14.1 (no
  public API changes upstream: 13.0 dropped the optional `@emotion/is-prop-valid`
  auto-detection, 14.0 removed internal framer-motion compat shims).
  
  **`@keystoneui/mcp`:** `@modelcontextprotocol/sdk` 1.30 → 1.32 (security fix:
  the SDK's OAuth client could send credentials to an authorization server chosen
  by the MCP server, GHSA fixed in 1.31), `zod` 4.5 → 4.6.
  
  **Tooling / docs:** `next` 16.3 → 16.4 (fixes a critical RCE in `next/og`
  `ImageResponse` and an SSRF in image optimization), `@opennextjs/cloudflare`
  1.20.10, `wrangler` 4.149, `react` 19.3, Tailwind 4.3.3, `storybook` 10.6.1,
  `vite` 8.3, `turbo` 2.11, biome 2.5.15, ultracite 7.12.
  
  **TypeScript 7:** docs, Storybook and the MCP server type-check with TS 7.0
  (Next runs it via `experimental.useTypeScriptCli`). `@keystoneui/react` keeps
  building its `.d.ts` with TS 6 through the `@typescript/typescript6` bridge,
  because tsup needs the TypeScript JS API, which 7.0 doesn't ship. Emitted
  declarations are unchanged. The shared config drops
  `ignoreDeprecations: "6.0"`, and the docs app drops `baseUrl`.

## 1.0.0-beta.6

### Minor Changes

- 111102e: Upgrade `@base-ui/react` 1.4.1 → 1.7.0.

  **Public API change (minor):** `InputOTP`'s `sanitizeValue` prop is now `normalizeValue`. Base UI renamed it upstream (#4717) and `InputOTP` spreads props straight through, so a `sanitizeValue` callback will be silently ignored rather than raising an error. Rename it at the call site.

  ```diff
  - <InputOTP sanitizeValue={fn} …>
  + <InputOTP normalizeValue={fn} …>
  ```

  Other notes:
  - `InputOTP` is no longer built on a preview API. Base UI un-previewed OTP Field in 1.6.0 (`OTPFieldPreview` → `OTPField`, #5029); no keystoneui API changes as a result, since the alias was internal. With Drawer un-previewed back in 1.3.0, this library now consumes zero preview APIs.
  - Across the three releases Base UI added, removed, or renamed **no** components: the exported surface is identical to 1.4.1. These were the only two breaking changes.
  - Accessibility output changed in a few places upstream, all corrections rather than regressions: the `region` role moved off `Accordion.Root` to the panel where APG prescribes it (#4961), redundant ARIA attributes were dropped from `Radio.Root` (#5213), an invalid `aria-orientation` was dropped from `ToggleGroup`'s `role="group"` (#4628), and listbox separator semantics were fixed in `Select` / `Combobox` (#5399). If you assert on any of these in tests, expect to update them.
  - Form behavior: `CheckboxGroup` and `RadioGroup` now submit values matching native form submission (#5218, #5238), and `disabled` cascades from Root to Item in `Menu` / `Select` / `Combobox` (#5363, #5365).
  - `input-otp` was removed from the `input-otp` registry entry's dependencies. That npm package stopped being used when the component moved to Base UI, so shadcn-CLI installs were pulling an unused package and missing `@base-ui/react`.

- 3f31fc0: `Card` gains a `variant` prop and drives all spacing from `--card-spacing`.

  `variant="outline"` is a second surface tier: no fill, so the page shows
  through. It is the tier for chart and table panels, where a filled card on a
  filled page reads as two stacked surfaces. `filled` remains the default and is
  unchanged, verified mechanically rather than by eye: `p-6` and `--spacing(6)` both
  compile to `calc(var(--spacing) * 6)`, so every size resolves to the same value
  it did before.

  Both variants use a ring rather than a border. A ring is a box-shadow with no
  layout impact, where a border insets the content box by 1px, so flipping a row
  of cards between variants would otherwise shift every child. `outline` rings
  `border` at full strength where `filled` rings `border-muted`, because with no
  fill the edge is the only thing defining the card.

  All of Card's padding and gap, sub-parts included, now resolve from one
  `--card-spacing` custom property, replacing nine `group-data-[size=…]/card`
  selectors across five sub-parts. That makes any spacing reachable from
  `className`, including the table-flush panel:

  ```tsx
  <Card variant="outline" className="[--card-spacing:0px]">
    <Table />
  </Card>
  ```

  `size` resolves the variable through CVA rather than through
  `data-[size=sm]:[--card-spacing:…]` variants on the base class. Those look
  equivalent and are not: a variant modifier is part of tailwind-merge's group
  key, so an unmodified consumer override does not replace the size-scoped
  declarations, and the survivors out-specify it (class+attribute beats class), so
  `<Card size="sm" className="[--card-spacing:0px]">` silently kept its padding.
  The tests pin the override at all three sizes, because a default-size-only test
  passes on that bug.

- 4412115: Add a five-slot categorical chart ramp (`--chart-1` … `--chart-5`), and correct
  `--success-foreground`.

  **`--success-foreground` was wrong and is now dark.** Shipped near-white, it
  measured 3.10:1 on the success green: a WCAG failure, and exactly the mistake
  already documented for `--warning-foreground`. Dark text gives 4.60 light /
  6.55 dark. If you have already copied the token block, re-copy it.

  **The chart ramp separates by lightness, not hue.** Every form of color-vision
  deficiency preserves lightness while collapsing hue, so the ramp staggers
  lightness deliberately rather than pairing each hue with the lightness that
  looks natural for it. That is not a theoretical concern: a straight port of a
  twelve-slot palette measured **0.9 ΔE** between two slots under simulated
  tritanopia, below the threshold of a noticeable difference, so a tritanope could not tell
  those two series apart at all. Natural hue/lightness pairing reached 6-7. The
  shipped ramp reaches 11.1 in both modes.

  Five slots rather than twelve, because crowding hues into the same space is
  what erodes that separation, and a dashboard stacks four or five channels plus
  an "Other".

  Like the status tones, the ramp is theme-independent, so the six theme items do
  not carry it; only the style item does.

  Also adds `apps/docs/tests/palette.test.ts`, which measures all of the above
  from the real CSS rather than a copy: chart contrast against the card, worst
  pair in normal vision, worst pair under all three CVD simulations, and the
  status-tone and per-theme text contrasts. Every threshold is a floor pinned at
  what the palette actually achieves, with the measured figure beside it, so it
  fails on regression rather than asserting compliance.

  One thing it records rather than fixes: `--destructive-foreground` on
  `--destructive` is 4.47:1 light and 2.63:1 dark, below AA. That predates these
  tokens and is the label color on every destructive Button in every theme, so
  re-picking it deserves its own decision. The test pins it so it cannot get
  worse.

- 0488323: Put every control on one corner radius: `rounded-md`, stepping to `rounded-sm` at the 24px rung.

  `Button`, `Toggle`, `ToggleGroup` and `ButtonGroup` were `rounded-lg` (10px) while `Input`, `InputGroup`, `SelectTrigger`, `NativeSelect` and `Textarea` were already `rounded-md` (8px). Every toolbar in the library therefore paired an 8px search field with 10px buttons. `bf72601` aligned Toggle to Button and fixed the mismatch it was looking at; this one closes the half it left open. It also matches shadcn, whose Button and Input are both `rounded-md` at the same `--radius: 0.625rem` default.

  | rung               | height | before | after                  |
  | ------------------ | ------ | ------ | ---------------------- |
  | `xs` / `icon-xs`   | 24px   | 10px   | **6px** (`rounded-sm`) |
  | `sm` / `icon-sm`   | 32px   | 10px   | **8px** (`rounded-md`) |
  | `default` / `icon` | 40px   | 10px   | **8px**                |
  | `lg` / `icon-lg`   | 48px   | 10px   | **8px**                |

  **Nothing to change in your code:** no prop, no export and no class name moves. If you deliberately matched a custom control to keystone's buttons with `rounded-lg`, switch it to `rounded-md`.

  The `xs` step-down is geometric, not a new ladder: at 10px a 24px-tall button has 4px of straight edge per side and its corner arcs nearly meet, which reads as a lozenge. `icon-xs` was worse, being 4px of straight edge on both axes. `InputGroupButton` already shipped `xs: rounded-sm` / `sm: rounded-md`, so this generalises a rule the library already had in one place rather than inventing one.

  **Two latent bugs go with it.** A joined `ToggleGroup` at `size="sm"` clamped its container to 8px while its first and last items stayed at `rounded-l-lg`/`rounded-r-lg`, so the item corners overhung the group by 2px. And `ButtonGroup` forced 10px end caps with `!important` onto children that were 8px (`Input`, `SelectTrigger`, `ButtonGroupText`), papering over a mismatch it was creating. Both now agree by construction.

  **Surfaces are unchanged.** `Card`, `Modal`, `Popover`, `Toast`, `Alert`, `Item`, `AccordionItem` and the popup containers keep `rounded-lg`/`rounded-xl`. They are not controls, and shadcn makes the same split. So do containers whose children are _inset_ by padding: `TabsList` stays `rounded-lg` around its `rounded-md` triggers, and `SelectionBar` stays `rounded-2xl`. Flattening those would push the inner corners past the container.

  `control-ladder.test.tsx` now pins the radius alongside the height ladder, and `apps/docs/e2e/control-ladder.spec.ts` (renamed from `control-heights.spec.ts`) measures the rendered corner in a browser. A class-string assertion cannot see a mismatch that only exists between two components, which is why this one survived as long as it did.

- d9e46f6: Make `Drawer` content scrollable by default and add `DrawerBody`.
  - **Fix:** `[data-slot=drawer-inner-content]` was `overflow-hidden`, so a plain `DrawerHeader` + content + `DrawerFooter` composition silently clipped anything past the popup's `max-h-[80vh]` cap, with no scroll affordance. It is now a Y-axis scroller (`overflow-y-auto overflow-x-hidden overscroll-contain`). The X axis is pinned to `hidden` deliberately: `overflow-y: auto` alone promotes the default `overflow-x: visible` to `auto` per CSS Overflow L3, which paints a phantom gutter on macOS "Show scrollbars: Always" and makes Base UI read a bogus cross-axis scroll container, swallowing swipe-to-dismiss on diagonal touch drags. This also repairs a second defect: Base UI only recognises `overflow-y: auto | scroll` as a scroll region, so with `overflow-hidden` a downward drag on clipped content dismissed the sheet instead of scrolling it.
  - Drawers that already nest their own `overflow-y-auto` child are unaffected. That child's overflow is not `visible`, so its automatic minimum size is `0`, it shrinks to absorb the overflow, and the outer region never scrolls.
  - **New:** `DrawerBody` (`data-slot="drawer-body"`), the scrolling middle region, making the pinned-header / scrolling-body / pinned-footer pattern a first-class API instead of a hand-rolled `<div className="overflow-y-auto px-4">`. Horizontal padding only (`px-4`), so it never doubles against `DrawerHeader` / `DrawerFooter`'s `p-4`.
  - `DrawerHeader` and `DrawerFooter` now carry `shrink-0` so they stay pinned alongside `DrawerBody`. `DrawerFooter` keeps `mt-auto` for compositions that don't use `DrawerBody`.

- 8ae16a1: `DropdownMenuRadioItem` now closes the menu when picked.

  Base UI defaults `closeOnClick` to `false` on both `Menu.CheckboxItem` and `Menu.RadioItem`. That is right for a checkbox group (multi-select wants the menu to stay put) and wrong for a radio group, where picking one _is_ the interaction and the popup has nothing left to act on.

  The visible failure was worse than a menu that lingers: Base UI keeps a fullscreen `position: fixed` backdrop with `pointer-events: auto` mounted while the popup is open, so the next click _anywhere on the page_ is swallowed. In a filter toolbar that reads as "the second filter is broken".

  `DropdownMenuRadioItem` therefore re-defaults `closeOnClick` to `true`, which is also what Radix (and so shadcn) does on select, so a ported menu behaves the way its author expects. `DropdownMenuCheckboxItem` keeps Base UI's `false`; the asymmetry is the decision.

  Pass `closeOnClick={false}` to restore the previous behavior, for a menu that reveals further controls once a choice is made.

- 4508278: Scope the `dark` variant to screens, and ship ink tokens for paper.

  Printing a page in dark mode renders every filled surface as a solid black
  rectangle (summary tiles, badges, chart bands) because the tokens on paper are
  still the dark ones. The usual fix is a list of print overrides, one per token,
  which can be forgotten by whoever adds the next token, and forgotten _silently_:
  nobody prints a dark page to check. So the variant itself is now screen-scoped
  and the `.dark` token block is wrapped in the same `@media screen`. Paper cannot
  receive the dark values at all.

  The style item also gains a small `@media print` block shifting the light tokens
  toward ink: pure black on white rather than the near-blacks a screen wants, and
  a `--muted-foreground` dark enough to survive a laser printer.

  **If you installed the style item before this, update your CSS by hand:**
  replace `@custom-variant dark (&:is(.dark *));` with the nested form and wrap
  your `.dark { … }` body in `@media screen { … }`. The Dark Mode guide has both,
  along with a `data-slot` recipe for hiding chrome on paper.

  No print rules ship in `base.css`. Hiding chrome is policy about your layout,
  and `!important` in library CSS cannot be undone by a consumer's class. A
  blanket `display: none` on dialogs would break "print the contents of this
  dialog" with no way out. Every part carries a stable `data-slot`, so the guide
  gives the recipe instead.

  Note the style item keeps the **flat** `@custom-variant dark` form. The nested
  version does round-trip `shadcn build` intact, but whether it renders as valid
  CSS in a consumer's file could not be verified without a live install, and a
  malformed `@custom-variant dark` would break dark mode outright, so the
  upgrade is documented rather than pushed.

- 6470d21: The radius scale is derived by ratio instead of by pixel offset.

  ```diff
  - --radius-sm: calc(var(--radius) - 4px);   --radius-xl:  calc(var(--radius) + 4px);
  + --radius-sm: calc(var(--radius) * 0.6);   --radius-xl:  calc(var(--radius) * 1.4);
  ```

  **If you have not changed `--radius`, nothing moves.** At the `0.625rem`
  default both spellings give the same seven values (6/8/10/14/18/22/26px),
  which is where the multipliers come from. `apps/docs/e2e/radius-scale.spec.ts`
  pins that.

  **If you have, your corners change.** Offsets stop being proportional as soon
  as the base moves, and the further it moves the worse it gets. Three of the
  four presets `/theme-builder` ships are affected:

  | `--radius`        | sm     | md     | lg  | xl   | 2xl  | 3xl  | 4xl    |
  | ----------------- | ------ | ------ | --- | ---- | ---- | ---- | ------ |
  | `0` before        | **-4** | **-2** | 0   | 4    | 8    | 12   | **16** |
  | `0` after         | 0      | 0      | 0   | 0    | 0    | 0    | 0      |
  | `0.875rem` before | 10     | 12     | 14  | 18   | 22   | 26   | 30     |
  | `0.875rem` after  | 8.4    | 11.2   | 14  | 19.6 | 25.2 | 30.8 | 36.4   |

  The `0` row is the bug this fixes: the "sharp" preset never produced a square
  corner, because `--radius-4xl` stayed at 16px however far you turned the dial
  down, and `--radius-sm` went negative. Ratios also mean the scale no longer
  mixes units: `calc(rem - px)` diverged from `calc(rem * n)` at any root font
  size other than 16px, so a reader who had enlarged their browser text got a
  subtly different scale from everyone else.

  It is the scale shadcn uses, so a project mixing both registries now has one
  set of corners rather than two.

  Two component-level offsets moved with it, both unchanged at the default:
  `InputGroupAddon`'s nested `kbd` (`calc(var(--radius) - 5px)` →
  `calc(var(--radius) * 0.5)`, 5px either way) and `Calendar`'s cell radius
  (`- 2px` → `* 0.8`, 8px either way). `ToggleGroup`'s
  `min(var(--radius-md), 10px)` was audited and left alone: the 10px ceiling
  guards against an oversized corner on a 32px control and is independent of the
  scale.

  **On the bump.** `minor` rather than `major` because the default is untouched
  and the change is corrective everywhere else: every value it alters was one the
  old formula got wrong. In pre mode the type is banked until `changeset pre
exit`, so this is a decision about 1.1.0 versus 2.0.0, not about the next beta.
  If you have themed `--radius` and want the old geometry, the seven offset
  expressions above still work; set them in your own `@theme inline` block.

- bbc44bc: Add `CopyButton`, and give `DescriptionList` a record layout.

  Between them these make a read-only detail view possible. The library had no way to build one: no block in the repo is a record view, and `DescriptionList` (the right primitive semantically, being a real `dl`/`dt`/`dd`) could render exactly one shape, `label ·········· value` on a single row with the value right-aligned. That reads as a summary. A record page wants the label above the value, in two columns.

  **`DescriptionList` gains `orientation`.** `orientation="stacked"` puts the term above the details, drops the row padding and separators (row-list affordances that read as noise between stacked pairs) and spaces the rows, since nothing else would. One prop, because it restyles three sub-parts at once; decorating every row from the call site is not a real alternative.

  Columns deliberately stay in `className`. A multi-column record is four classes on the element you already style, `grid` supersedes the component's default `flex`, and the stacked row gap survives alongside your own `gap-x-*`. Layout belongs at the call site here.

  Both default to today's behavior, and that is verified rather than asserted: across all six existing demos (85 elements), no class was removed and no element changed size. Only inert `group-data-[orientation=stacked]` classes were added.

  **`CopyButton`** copies a value and confirms it, pairing with a value rather than wrapping it so it composes beside a monospace ID, inside an `InputGroup`, or in a table cell. The affordance is trivial; the reason it is a component is that the hand-rolled version was not. The same snippet appeared five times in this repo, and every copy shared three defects: the reset timer was never cleared, so a click followed by an unmount set state on a dead component; `writeText` was not awaited, so a rejection surfaced as an unhandled promise; and the failure path showed a tick anyway. Clipboard writes fail whenever the document is unfocused or the origin is insecure, and a false confirmation is worse than none: people find out when they paste.

  Confirmation is carried by the accessible name, `Copy` → `Copied`; an icon swap announces nothing. Size and variant pass through to `Button`.

- 08fc0c2: Add `Stat`: `StatValue`, `StatDelta` and the `deltaTone` helper.

  The headline number of a metric and its change. Deliberately two parts plus a
  helper rather than a full tile: a KPI tile is a `Card` with a label, a number
  and a change, and `Card` already provides the surface system, so giving `Stat`
  its own root would duplicate it.

  The part that carries real logic is the tone. Color comes from what the metric
  _means_, not from the sign of the delta: revenue rising is good, p95 latency
  rising is not, a headcount moving is neither. `StatDelta` takes a `direction`
  (`"up-is-good"` | `"down-is-good"` | `"neutral"`) and derives the tone from the
  direction and the sign together. The arrow follows the **sign** while the color
  follows the **tone**, so a green down-arrow is correct for a `down-is-good`
  metric that improved.

  `negative` maps to `--destructive`, not `--warning`: a metric that got worse is
  bad news and there is already a token for that, while `--warning` means caution
  or an approaching threshold. One channel, one meaning. Pass `tone="warning"`
  when a number is in fact a caution state.

  Formatting is not handled here: `children` carries the display text and `value`
  carries only the signed number. Formatting a delta means choosing a locale, a
  digit count, a sign convention and a unit, none of which a component should
  decide for every consumer. `deltaTone` is exported for the same decision outside
  a `StatDelta`.

  Tone by color alone fails WCAG 1.4.1, so `StatDelta` also renders a visually
  hidden "improving" / "declining" / "needs attention" qualifier, suppressed when
  the caller supplies their own `aria-label`.

- c010829: Add `--success`, `--warning` and `--sidebar-*` semantic tokens.

  `Progress` and `CircularProgress` previously inlined raw oklch for their
  `success` and `warning` color variants, with an in-file comment acknowledging
  it as an exception to the no-raw-colors rule. Both now read `var(--success)` /
  `var(--warning)`, so status tones are themeable and `text-success` /
  `bg-warning` are available to consumers instead of `text-emerald-600`.

  Three notes:
  - **Visual change in dark mode.** The tokens re-step for a dark surface
    (green-400 / amber-400) where the inlined values were the light-mode hues in
    both modes, which read muddy on a dark card. Light mode is unchanged: the new
    light values are byte-identical to what was inlined.
  - **No action required on upgrade.** The variants resolve
    `var(--success, <previous literal>)`, so a consumer who has not re-run the
    style install keeps exactly the previous rendering.
  - `--warning-foreground` is deliberately dark rather than near-white. Near-white
    on amber-500 is ~1.9:1, a WCAG failure.

  The eight `--sidebar-*` tokens are declared as aliases of the theme tokens.
  Keystone ships no sidebar; these exist so an imported shadcn sidebar follows the
  active keystone theme instead of shadcn's own neutral palette.

- abcfd86: Add `TablePagination`, the footer of a paginated data table.

  Rows selected, rows per page, "page N of M", and the four navigation buttons.
  Props-driven for the common case, with `TablePaginationInfo` / `PageSize` /
  `Status` / `Buttons` exported so `children` can compose them instead, the same
  shape `Progress` already uses.

  Deliberately a separate component from `Pagination` rather than an extension of
  it. `Pagination` is a list of page _links_ (`nav > ul > li > a`, with
  `aria-current="page"`), which is right when every page has its own URL. A
  data-table footer is a toolbar over an opaque page index: no per-page URLs,
  `aria-live` instead of `aria-current`, and a dependency on `Select` and `Label`.
  Merging them would drag Base UI's Select into every bundle that only wanted
  page links, and add both to `pagination`'s registry dependencies.

  Two things the hand-rolled copies lacked:
  - **`aria-live="polite"`** on the status and selection lines. Paging swaps the
    table's contents with no other visible confirmation, so a screen-reader user
    previously heard nothing at all after clicking "next page".
  - **A `pageCount` clamp**, so an empty result set reads "Page 1 of 1" rather
    than "Page 1 of 0".

  `tickets-01` now uses it instead of its own `TicketsPagination`, and the
  `pagination` docs no longer carry a static "Data Table" example that claimed
  per-page and total counts it did not actually render.

- 6cda046: `Table` gains sortable headers, numeric columns, `TableEmpty`, and access to its
  scroll container.

  **`TableSortButton` + `TableHead sortDirection`.** `aria-sort` belongs on the
  `th` per ARIA, so it stays on `TableHead` while the button is only the
  affordance. `sortDirection` is three-way, which is what hand-rolled sort headers
  usually get wrong: omitted emits no attribute (the column is not sortable),
  `null` emits `aria-sort="none"` (sortable but inactive), and `"asc"`/`"desc"`
  mark the active column. Emitting `"none"` on a column that cannot be sorted
  tells a screen-reader user that it can be.

  `TableSortButton` is polymorphic via `render`, so one component serves both a
  client-state table (`onClick`) and a server-rendered one whose sort state lives
  in the URL (`render={<Link href={…} />}`). The inactive marker stays visible by
  default; that is what distinguishes the sortable columns from the ones that are
  not, and a hover-only affordance is invisible to touch; `revealOnHover` opts
  into hiding it.

  **`numeric` on `TableHead` and `TableCell`** right-aligns with tabular figures,
  using `text-end` rather than `text-right` so the column flips with the writing
  direction.

  **`TableEmpty`** provides the `tr`/`td` plumbing for a "no rows" row and
  suppresses the row hover, so it is not mistaken for a selectable row. `colSpan`
  is required rather than derived: counting header cells would need a context the
  header does not populate, and would be wrong the moment columns are
  conditionally hidden.

  **`containerClassName` / `containerProps`** expose the scroll container, which
  was previously unreachable. That is also how you get a sticky header: the
  container pins `overflow-y` to `hidden` on purpose (an implicit promotion to
  `auto` renders a permanent vertical gutter inside every table on macOS with
  "Show scrollbars: Always"), so a scrolling viewport is opt-in and needs a height
  cap. A header that sticks to the _page_ scroll remains impossible while `Table`
  owns the horizontal scroll wrapper. This is documented rather than left to be
  discovered.

- 08bb340: `toast`: a bare message is now the **description**, and `title` is opt-in.

  The component has always been built on Base UI, but its API was shaped after
  Sonner: the first argument became the `title`, and `toast.promise` re-mapped
  Base UI's string shortcut from `description` back to `title`. Base UI treats
  `description` as the canonical message field: `Toast.Description` is
  documented as "the default message for the toast when no title is provided",
  and a string shortcut resolves to it. Following that makes the default toast a
  single muted line, and makes `title` mean what it looks like: an emphasized
  line above the message.

  ```tsx
  // A bare message is the description — one muted line, no <h2> rendered
  toast("Event has been created.");
  toast("Saved", { duration: 10_000 });

  // Add a title for the emphasized line above it
  toast({
    title: "Event created",
    description: "Sunday, December 3 at 9:00 AM",
    action: { label: "Undo", onClick: undo },
  });
  ```

  Both forms work on `toast.success`, `toast.error`, `toast.warning`,
  `toast.info` and `toast.loading`.

  **Breaking:** `description` moved off `ToastOptions` onto the new `ToastInput`,
  so text passed in the options position is now a type error. Migrate to the
  object form:

  ```diff
  -toast("Event has been created", { description: "Monday, January 3rd at 6:00pm" })
  +toast({
  +  title: "Event has been created",
  +  description: "Monday, January 3rd at 6:00pm",
  +})
  ```

  Single-argument calls need no change, but they now render as the muted
  description rather than an emphasized title. `ToastOptions` is still exported
  and still carries every behavior field; `ToastInput` and `ToastPromiseOptions`
  are newly exported.

  Also in this release:
  - Each `toast.promise` state accepts exactly what `toast()` accepts, so
    `duration`, `action` and `cancel` work there too, and non-string nodes
    (`loading: <Spinner />`) resolve correctly instead of producing an empty
    toast.
  - `toast.dismiss()` called without an id now closes every toast, matching Base
    UI's `close(id?)`.
  - A description-only toast is named from its description text via `aria-label`.
    Base UI names the root through the title, which such a toast doesn't render,
    leaving the `role="dialog"` without an accessible name.

- 08bb340: `Toast`: move the close button into the content row and fix the phantom height.

  The close button carried both `absolute` and `relative` in one `cn()` call.
  Those are the same tailwind-merge conflict group, so the later `relative` won
  and silently stripped `absolute top-0 right-0`, dropping the button into
  normal flow below the content, where it rendered at the bottom-left corner.
  Base UI measures the root's natural height to publish `--toast-height`, so
  that stray button was also baked into the card as ~20px of empty space beneath
  the text.

  The close button is now an inline flex child at the end of the row, always
  visible, and sized to line up with the action button. A title-only toast goes
  from 74px to 54px, and title + description from 82px to 66px.

  Alongside it:
  - Row children are vertically centered. The text block previously stretched to
    the row height (set by the close button) and left the title hanging at its
    top edge (12px above it, 21px below).
  - The leading semantic icon is centered rather than pinned to the first line.
  - The description is `text-sm` (14px), matching every other description in the
    library; it was the lone `text-xs`.
  - Semantic types color only their icon. The title and description stay
    neutral, so the icon carries the signal instead of the type tinting the text.
  - Dropped the `max-sm:` wrap, so the text column and the button column hold at
    every width: the message wraps short of the buttons instead of one of them
    dropping to a second row.

  Docs fix: the `toast()` reference listed `duration` as defaulting to `4000`
  (it is `5000`) and documented a `richColors` prop on `Toaster` that has never
  existed; semantic colors are always applied.

- bf72601: Put `Toggle` and `ToggleGroup` on the shared control height ladder.

  `Toggle` resolved `default` to 36px while `Button`, `Input`, `InputGroup`, `SelectTrigger` and `NativeSelect` all resolve it to 40px, so a toolbar left at its defaults was a 4px mismatch by construction. That 36px was not a decision: it is shadcn's `new-york-v4` ladder, inherited when the component was reworked a day after it was added and never revisited, while its padding _was_ tuned to keystone's taste. The documented rationale, that 36px "matches the popup item height, which is right for menu-like toggles", described a case that has never existed; no toggle in this library is rendered inside a menu.

  **The ladder is now `xs` 24px · `sm` 32px · `default` 40px · `lg` 48px**, and Toggle sits on it:

  |           | before | after    |
  | --------- | ------ | -------- |
  | `sm`      | 32px   | 32px     |
  | `default` | 36px   | **40px** |
  | `lg`      | 40px   | **48px** |

  **If you used `size="lg"` to line a ToggleGroup up with a default Button, drop the prop.** The defaults now match, and `lg` is 48px. Padding is unchanged, because it sets an icon-only toggle's width; `min-w` follows the height, so an icon-only toggle is 40×40 at `default` and 48×48 at `lg`.

  Toggle's base radius also moves from `rounded-md` to `rounded-lg`, matching Button. With the heights aligned, a 2px corner difference was the remaining visible mismatch. Joined `ToggleGroupItem`s are unaffected (they already force `rounded-l-lg`/`rounded-r-lg`), so this shows on standalone toggles and groups with `spacing > 0`.

  Note `lg` keeps `text-sm` where Button's `lg` is `text-base`: the heights align, the type does not.

  36px remains the popup item tier (`POPUP_ITEM_HEIGHT`), which is deliberately off the control ladder and has its own density switch via `size="compact"`. `control-ladder.test.tsx` now pins the whole ladder and fails if any component declares a bare `h-9`.

### Patch Changes

- 22c13af: Add the `admin-01` block: an admin panel.

  A collapsible sidebar shell, a topbar with breadcrumb and search, an overview
  with KPI tiles and a stacked signups chart, and a sortable, paginated users
  table with row selection and a `SelectionBar` for bulk actions.

  The sidebar is **shadcn's, not keystone's**: keystone deliberately ships no app
  shell. The block's `registryDependencies` name `sidebar` as a bare item so it
  resolves against shadcn's registry, and the new Interop guide covers the two
  things that then need care: deleting the `--sidebar-*` block `shadcn add`
  appends (keystone's aliases follow your theme; shadcn's hardcoded neutral values
  land afterwards and win), and passing `min-w-0` to `SidebarInset`, without which
  the wide users table gives the document a horizontal scrollbar.

  Four chart-infrastructure files are duplicated verbatim from `dashboard-01`
  rather than shared through a registry item. A block's installable copy is flat,
  so two blocks shipping a `chart.tsx` write to the same consumer path and
  installing both is last-writer-wins; hoisting them into their own item would put
  chart code back on the installable component surface, which is what keeping
  recharts a block dependency avoids. `apps/docs/tests/block-shared-files.test.ts`
  enforces the copies stay byte-identical and fails if a new basename starts
  colliding without being classified.

- 37a6398: `admin-01` gains full filter parity with `tickets-01`, desktop and mobile.

  The users toolbar now forks at `sm:` the way `tickets-01` does: search is shared and always visible, the filter cluster is `hidden sm:flex`, and below that a single Filters button opens a bottom-sheet `Drawer` whose body is a `Stepper`: a menu of "label + current value" rows drilling into one `RadioGroup` per filter. The fork is CSS-only, so both trees are always mounted and there is no `useMediaQuery` to get wrong on the server. Previously the block had no mobile story at all; its three controls wrapped onto separate lines.

  A Sort control joins Role and Status, and it drives the **same** state the column headers write: picking "Name Z–A" moves the header arrow, and clicking a header updates the menu's label, with no syncing code. `tickets-01` runs two independent sort systems, where its column sort cannot be seen or cleared from its toolbar; this is the better shape.

  Every control in the row now sits on the 40px `default` tier. The block previously paired `size="sm"` buttons with a default-height `InputGroup`, an 8px mismatch.

  Block-only change; no library API is affected.

- c2682a4: `admin-01` gains a Payments section, filtered by self-describing pills.

  Every filter is a pill that names its own dimension: `Action: Deposit`, not `Deposit`. A bare value turns ambiguous the moment it sits beside another one, because "Deposit" could be a type or a status. The exception is a value that names its own dimension; a date range reads as `Last 24h`, and `Period: Last 24h` only says it twice.

  That is also why there is no chip row. Chips exist to surface filters a panel has hidden, and when the control itself says what it is and what it holds, a chip repeating it is a second representation of the same fact, and two representations can disagree. The pills are the record of what is applied.

  The invariant that makes that safe lives in `visibleKeys`: a pill shows if it is one of the two permanent filters, if it was added by hand, **or if its filter holds a value**. That last term means a filter narrowing the table with no pill on the row is structurally impossible rather than merely tested for.

  Two filters are permanent and the rest are added from `+ Add filter`, which offers only what is not already shown and disappears when everything is. A multi-select names its first value and counts the rest (`Currency: BTC, +2`), because a bare `3` says how many without saying which. Each menu's footer spells that number out and offers a `Clear`, and exists only while the filter holds something: an empty filter has no count to report and nothing to undo. A pill is never removed from inside its own menu: setting one back to `All` leaves it on the row deliberately, and an empty pill has nothing `Clear all` does not already handle. Ranges open a `Popover` rather than a menu: a menu is a list of choices, and a pair of bounds is a small form.

  Sorting is not in the filter row. The column headers own it, exactly as the users table does it: a sort control sitting among filters reads as a filter. Four columns sort and carry `aria-sort`; the other four carry none, because `none` would claim a column sorts and is merely inactive.

  Below `sm` the pills fold away and a bottom-sheet `Drawer` carries the whole set: the same `Stepper` drilldown the users drawer uses, a menu of "label + current value" rows opening one screen per filter. A row of pills becomes a column of pills on a phone, and a scrolling column of selects is no more than a desktop panel moved sideways. Each row's value comes from the same descriptor the pills read, so a row and its pill cannot disagree. The drawer holds _every_ filter, because at that width it is the only way in.

  The status filter is now one control rather than one per payment type. The split was what produced the "Mixed statuses" fallback, and expressing it cost a pill that could read something no one asked for.

  Block-only change; no library API is affected.

  `tickets-01`'s pagination footer changes with it. Its info slot said "N of M row(s) selected", which the `SelectionBar` already says, and says at every width where that slot is `hidden lg:block`. It now reports the visible range instead, the one number nothing else on the page states.

  Its toolbar picks up the labelled triggers too: `Sort: Manual` and `Status: All` rather than `Manual` beside `All Statuses`, which was the same pair of half-named controls this change set out to fix. `Table options` keeps no label, because it names a menu rather than a value.

  The conventions both blocks now follow ship as a skill rule (`rules/data-tables.md` in `keystoneui-react` 2.2.0), so a project consuming the registry gets them when building a table rather than only when installing one of these blocks. The Block Selection table gains a row for filterable data tables, which previously advertised `admin-01` only as an app shell.

  Payments rows carry their actions in a trailing `⋯` menu rather than a hover-revealed Open button. Hover is unreachable on touch (`focus-visible` rescues a keyboard, not a finger), and this is the wider of the block's two tables, so the likeliest to be read on a phone. The menu holds `View details` and `Copy payment ID`, and has room for the refund and receipt actions a ledger accumulates. The users table keeps its hover button; the two are now deliberately different, and the block docs say why.

  `tickets-01` follows. Its Open button had a second problem beyond being hover-only: it lived inside the Subject cell, which owns an inline editor: one click started an edit, and a click two pixels to the right opened the drawer. Deleting stays a bulk action in the `SelectionBar`, since confirming a destructive action per row from a menu would put an `AlertDialog` behind two clicks with no selection to show for it.

  The users table follows both blocks: labelled triggers (`Role: All`, `Status: All`, `Sort: Name A–Z`), an `h1` above the card instead of a `CardTitle` inside it, a trailing row-actions menu, and a footer reporting `Showing 1–5 of 10 users` rather than the selection count its `SelectionBar` already states. All three tables in the two blocks now answer these questions the same way.

  The users sort menu splits into two groups: the column, then the direction, separated. The flat cross-product it replaces listed every pairing (eleven entries for five columns), so changing direction meant finding your column again in a list that had grown to hold both. Split it is five plus two, and every state the column headers can reach is expressible by construction rather than by remembering to add the pairing. The directions relabel per column, because "Ascending" is accurate and says nothing where "A–Z" and "Newest first" say what you will see.

  The users table gets the second filter layout: search, one `Filters` button and one `Sort`, with every applied filter as a removable `Role: Admin` chip. The block now demonstrates both answers and documents when each wins: pills for a table you sit in front of flipping a filter at a time, the drawer for one you filter once and then read, where the chip row _is_ the answer to "what is applied".

  Users grows from two filters to five (Seats, Two-factor and Created join Role and Status, all from fields the fixture already carried), so the two layouts are compared at the same problem size rather than the layout being judged on its filter count.

  The chip is built on `Badge`, not `TagGroup`: `TagGroupItem` with `onRemove` renders its body as a toggle button and appends the remove control inside it, so a removable tag emits `<button>…<button/></button>`, which is invalid, and the label stays focusable. Worth fixing in the library separately.

  Users also gains a filter model like payments' (descriptors plus matchers), from which the chips, the drawer's rows and steps, the active count and the predicate all derive. That is what makes the two layouts two renderings rather than two implementations, and it removes the drawer's old hazard of hand-assigned step indices kept in sync by hand.

  The users drawer opens from the right on a desktop and from the bottom on a phone, each the idiom for its size. `swipeDirection` is a prop rather than a class, so it renders twice behind a CSS fork rather than switching at runtime; only one shell is in the accessibility tree at a time. The chip takes `Tag`'s 24px height while keeping `Badge`'s semantics: `Tag` extends Base UI's Toggle, so it announces a pressed state an applied filter does not have.

  The users `Filters` trigger carries a count of what is applied: the length of the same list the chips render, so the two cannot drift. Sort shares the drawer and is not counted, since a badge that ticks up when you reorder a column is lying about what it counts.

- 2a89a54: `admin-01` gains a user detail view and an ID column.

  Clicking a name in the users table opens a read-only record: three sections of label/value pairs built from `DescriptionList`'s new stacked two-column layout, with `CopyButton` on the id and email (the values that exist to be pasted somewhere else) and Badges for role and status so they read the same as they do in the table. A field the record does not have renders `-` rather than being dropped, so the grid keeps its alignment.

  The open record is a sub-state of the Users section rather than a section of its own. A new section would need a sidebar entry, and you cannot navigate to a detail page with no record chosen. Changing section clears it, or leaving to Billing and returning would land on a stale record.

  The table gains an ID column showing the record's real identifier in monospace, matching how `tickets-01` renders its own. It sorts, which means the toolbar's Sort menu gains the two matching entries. That block's rule is that every sort state the headers can reach must be nameable in the menu, or the radio group ends up with nothing selected.

  Block-only change; no library API is affected.

- bd3c9e9: `admin-01`'s two filter drawers now share their parts, and a test reports the next copy.

  An audit found six components declared more than once across the blocks (`SubHeader` three times byte-identical, `ResultSummary` three times, `FilterMenu`, `Options`, `FilterOption` and `Bound` besides), along with a 110-character class string written out verbatim in three files. Nothing had ever reported any of it: `block-shared-files.test.ts` compares duplicated _file basenames_, because its subject is install collision, and every one of these lives in a differently-named file.

  `block-duplication.test.ts` compares symbols instead, and sanctions two remedies rather than one. A block may share a part _within itself_ (a block installs as one unit, so a file there collides with nothing), or it may record that the duplication is correct, because blocks are copy-paste starters and one that owns its own presentation is working as intended. A guard whose only escape is "promote it into the library" would ratchet the API upward forever, which is what the audit set out to stop.

  Four of the six are now shared inside `admin-01`. The remaining two are allowlisted with reasons: `ResultSummary` is two lines of arithmetic where `TablePaginationInfo` already accepts `children`, and `TriggerLabel` is a one-line span.

  No library API changed.

- 05a940f: Fix `CarouselPrevious`/`CarouselNext` sitting below the middle of the slides when `CarouselDots` or `CarouselCounter` is used.

  The arrows are absolutely positioned with `top-1/2` against the `Carousel` root, which wraps the slides _and_ anything rendered under them, so dot indicators and their margin dragged the arrows off the slide's midline. The root is now a single-column grid and the arrows take the first grid row (`CarouselContent`) as their containing block, so controls below the slides no longer shift them. The same fix straightens `CarouselNext` in vertical carousels, where it previously landed below the dots.

  `CarouselContent` must be the first child of `Carousel` for this to apply, which is the composition every example already uses. No public API change. If you worked around the old behavior with a manual offset such as `top-[calc(50%-1rem)]`, remove it.

- e2197c0: Add the `dashboard-01` block: an analytics dashboard.

  A KPI row whose deltas take their tone from what the metric _means_ (the
  bounce-rate tile is `down-is-good`, so a fall renders green with a down arrow),
  a stacked revenue chart with a toggleable legend, a sessions area chart, and a
  sortable, paginated top-pages table in a flush card.

  `recharts` is a dependency of the **block**, not of `@keystoneui/react`. The
  library stays dependency-light, the same way `tickets-01` carries `@dnd-kit`.
  The chart layer is shadcn's `chart.tsx` vendored into the block, minus
  `ChartLegend` (the block ships a toggleable one, so recharts' own never mounts)
  and keeping two upstream fixes with their reasons in comments: `aspect-auto`
  rather than `aspect-video`, which under an explicit pixel height produces a
  462px floor and a horizontal document scrollbar, and an added `min-w-0`.

  Notable patterns the block is meant to teach: one `seriesColor()` resolves both
  the mark and the legend swatch so they cannot disagree; the "Other" band uses
  `--muted-foreground` rather than a ramp slot, because a fold of small values is
  not a category; panels take `format="money"` rather than a formatter function,
  since the installed entry point is a server component and a function cannot
  cross that boundary; and charts pass `isAnimationActive={!reducedMotion}`,
  which is the one motion case a stylesheet cannot reach.

- 69e0929: Space the rows of a stacked `DescriptionList`.

  `orientation="stacked"` drops the padding and separators that space row-oriented items, and nothing replaced them, so one pair's value sat flush against the next pair's label, and a two-column record read as a wall of text. Stacked lists now carry a row gap; row orientation is unchanged, since its items still carry their own padding.

- a634c54: Correct three stale figures in the agent-facing docs.

  `copy-button` was missing from the skill's component list entirely, so a consumer or agent reading it could not discover a component this library ships. The count beside that list said 56 and there are 57. And the RTL guide's ratio said "30 of its 56 components" against "12 logical" utilities; recounted from source it is 30 of 57, against 21. The contributing guide says to recompute that ratio rather than increment it, which is why both halves moved.

  Also drops a redundant `className="h-8"` in `tickets-01`, on an `Input` that already passed `size="sm"`: the same 32px, written twice.

- e16a126: Add layout and computed-style invariant tests.

  **Overflow invariants (Playwright, `apps/docs`).** Every block preview at 375,
  768 and 1280 must not give the document a horizontal scrollbar. Grid and flex
  children resolve to `min-content`, so one wide child pushes its track open and
  the whole page scrolls sideways: invisible until real data arrives, and the
  reason `[&>*]:min-w-0` is a convention rather than a preference. Confirmed to
  catch a real regression: removing that class and lengthening one metric value
  failed with "overflows the viewport by 45px at 375px wide".

  Includes a **positive control**, which is not optional: "nothing overflows"
  passes equally well when no content is wide enough to overflow anything, so the
  suite would go green the day a table stopped being wide. The control asserts a
  wide table does scroll, inside its own container.

  **Computed-style assertions (Storybook `play:`).** `toHaveClass` passes while
  the rule it names is being out-specified by another, which is precisely how
  `Card`'s `--card-spacing` API first shipped broken. These assert resolved
  values instead: the flush card's padding actually computes to `0px` at every
  size, the two Card variants differ in fill while sharing interior geometry, and
  a `down-is-good` metric that fell resolves to the _same_ color as an
  `up-is-good` metric that rose.

  They live in `apps/storybook` rather than `packages/ui` because that jsdom
  setup loads no CSS at all, so a computed-style assertion there silently
  measures nothing. Recorded in `component-architecture/SKILL.md`, since it is
  not obvious.

  Also reconciles the component count, which was hardcoded in ~12 places with
  three different values. Only the two that state an exact number are maintained
  now; everywhere else says `50+`, and the policy is written down.

- 0a4e931: `NativeSelect`'s dropdown no longer renders white in dark mode.

  The closed control was always correct: it computes the same background and color as `Input` in both themes. The open list was not. Chromium paints a `<select>` popup from the control's own background, and `--input-bg` is `transparent` in light and a 5% white wash in dark, so there was nothing opaque to paint the list against and Chromium fell back to its default white. In dark mode that put near-white option text on a white popup.

  The options now name `--popover` and `--popover-foreground` themselves, which is the same surface `Select`'s listbox uses, so the two selects' dropdowns match. The control keeps `--input-bg`, because matching `Input` is the whole point of it.

  Platforms that draw the popup natively rather than from CSS (macOS, iOS, Android) ignore these and follow `color-scheme`, which was already correct there.

  Pinned by a Storybook story that asserts the options compute to a _fully opaque_ background, not merely a set one: a translucent wash still composites onto whatever the browser paints underneath, which is exactly the bug.

- b679d32: The derived radius scale is declared in one file instead of five.

  `--radius-sm` … `--radius-4xl` were written out in `base.css`, `global.css`,
  Storybook's `preview.css`, the theme-builder's CSS export **and** the
  `registry:style` item. Tailwind takes the later `@theme inline` block whole, so
  every one of those shadowed `base.css` silently: editing the scale in the
  library changed nothing anywhere, which a sentinel value confirmed: set
  `--radius-xl` to `calc(var(--radius) * 9.9)` in `base.css` and the compiled
  output still said `1.4`.

  The consequence for consumers is the one that matters. `shadcn add
@keystone/default` wrote the scale into their `globals.css`, where it is frozen
  at install time and outranks the library's. A scale corrected in a release
  would never have reached them.

  So `--radius` stays the token (consumers own it in `:root`, the way they own
  colors) and the derivation is library mechanism that arrives with
  `@import "@keystoneui/react/base.css"` and tracks the package. This matches how
  shadcn splits it: their `shadcn/tailwind.css` ships `@custom-variant` and
  keyframes, never theme values.

  Nothing renders differently: every surface already imported `base.css`, and the
  copies were identical to it.

  If you want a different derivation, declare your own `@theme inline` after the
  import. The later block still wins, and that is now the documented way to do
  it rather than something four files did by accident.

- 4510509: Fix `shadcn add` writing components that cannot resolve their own imports.

  Three defects in the built registry, all confirmed against shadcn 4.21 with a real install rather than by reading the CLI:

  **`./utils` shipped verbatim in 55 items.** `shadcn build` embeds each source file as-is, so every component carried `import { cn } from "./utils"`, correct inside this repo, wrong once installed, because the component lands at `components/ui/<name>.tsx` while `cn` lives at `lib/utils.ts`. shadcn leaves the specifier alone since it does not start with `@/`, so it resolved to a sibling no item creates. The built output now rewrites it to `@/lib/utils`, which the CLI resolves through the consumer's `aliases.utils`.

  **No `registry:ui` file declared a `target`.** shadcn derived the destination from the source path and wrote `components/ui/src/<name>.tsx`, a doubled segment, outside where anything imports from. Every file now targets `components/ui/<name>.tsx` explicitly.

  **`date-input` and `input-group` imported siblings they did not declare.** `registryDependencies` are hand-maintained, so `input-group` was missing `input` and `textarea`, and `date-input` was missing `input-group`, so those files were never installed. They are now derived from the source's relative imports, so the omission cannot recur.

  No source or API change; components installed before this shipped need reinstalling, or the two imports fixing by hand.

- 6ed8ef5: Fix `combobox`, `command`, `dropdown-menu` and `select` shipping an import that resolves to nothing.

  The registry build rewrites `from "./utils"` to `from "@/lib/utils"`, which is shadcn's own file and contains `cn` and nothing else. These four also import `POPUP_ITEM_HEIGHT`, so every registry install of them landed a type error and, at runtime, `undefined` interpolated into four `className` templates, producing `flex undefined cursor-pointer …`. Fifty registry items pull in at least one of the four, including five blocks.

  Shared constants from `utils.ts` are now inlined into the emitted file, read from source so the value cannot drift from the one this repo compiles against. The component keeps importing them normally; only what a consumer receives changes.

  `registry-integrity.test.ts` gains the assertion that would have caught it: nothing may import a symbol other than `cn` from `@/lib/utils`. The existing check could not see this: it tests the _specifier_, and by that point the specifier is correct; it was the symbol that was wrong.

  Inlining rather than shipping a `registry:lib` item is deliberate. The type exists in shadcn's schema, but the file it would land in is `@/lib/utils`, shadcn's own, which `shadcn add` writes on init and then refuses to overwrite. A keystone item declaring it would either lose the race silently or clobber a file another registry owns, and a consumer mixing both registries gets whichever ran first. Inlining has no such ordering.

- 0cea6cf: Publish the style and theme registry items, and fill in the npm metadata.

  `npx shadcn add https://keystoneui.io/r/default.json` and
  `https://keystoneui.io/r/themes/<name>.json` now resolve. The seven theme
  definitions in `packages/ui/registry/` were never wired into the registry
  build, so every documented theme-install URL 404'd. They are also included in
  the published tarball now (`files` gained `registry`), and `--ring` in the
  default and zinc themes was aligned to the canonical token set so installing
  the style and then re-applying the default theme no longer changes the design.

  The package also declares `repository`, `homepage`, `bugs` and
  `engines` (`node >=22`) for the first time.

- 12bde38: Fix phantom vertical scrollbar inside `SelectionBar`.

  The bar's inner container set only `overflow-x: auto`, which per CSS Overflow L3 promotes the default `overflow-y: visible` to `auto`: a hidden vertical scroll context that renders a gutter on macOS "Show scrollbars: Always". Pin the Y axis to `hidden`. No public API change.

- 5f39299: Fix `stat`, `table-pagination` and `copy-button` shipping subpaths that resolve to nothing.

  All three were declared in `exports` but missing from `tsup.config.ts`, so
  `dist/` never contained them. `@keystoneui/react/stat` and its two siblings
  failed to resolve for every npm consumer since the components landed.

  Nothing in this repo could see it. `exports` points at `./src/*.tsx` so the
  monorepo resolves components from source, and only `publishConfig.exports`
  swaps each subpath to `./dist/*.js` at publish time, so the docs app, Storybook
  and every test exercised a path the published package does not have. The three
  were added by hand rather than through `pnpm add:component`, which wires
  exports, tsup and `_registry.ts` together and would have caught it.

  `exports.test.ts` closes the gap in both directions: every built subpath
  `publishConfig` declares must have a tsup entry, every `exports` key must be
  published, every raw asset published from source (`./base.css`) must sit inside
  a `files` root, and no tsup entry may be orphaned. Each of the four was
  confirmed to fail on a deliberate break before being trusted.

- 643fe3f: Generate each block's installable registry copy from its docs demo, rather than
  maintaining both by hand.

  Every block existed twice (the docs demo importing `@keystoneui/react/*`, and
  the `registry/default/blocks/**` copy importing `@/components/ui/*`), differing
  only by mechanical import rewrites, with nothing in the repo noticing when an
  edit landed in only one of them. `pnpm sync:blocks` now applies the rewrites and
  formats the result, and `pnpm lint:docs` runs it in `--check` mode so drift
  fails the build. Regenerating `tickets-01` reproduced all fourteen committed
  files byte for byte, which is the evidence the rules are right.

  `pnpm lint:docs` also now runs in CI. It previously ran in no workflow and no
  git hook, so every rule it enforces (the block MDX structure, story-vs-demo
  parity, and now block-copy sync) was advisory.

- 6d0a083: `Table`'s scroll container no longer forces its grid or flex track open.

  As a grid or flex item, the container's `min-width` resolved to `min-content`
  (the table's full intrinsic width), so a wide table inside a grid pushed its
  track open and handed the whole document a horizontal scrollbar. It already
  scrolls internally, so it never needed to be wider than its track: `min-w-0`
  now says so.

  This is the most common instance of a general trap (`[&>*]:min-w-0` on grids),
  and the one place the library owns the code and can fix it directly.

- dc49ce8: Fix phantom vertical scrollbar inside `Table`.

  The `[data-slot=table-container]` wrapper set only `overflow-x: auto`. Per CSS Overflow L3, that promotes the default `overflow-y: visible` to `auto`, which on macOS "Show scrollbars: Always" renders a permanent vertical gutter inside every table card. Pin the Y axis to `hidden` so the implicit promotion can't recur. No public API change.

- 9dd36fb: `TablePagination` exports the grouping its right-hand controls sit in.

  `TablePagination` accepts `children` to replace its default composition, and five of its six structural elements were already named, `data-slot`-bearing parts. The sixth (the wrapper holding the page size, the status and the buttons) was a bare `div`, so anyone taking the composition path had no way to reproduce it except by copying `flex w-full items-center gap-6 lg:w-fit lg:gap-8`. All three blocks in this repo had copied it verbatim.

  `TablePaginationControls` names it, with `data-slot="table-pagination-controls"`. No props, no behavior, no new dependency: it makes the compound complete rather than larger. The default composition renders exactly what it did before, which is what the test asserts.

- 7a30f90: `Toast`: fix the top edge disappearing when toasts stack.

  The root carried `bg-clip-padding`, which stops a toast's own background
  painting under its 1px border. The border tokens are semi-transparent, so the
  border then composited against whatever sat _behind_ the element rather than
  against the toast's own surface. A lone toast was fine (the backdrop was the
  page), but stacked toasts underlap each other, so the frontmost toast's top
  edge rendered against the neighbouring card and washed out, leaving a card
  that looked open at the top. The border survived only in the ~18px at each end
  that the (scaled-down) card behind didn't cover, which read as the edge being
  cropped.

  Dropping `bg-clip-padding` paints the background under the border, so all four
  edges render identically regardless of backdrop. The root also moves from
  `border-border-muted` to `border-border`, matching shadcn's Base UI toast,
  which uses neither `bg-clip-padding` nor the muted token. Measured on the
  rendered pixels, the top edge goes from 5 to 23 levels of separation against a
  card interior of 24. The side edges measure 15, so it is no longer the weakest
  edge on the card.

- 64219ef: Document that `Tooltip` is a visual enhancement only, and ship the accessible
  info-tip pattern.

  Base UI's tooltip wires no `aria-describedby` and no `role` (the only `aria-*`
  attribute anywhere in its tooltip implementation is `aria-hidden` on the arrow),
  and its trigger is mouse-only. A `Tooltip` is therefore announced to no screen
  reader and opens on no touch device. It _is_ keyboard-reachable, which is what
  makes the gap hard to notice.

  No API change: adding `role="tooltip"` was considered and rejected, because on
  its own it is inert. Announcement needs `aria-describedby`, so the role alone
  would have improved automated audit scores while leaving every tooltip as
  silent as before.

  Instead the docs now say plainly that information must never live only in a
  tooltip, and carry the pattern for when a tooltip is the only place some text
  appears: the text in an always-present `sr-only` span wired via
  `aria-describedby` (pointing at the popup dangles, because it is unmounted while
  closed), `aria-hidden` on the popup so it is not read twice, and a controlled
  click toggle with `closeOnClick={false}` so it works on touch.

- 16b0ee8: Fix `useMediaQuery` painting the wrong branch for a frame.

  The hook was `useState(false)` + `useEffect`, so it always returned `false` on the first render and corrected itself in an effect, which runs _after paint_. Anything branching on a `min-width` query therefore rendered its small-viewport layout for a frame on desktop before swapping: the `Drawer` + `Modal` responsive-dialog pattern would mount the Drawer, then replace it with the Modal.

  It is now backed by `useSyncExternalStore`, so the value is already correct on the first client render, and it is tear-free under concurrent rendering. Same signature, no API change.

  Two follow-on effects worth noting:
  - `useMediaQuery` no longer throws where `matchMedia` is absent and returns `false` instead. The old implementation called bare `matchMedia(query)` inside its effect and crashed in environments without it.
  - Server renders still report `false`, since the true value cannot be known without a viewport. React reads `getServerSnapshot` during hydration and reconciles afterwards, so there is no hydration mismatch warning. A layout that must be correct in the first server-rendered paint still belongs in CSS.

  Adds the hook's first test file, covering first-render correctness, `change` subscription and updates, cleanup on unmount, re-subscription when the query changes, and the missing-`matchMedia` fallback.

## 1.0.0-beta.5

### Patch Changes

- 44b377d: `Tabs` (morphing): stabilize the pill animation in vertically-centered containers and soften the morph spring.

  When a morphing `Tabs` was rendered inside a parent that vertically centered it (e.g. `flex items-center` in a fixed-height container), Base UI's one-frame dual-mount of `TabsContent` panels (kept around so consumers can drive an exit transition) temporarily inflated the Tabs root height. That shifted the active position Framer Motion's `layoutId` FLIP captured for the pill, producing a U-shaped path on every tab change (the pill dropped toward the content area then sprang back). Hiding the leaving (`inert`) panel via a `:has()`-scoped CSS rule keeps the dual-mount frame from growing the root, eliminating the drop. Scoped to morphing tabs only; non-morphing tabs continue to use Base UI's CSS-variable indicator and are unaffected.

  Also retuned `MORPH_SPRING` to `{ duration: 0.4, bounce: 0.15 }` so the mid-morph FLIP scale spreads across more frames, making the horizontal stretch read softer.

## 1.0.0-beta.4

### Minor Changes

- c3c0831: `Tabs`: add `morphing` prop on `TabsList` and a new `TabsTriggerLabel` sub-component for Notion-style collapsed-icon tabs.

  When `morphing` is set, inactive triggers collapse to icon-only and only the active trigger reveals its `TabsTriggerLabel`. Clicking another tab springs the new trigger open while the previously active one collapses back. The morph is driven by `motion` (`layoutId` magic-move on the pill, animated `width` on the label) so the pill and label arrive together and rapid clicks carry velocity instead of restarting. Works with both `default` and `line` variants and respects `prefers-reduced-motion`.

  ```tsx
  <Tabs defaultValue="meetings">
    <TabsList morphing shape="pill">
      <TabsTrigger value="home">
        <HomeIcon />
        <TabsTriggerLabel>Home</TabsTriggerLabel>
      </TabsTrigger>
      {/* ... */}
    </TabsList>
  </Tabs>
  ```

  Outside `morphing` mode, `TabsTriggerLabel` is a no-op wrapper, so existing tab usage is unaffected.

## 1.0.0-beta.3

### Minor Changes

- 21cbfbf: `InputGroup`: auto-fit `InputGroupButton` and `InputGroupInput` to the parent group's size.

  `InputGroupButton` gains a new `auto` size variant (now the default) that pairs the button to the parent `InputGroup` automatically: 32×32 inside a `default` group, 24×24 inside a `size="sm"` group, with a 4px inset all around. Icon-only buttons (only direct child is an `<svg>`) render square automatically. Buttons inside `block-start`/`block-end` toolbars fall back to a 32px height regardless of group size.

  `InputGroupInput` now reads the parent group's `size` via context and forwards it to the underlying `Input`, so a 32px `InputGroup size="sm"` no longer gets pushed open to 40px by an unsized child input. Pass `size` explicitly on `InputGroupInput` to override.

  The existing `xs` / `sm` / `icon-xs` / `icon-sm` size variants on `InputGroupButton` are unchanged and remain available as escape hatches for compact chips. Consumers who explicitly pass any of those sizes are unaffected.

  Behavior change for consumers using `<InputGroupButton>` with no `size` prop: the rendered button is now larger (32×32 in a default group instead of 24×24 from the previous `xs` default). Pin the old behavior with `size="icon-xs"` or `size="xs"` if needed.

### Patch Changes

- `Tabs`: drop the 1px border on the active tab indicator in dark mode.

  The `default` variant's active-tab "card" was rendered with `border-input` in dark mode, producing a visible outline that didn't appear in light mode (where `shadow-sm` provides separation). The border is now removed; the dark-mode fill (`bg-input-bg`) is unchanged. The `line` variant and light mode are unaffected.

## 1.0.0-beta.2

### Minor Changes

- e91a4da: Add `secondary` variant to `Toggle` and `ToggleGroup`.

  Filled `bg-secondary` background when unpressed, inverts to `bg-foreground` / `text-background` when pressed. Useful for segmented-control patterns where unpressed items should still read as part of a control rather than empty space, without depending on consumer overrides for selection contrast. Existing `default` and `outline` variants are unchanged.

  ```tsx
  <ToggleGroup variant="secondary" defaultValue={["medium"]}>
    <ToggleGroupItem value="low">Low</ToggleGroupItem>
    <ToggleGroupItem value="medium">Medium</ToggleGroupItem>
    <ToggleGroupItem value="high">High</ToggleGroupItem>
  </ToggleGroup>
  ```

  Works in both joined (`spacing=0`, default) and spaced (`spacing>0`) modes. Consumer `aria-pressed:bg-*` overrides on individual items still win via tailwind-merge, which is useful for semantic coloring (status, risk).

### Patch Changes

- e91a4da: Fix `Button` `fullWidth` prop.

  The prop was declared on `ButtonProps` and present in the CVA variant map, but was never destructured or passed to `buttonVariants(...)`. As a result `<Button fullWidth>` did not actually apply `w-full` and the boolean leaked onto the underlying DOM element, triggering React's "unknown prop" warning. Now wired through correctly: `<Button fullWidth>` produces a full-width button and no longer warns.

## 1.0.0-beta.1

### Major Changes

- 2b62a48: **Breaking: `<Form>` now renders a real `<form>` element.**

  Previously `<Form>` rendered a `<div>` and required a separate `<form>` wrapper for submission. It now is the form: accepts `onSubmit` and any `FormHTMLAttributes<HTMLFormElement>`, and Enter-to-submit works without extra wiring.

  To restore the old layout-only behavior (a `<div>` with the same vertical spacing), use the new `<FieldGroup>` export from `@keystoneui/react/form`:

  ```tsx
  // Before
  <Form>
    <Label>...</Label>
    <Input />
  </Form>

  // After (real form)
  <Form onSubmit={handleSubmit}>
    <Label>...</Label>
    <Input name="email" />
  </Form>

  // After (layout-only div, equivalent to the old <Form>)
  <FieldGroup>
    <Label>...</Label>
    <Input />
  </FieldGroup>
  ```

  Also: RadioGroupItem indicator now scales from 0.5 (was 0) for a smoother checked-state animation.

  Migration: any consumer wrapping `<Form>` in their own `<form>` should remove the wrapper or switch to `<FieldGroup>`.

### Minor Changes

- 2b62a48: Add `variant="floating"` to side drawers.

  `<DrawerContent variant="floating">` insets the drawer from the viewport edges, giving it a card-like floating treatment instead of edge-anchored. Default behavior unchanged.

- 2b62a48: Add `SelectionBar` primitive and a global thin scrollbar.
  - New `SelectionBar` component: a bulk-action bar that surfaces when one or more items are selected (e.g. tickets, rows, list items). Imported via `@keystoneui/react/selection-bar`.
  - `base.css` now ships a global `scrollbar-width: thin` style so app-level scrollable surfaces match the popup look without per-component overrides.

- 2b62a48: Surface popup animations + new motion and layering tokens.
  - Surface popups (DropdownMenu, Select, Combobox, Popover) now animate via `data-starting-style` / `data-ending-style` for tighter Base UI alignment.
  - New CSS tokens in `base.css`:
    - **Duration:** `--duration-fast`, `--duration-base`, `--duration-slow`, `--duration-drawer`
    - **Easing:** `--ease-out`, `--ease-in-out`, `--ease-drawer`
    - **Z-index:** `--z-sticky`, `--z-drawer` (40), `--z-modal` (50), `--z-dropdown`, `--z-popover` (60), `--z-tooltip` (70), `--z-toast` (80)
  - Use these tokens in app code instead of hard-coded durations or z-index values. Library overlay components manage their own stacking.

- 11dc9b5: Upgrade dependencies to latest stable + modernize React 19 patterns.

  **Public API change (minor):** primitives no longer use `React.forwardRef`;
  `ref` is now a regular prop in keeping with React 19. Consumers that read
  the component prop type via `React.ComponentProps<typeof Foo>` will see
  `ref` as a regular prop (typed as `React.RefAttributes<T>`). Most callers
  need no change.

  **Headline upstream bumps:**
  - `@base-ui/react` 1.2 → 1.4 (Drawer is stable; new optional Label/InputGroup
    parts on Combobox/Select/Slider/Autocomplete; many bug fixes)
  - `lucide-react` 0.575 → 1.11 (`*Icon` suffix dropped from default exports;
    imports rewritten as aliases throughout the codebase; brand icons removed,
    `Github` replaced with `Code` in the docs home)
  - `shadcn` CLI 3 → 4, `vite` 7 → 8, `typescript` 5.9 → 6, `next` 16.1 → 16.2,
    `motion` 12.34 → 12.38, `react-day-picker` 9.13 → 9.14,
    `react-resizable-panels` 4.6 → 4.10, `react-aria-components` 1.15 → 1.17,
    `chromatic` 15 → 16, `vitest` 4.0 → 4.1, `storybook` 10.2 → 10.3,
    `jsdom` 28 → 29, `zod` 3 → 4 (mcp), Tailwind 4.2.0 → 4.2.4, biome 2.4.4 →
    2.4.13, ultracite 7.2 → 7.6.

  **Tooling note:** TS 6 deprecates `baseUrl`. The shared `typescript-config`
  sets `ignoreDeprecations: "6.0"` to silence the warning while keeping
  `apps/docs`'s path-alias setup working. Revisit when TS 7 lands.

### Patch Changes

- 2b62a48: Touch-target and a11y polish across primitives.
  - `Button` now has an explicit transition list (`transform`, `background-color`, `color`, `border-color`, `box-shadow`, `outline-color`) instead of `transition-all`, and defaults to `type="button"` to prevent accidental form submission inside `<form>`.
  - AAA-leaning touch-target extension on Toast, Drawer dismiss, InputOTP slot, and other primitives: visual unchanged, hit area larger.
  - Safe-area-inset polish for Toast and Drawer on mobile.

- 2b62a48: Drop redundant `motion-reduce:` utilities from per-component class lists. `prefers-reduced-motion` is now handled centrally in `base.css`, so primitives no longer need to opt-in individually. Behavior unchanged for end users.
- 23a3421: Motion and touch polish across primitives:
  - Modal/AlertDialog/Popover/Dropdown/Select/Combobox/Tooltip now scale from 0.95 (was 0.96), exact match to Emil's "scale-from-0" principle.
  - Modal and AlertDialog overlays now exit at 100 ms (was 125 ms) so the backdrop doesn't linger past content.
  - Accordion chevron picks up an explicit `duration-200 ease-out` to match its sibling panel.
  - Switch root + thumb get explicit `duration-150` (was inheriting Tailwind defaults).
  - Input gets explicit `duration-150` and `aria-invalid:transition-none` so validation flips don't crossfade through the focus transition.
  - Badge's `<a>` link variants now crossfade their hover via `[a]:transition-colors` instead of snapping.
  - Checkbox / Switch / RadioGroupItem hit-area extension bumped from `-inset-x-3 -inset-y-2` to `-inset-x-4 -inset-y-3` for AAA-leaning touch targets without changing the visual.

- 2b62a48: Remove `max-height` constraint from `PopoverContent`. Popovers can now hold arbitrarily long content; consumers control sizing explicitly via `className` if they need it. Aligns with the existing `overflow-auto` on `PopoverContent`.
- 2b62a48: Fix portaled popups (DropdownMenu, Select, Combobox, Popover) so they sit above modals and drawers.

  Previously a Select inside a Modal could be visually trapped under the modal overlay. Popups now sit at `z=60`, above modal (`50`) and drawer (`40`), below tooltip (`70`) and toast (`80`).

## 0.1.0-beta.0

### Minor Changes

- Initial beta release of the Keystone UI component library. Includes 58 components built with Base UI, Tailwind CSS v4, and CVA.
