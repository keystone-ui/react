---
"@keystoneui/react": minor
---

`ComboboxChip` takes Tag's shape, and a `removeClassName` prop

Chips in a multiple `Combobox` are now a pill on the `xs` control rung (24px by default, up from 22px) with their text 10px in, matching `Tag`. The remove button is a round 16px button 4px from the chip's end that fills on hover, with a 24px hit area. An avatar (any element with `data-slot="avatar"`) sits 4px from the start.

The padding is now logical. Before, a chip in a right-to-left layout put its text flush against the start edge and left a gap after the remove button.

`removeClassName` styles the remove button, for example a fill that shows before hover, without targeting its `data-slot`.

Breaking: each row of chips grows by 2px. A chips field 32px tall still holds one row.
