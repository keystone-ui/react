---
"@keystoneui/react": minor
---

New SortableList

A vertical list whose items people reorder by dragging a handle or with the keyboard (Space to pick up, the arrow keys to move, Space to drop, Escape to cancel), with each move announced by the item's name. `SortableList` takes the ids in order and reports the new order through `onValueChange`; `SortableItem` moves as a whole and only `SortableHandle` starts a drag, so controls inside an item keep working. Built on dnd-kit, which `@keystoneui/react` now depends on.
