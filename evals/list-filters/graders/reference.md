---
type: llm
---

PASS only if the answer uses FilterMenu from @keystoneui/react/filter-menu with episode fields,
controlled state and actual row filtering. Use ViewSwitcher from @keystoneui/react/view-switcher with stable values, computed counts (including zero) and a selection that changes the rows. The switcher handles overflow. Check narrow widths and keyboard selection. Counted views sit on the left and
search and one Filter button on the right. Search and both fields combine.
The verification must exercise adding two filters, editing and deleting one,
clearing all, keyboard focus and the phone drawer. Give credit for behavior
provided by the component. Do not require a separate installation.

FAIL for a row of selects, a popover of fixed dropdowns, a CRM data dependency,
static counts, or a checklist that only checks the closed toolbar.
