---
"@keystoneui/react": patch
---

A non-modal Drawer leaves the page beside it usable

`<Drawer modal={false}>` with `overlayClassName="hidden"` used to block clicks on the page anyway: the full-screen viewport that positions the drawer sat over everything. The viewport now lets presses through and the drawer takes them, so the page beside a non-modal drawer takes clicks. Add `disablePointerDismissal` to the root to keep the drawer open while it does. A modal drawer still blocks the page, with or without its overlay.
