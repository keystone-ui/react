---
"@keystoneui/react": patch
---

`PromptInputTextarea` keeps its own ref when you pass one

A ref passed to the textarea, as a Combobox does when it renders it, replaced the prompt's own. The prompt then lost the textarea, so removing a file no longer put focus back in the message. Both refs are now set.
