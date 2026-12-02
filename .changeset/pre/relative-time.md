---
"@keystoneui/react": minor
---

Add RelativeTime and useRelativeTime, how long ago something happened

`@keystoneui/react/relative-time` renders a `<time>` element whose text says how long ago `date` was, such as "5 minutes ago" or "2 weeks ago", with `dateTime` set to the ISO string. `date` takes a `Date`, epoch milliseconds or an ISO string. It formats with `Intl.RelativeTimeFormat` in `locale` (default `en-US`), picks one unit from the elapsed time (now under a minute, then minutes, hours, days, weeks under 35 days, months and years) and rounds down. `numeric="auto"` switches to Intl's natural wording, "yesterday" or "last week". A future date reads "in 3 days"; use Countdown for deadlines. Every mounted RelativeTime shares one timer, which wakes when any instance's text changes and stops when the last one unmounts; `live={false}` turns updates off. Without `now`, the server and the hydrating client render an empty `<time>` with its `dateTime`; with `now`, both render the text against it, then the device clock takes over. The default `title`, the full date and time, appears after hydration. The root renders text only, so it can sit inside a paragraph, and sets no color. `useRelativeTime` returns the signed value and unit for a custom layout.
