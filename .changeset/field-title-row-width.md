---
"@keystoneui/react": patch
---

A `FieldTitle` in a horizontal `Field` sizes from its own text

Before, it was `w-fit`, which resolves against the whole row and ignores a sibling's negative margin. Pill recipes that hide a checkbox behind a margin larger than the box and its gap gave the title less width than its text, and `FieldLabel`'s word breaking then split a word like "Referral" mid-way. The title now takes its text's width and still wraps when the row is too narrow.
