---
"@keystoneui/react": patch
---

Checkbox draws its check as a stroke when checked, and runs it back when unchecked, like Toggle's indicator, instead of fading it in. It uses the duration tokens, so reduced motion stops it. The indicator no longer imports `lucide-react`.
