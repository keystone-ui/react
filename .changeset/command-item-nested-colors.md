---
"@keystoneui/react": patch
---

A highlighted `CommandItem` leaves a nested Checkbox alone

Command: a highlighted item now recolors only its direct children, as Select and DropdownMenu items do, and leaves a Checkbox alone. A checked Checkbox inside a highlighted item kept a white tick on its light fill in dark mode, and the tick faded out and back when the highlight moved.
