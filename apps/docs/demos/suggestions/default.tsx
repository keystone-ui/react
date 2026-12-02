"use client";

import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import { useState } from "react";

const suggestions = [
  "Where is my order?",
  "I was charged twice",
  "Change my delivery address",
  "Return an item",
  "Talk to a person",
];

export default function SuggestionsDefault() {
  const [picked, setPicked] = useState<string>();
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <Suggestions onSelect={setPicked}>
        {suggestions.map((text) => (
          <Suggestion key={text} suggestion={text} />
        ))}
      </Suggestions>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {picked ? `Picked "${picked}"` : "Pick a suggestion."}
      </p>
    </div>
  );
}
