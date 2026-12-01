---
"@keystoneui/react": patch
---

Softer control edges in dark mode

Dark `--input` drops from 15% to 10% white and `--input-bg` from 5% to 3%, the "input at 30%" the fill was always meant to be. Inputs, select triggers, outline buttons, toggles and filter chips lose about a third of their edge contrast against a card, and their hover fill (`bg-input/50`) still reads above the resting one. Light mode is unchanged. An app that preferred the stronger edge can set `--input: oklch(1 0 0 / 15%)` and `--input-bg: oklch(1 0 0 / 5%)` in its `.dark` block.
