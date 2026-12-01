---
"@keystoneui/react": minor
---

New `EmojiPicker` component

EmojiPicker: a new component for picking an emoji, built on frimousse. `EmojiPicker`, `EmojiPickerSearch` (on the 32px rung), `EmojiPickerContent` (28px cells, categories, a spinner while loading, a message when nothing matches) and `EmojiPickerFooter` (a bar of one height that shows "Select an emoji…" and then the highlighted emoji and its name, so the grid never moves; with a skin-tone button at the end, as frimousse has, which `skinToneSelector={false}` removes). Arrow keys from the search move through the grid and Enter picks. The emoji data downloads from jsDelivr by default; set `emojibaseUrl` to serve it from your own origin, or `resolveEmojiData` to supply it.
