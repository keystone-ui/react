---
"@keystoneui/react": patch
---

Tabs, RelativeTime, SelectionBar, Carousel and Calendar hold still while content arrives

`TabsIndicator` slides only when the selected tab changes. Before, it also slid whenever the tab list changed size, for example when a web font loaded, a label changed or the container resized. The indicator was then left behind its tab for the length of the slide. Now it follows a resize at once.

A pending `RelativeTime` (rendered on the server without `now`) keeps its line. Before, a pending time on a line of its own took no height, and its row grew by a line when the text arrived after hydration. Pass `now` to render the text on the server too.

`CarouselDots` and `CarouselCounter` are in the server render. Before, they rendered nothing until embla had counted the slides after hydration, and the carousel then grew by their row, 24 to 32px, pushing down everything below it. Now the row is there from the first paint, empty until the dots and the count arrive. A carousel with one scroll snap (a single slide, or slides that all fit in view) keeps the row empty instead of removing it, so it doesn't shrink after hydration either. Leave `CarouselDots` and `CarouselCounter` out of a carousel that never scrolls.

A text `SelectionBarButton` with `doneLabel` or `confirmLabel` is always as wide as the longest of its labels. Before, the button changed width when "Copied" or the confirm prompt appeared and again when it went back on its timer, so the centered bar shrank and every action in it slid sideways with no click. An icon button, or a text button collapsed to its icon below 42rem, now shows the check alone for `doneLabel`, and the label is still announced. An icon button still widens to show the confirm prompt.

`Calendar` shows six weeks in every month (`fixedWeeks` now defaults to `true`), with the next month's days filling the extra rows. Before, a month took four to six rows, so changing the month moved everything below the calendar, and a popover opened above its trigger moved its own month buttons out from under the pointer. Pass `fixedWeeks={false}` to show only the month's own weeks.
