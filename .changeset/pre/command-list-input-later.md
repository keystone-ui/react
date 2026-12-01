---
"@keystoneui/react": patch
---

`CommandList` follows a `CommandInput` added or removed later

The list checked for a search box only when it mounted, so an input rendered later left the list as a second Tab stop, and removing the input left the list unreachable. It now updates whenever the input comes or goes.
