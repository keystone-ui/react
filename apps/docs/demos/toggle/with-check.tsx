"use client";

import { Toggle } from "@keystoneui/react/toggle";

const SOURCES = ["Records", "Notes", "Email", "Files", "Calendar"];

export default function ToggleWithCheck() {
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2">
      <legend className="sr-only">Can read</legend>
      {SOURCES.map((source, index) => (
        <Toggle
          defaultPressed={index < 2}
          indicator="check"
          key={source}
          size="sm"
          variant="outline"
        >
          {source}
        </Toggle>
      ))}
    </fieldset>
  );
}
