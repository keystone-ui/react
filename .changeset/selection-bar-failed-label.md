---
"@keystoneui/react": patch
---

`SelectionBarButton` takes a `failedLabel`, shown when the action's promise rejects

When the click handler returns a promise that rejects, such as a clipboard write the browser refuses, the button shows `failedLabel` with an alert icon for the same 1.5 seconds `doneLabel` shows, in the bar's destructive tone, and the bar announces it. Like the done label and the confirm prompt, it keeps its width reserved in a text button, so the bar never changes width; an icon button, or a text button collapsed to its icon, shows the alert alone with the label for screen readers. The bar handles the rejection, so a handler that reports its failure and rethrows is not also logged as unhandled. Without a `failedLabel`, a rejection shows nothing, as before.

The live region now empties when a done or failed label goes back, so the same label announced again, such as a second refused copy, is read again.
