---
"@keystoneui/react": patch
---

Reduced motion is gentler and stops animating what nobody declared, keyboard-opened Select and Combobox lists and keyboard-toggled Accordion and Collapsible panels appear at once, and every transition reads a motion token

The `prefers-reduced-motion: reduce` rule in `base.css` gave every element a 0.01ms transition. An element's `transition-property` defaults to `all`, so every style change on the page became a real transition: a layout, an outline, a theme switch, a colour the element never asked to animate. The rule now sets `transition-duration: 0s` and `transition-delay: 0s`, and a `0s` transition never starts. Animations keep their 0.01ms duration and a single iteration, so `animationend` still fires. Spinners and indeterminate progress keep moving, and so do Message's typing dots now.

Under reduced motion, the surfaces that appear and leave keep a short opacity fade instead of popping in: Popover, HoverCard, DropdownMenu, Select, Combobox, Tooltip, Modal, AlertDialog, Drawer, Toast, SelectionBar, the MessageScroller jump button and FieldError. They fade in place over the new `--duration-fade` token (125ms in, 100ms out) and drop their scale, slide and off-screen transform. Hover and press colours change at once. If your own CSS overrides these surfaces' transitions, check it under reduced motion.

Select and Combobox now mark their popup `data-instant` when it opens or closes from the keyboard, as Base UI does for menus and popovers, so the list appears and leaves without a transition. `Select` and `Combobox` are now thin wrappers around the Base UI roots, with the same props. Accordion and Collapsible do the same for a panel toggled with Enter or Space: it opens and closes at once, while a pointer press keeps the height glide. Accordion's `onValueChange` type now includes Base UI's event details as its second argument, which it already received.

SortableList no longer throws the items that made way back a row on a pointer drop: their transform transition runs only while an item is being dragged (`data-sorting` on each item).

Carousel jumps to a slide from its arrows, the arrow keys and its dots under reduced motion, instead of gliding with Embla's physics. Stepper animates its height only while a step change plays; a resize inside a step, such as an error line appearing, follows the content at once, and reduced motion never animates the height. ColorPicker's custom panel closes at once under reduced motion instead of waiting 400ms.

Toggle's drawn check takes `--duration-base` like Checkbox's, so the same check draws at the same speed. The MessageScroller jump button leaves at two thirds of its enter time and keeps Button's hover and press fills easing. Toast's buttons, Badge, Breadcrumb links, the Combobox chips field, InputGroup, InputOTP slots, NativeSelect, Tabs triggers, Tag and Textarea now time their colour transitions from `--duration-fast` on `--ease-ks-out`, like every other control, instead of Tailwind's 150ms default curve. ColorPicker and Attachment fall back to 180ms, the token's value, when `base.css` is missing. The skeleton shimmer sweeps at a constant speed.
