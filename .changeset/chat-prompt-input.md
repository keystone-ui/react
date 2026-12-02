---
"@keystoneui/react": minor
---

### New `PromptInput`, `Attachment`, `Marker` and `Suggestions` components for chat screens.

- `PromptInput` is the field a person messages an agent from: attachment chips above a textarea that grows up to a cap, and a toolbar below it. Enter sends and Shift+Enter adds a line, and the Enter that confirms an IME composition never sends. While `status` is `submitted` or `streaming`, the send button becomes a stop button that calls `onStop`. `onSubmit` receives `{ text, files }`; text and files work controlled or uncontrolled, and pasting a file attaches it.
- `Attachment` shows a file as a chip or a card, with a type icon or an image thumbnail, its size, upload progress, an error state and a remove button named after the file. `formatFileSize` formats a byte count.
- `Marker` is a note between messages, such as a day divider ("Today"), an event ("Handed to a person") or a live status, with an optional icon.
- `Suggestions` is a row of suggested prompts that scrolls sideways in a `Reel`. Pressing one calls `onSelect` with its text.
