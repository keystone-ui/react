---
"@keystoneui/react": patch
---

`SelectionBarButton` takes a `failedLabel`, shown when the action's promise rejects

When the click handler returns a promise that rejects, such as a clipboard write the browser refuses, the button shows `failedLabel` with an alert icon for the same 1.5 seconds `doneLabel` shows, in the bar's destructive tone, and the bar announces it. Like the done label and the confirm prompt, it keeps its width reserved in a text button, so the bar never changes width; an icon button, or a text button collapsed to its icon, shows the alert alone with the label for screen readers. The bar handles the rejection, so a handler that reports its failure and rethrows is not also logged as unhandled. Without a `failedLabel`, a rejection shows nothing, as before.

The bar's live region reads every done and failed label and every confirm prompt, even the same text twice in a row, so a second refused copy is read again while the first "Copy failed" still shows. The region still empties when the label goes back.
