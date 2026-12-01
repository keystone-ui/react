---
"@keystoneui/react": minor
---

New ColorPicker

A row of color swatches chosen like radio buttons, with an optional custom swatch that opens a saturation, hue and hex picker in place: the swatches fade and the picker grows below them, so a popover holding it grows instead of opening a second popup. It takes a controlled or uncontrolled `value`, reports `#rrggbb` as you drag or type (never a half-typed hex), and accepts your own palette through `colors`. `COLOR_PICKER_COLORS`, `normalizeHexColor`, `hexToHsv` and `hsvToHex` are exported. Put it in a `Popover` opened from the color dot it changes, as label editors do.
