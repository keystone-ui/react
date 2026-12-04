"use client";

import { RelativeTime } from "@keystoneui/react/relative-time";

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

// As in the default demo: `now` puts the text in the server HTML, so the
// full stop after it doesn't move when the page hydrates.
const RENDERED_AT = Date.UTC(2026, 10, 20, 12);

export default function RelativeTimeFuture() {
  return (
    <p className="text-sm">
      Your plan renews{" "}
      <RelativeTime
        date={RENDERED_AT + 3 * DAY + HOUR}
        live={false}
        now={RENDERED_AT}
      />
      .
    </p>
  );
}
