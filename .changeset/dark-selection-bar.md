---
"@keystoneui/react": patch
---

**SelectionBar stays dark in both themes and uses consistent text sizes**

In dark mode, the bar now uses your theme's popover surface and text colors. In light mode, it keeps the inverted page colors. The change applies to fixed, sticky and inline bars.

Labels, actions, links and keyboard hints use 14px medium text at every width. Buttons and links use the small control size (32px by default).
