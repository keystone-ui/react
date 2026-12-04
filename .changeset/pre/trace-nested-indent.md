---
"@keystoneui/react": patch
---

Nested `Trace` detail keeps its width on narrow screens

Before, each `TraceCollapsibleContent` indented by 1.75rem, so the indent doubled with the text. At 200% text on a 320px phone, three levels of nesting took 168px. In test-results-01, a failure three levels deep kept 24px, and its code block clipped its own header. Now the indent grows with the text only in a row at least 20rem wide. In a narrower row it stops growing with the text: it takes 8.75% of the row, but never less than its 28px at the default text size. The same failure now gets 108px and shows its whole header. At the default text size, Trace looks the same as before at every width.
