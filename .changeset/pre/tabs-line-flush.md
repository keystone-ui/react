---
"@keystoneui/react": minor
---

Horizontal line tabs sit flush with the content below them

`TabsList variant="line"` in a horizontal `Tabs` no longer pads its triggers or its own sides. The underline is now exactly as wide as the label, the first label lines up with the content edge below, and the labels are spaced by a 24px gap instead of padding. Vertical line tabs, morphing line tabs (`morphing`, whose padding is part of how the active tab grows) and the default (pill) tabs are unchanged.

Breaking: if you relied on the old padding, add `className="px-2"` to each `TabsTrigger` and `className="gap-1 px-1"` to the `TabsList`.
