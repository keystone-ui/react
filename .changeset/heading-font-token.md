---
"@keystoneui/react": minor
---

Titles use `--font-heading` when you set it

Card, Modal, Drawer, AlertDialog, Empty and Questionnaire titles, and the `h1` to `h4` headings inside `ks-typeset`, read `--font-heading`, the variable shadcn/ui presets set, as `var(--font-heading, inherit)`. Until you set it, titles and headings keep whatever font they inherit, so nothing changes for an app that doesn't set it.
