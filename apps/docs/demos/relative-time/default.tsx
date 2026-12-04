"use client";

import { RelativeTime } from "@keystoneui/react/relative-time";

const DAY = 24 * 60 * 60 * 1000;

// The instant the page was rendered at. Passing it as `now` puts the text in
// the server HTML, so the sentence keeps its width when the page hydrates.
// In your app, pass the request time and leave `live` on. This page is
// static, so the demo fixes both instants and stops the clock.
const RENDERED_AT = Date.UTC(2026, 10, 20, 12);

export default function RelativeTimeDefault() {
  return (
    <p className="text-muted-foreground text-sm">
      Last active{" "}
      <RelativeTime
        className="font-medium text-foreground"
        date={RENDERED_AT - 15 * DAY}
        live={false}
        now={RENDERED_AT}
      />
    </p>
  );
}
