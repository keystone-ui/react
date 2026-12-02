---
"@keystoneui/react": minor
---

### New `Message` and `Bubble` components for chat screens.

- `Message` lays out one turn: an avatar beside a column of header, bubbles and footer. `align="end"` mirrors it for the current user's own messages, and `MessageGroup` spaces a run of turns.
- `Bubble` is the surface the words go on, in six tones: `default`, `muted`, `secondary`, `outline`, `ghost` and `destructive`. `BubbleContent` can render as a button or a link to make the whole bubble pressable, and `BubbleReactions` pins emoji reactions to its edge.
