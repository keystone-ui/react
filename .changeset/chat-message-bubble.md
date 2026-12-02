---
"@keystoneui/react": minor
---

### New `Message`, `Bubble` and `MessageScroller` components for chat screens.

- `Message` lays out one turn: an avatar beside a column of header, bubbles and footer. `align="end"` mirrors it for the current user's own messages, and `MessageGroup` spaces a run of turns.
- `Bubble` is the surface the words go on, in six tones: `default`, `muted`, `secondary`, `outline`, `ghost` and `destructive`. `BubbleContent` can render as a button or a link to make the whole bubble pressable, and `BubbleReactions` pins emoji reactions to its edge.
- `MessageScroller` is the scrolling log of a conversation. It opens at the latest message, follows a streaming reply with `autoScroll` until the reader scrolls up, keeps the reader's place when older messages are prepended, and shows a jump-to-latest button. Its scroll behaviour comes from `@shadcn/react` (MIT), pinned to 0.3.1, which `@keystoneui/react` now depends on.
- `MessageTyping` says someone is writing, as shimmering text or with `MessageTypingDots`.
- `MessageFooter` is now a fixed 24px row, so the avatar lines up with the last bubble whatever the footer holds.
