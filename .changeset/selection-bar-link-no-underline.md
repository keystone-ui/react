---
"@keystoneui/react": patch
---

`SelectionBarLink` no longer underlines on hover

The link already fills its background on hover, so the underline doubled it and broke into pieces under a count such as "Select all 20". Hover shows the fill alone.
