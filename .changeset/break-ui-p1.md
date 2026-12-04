---
"@keystoneui/react": patch
---

Popups, forms and pickers hold up under worst-case data

Long unbreakable text (an email, a URL, a German compound), translated labels, 200% text, RTL and a 320px phone no longer push labels out of their box, popups off the screen or controls out of their row.

- `SelectItem`, `ComboboxItem`, `CommandItem` and `DropdownMenuItem` ellipsize a long text label and carry the full text as a `title`, including a label passed as an icon plus a `<span>`. `ComboboxContent` is never wider than the screen, `CommandInput` shrinks at large text and `DropdownMenuLabel` wraps a long value.
- `PopoverContent` and `HoverCardContent` scroll when their content is taller than the room beside the trigger, and wrap a long email, URL or file name. A popover with a `PopoverArrow`, or a `className` that sets its own `overflow`, keeps the old uncapped box. `Tooltip` is never wider than the screen.
- `InputGroupAddon` no longer sits 7px outside the group, and a long text addon takes at most half the group with an ellipsis and a `title`.
- `Field` has `min-w-0`, so Fields side by side share their row. A horizontal Field's label takes at most half the row beside an input, select or slider; a checkbox, radio or switch sits beside the label's first line; a row of only buttons (Cancel and Submit) wraps. `FieldSet` and `FieldContent` shrink to their container. `FieldLabel`, `FieldDescription`, `FieldError`, `Description` and `ErrorMessage` wrap a long word, and `Label` breaks a word wider than its box. `Form`, `FieldGroup` in `label` and `RadioGroup` use a column that can shrink.
- A spaced `ToggleGroup` and nested `ButtonGroup`s wrap. `Toggle` and `ToggleGroupItem` are capped at the row's width and ellipsize a text label with a `title`. `ButtonGroupText` ellipsizes with a `title`. `KbdGroup` wraps its keys.
- `Calendar` names months in its `locale` in the month dropdown, and at 200% text scrolls sideways inside a phone instead of running past it.
- `ColorPicker` is never wider than its container and its swatches wrap. `IconPicker`'s icon grid shrinks with the picker, and `IconPickerValue` shows the fallback for an icon the set no longer has. `EmojiPicker` shows the highlighted emoji's name on two lines with a `title`, and is never wider than its container.
- `InputOTP` slots narrow to fit a dialog on a phone. `SliderValue` stays on one line. A checked `Switch` thumb moves the right way in RTL.
