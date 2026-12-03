"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@keystoneui/react/prompt-input";
import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import { useState } from "react";

const suggestions = [
  "Summarise this thread",
  "Draft a reply",
  "Find similar tickets",
  "Translate to Spanish",
];

export default function SuggestionsWithPromptInput() {
  const [value, setValue] = useState("");
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <Suggestions onSelect={setValue}>
        {suggestions.map((text) => (
          <Suggestion key={text} suggestion={text} />
        ))}
      </Suggestions>
      <PromptInput
        onSubmit={() => undefined}
        onValueChange={setValue}
        value={value}
      >
        <PromptInputTextarea placeholder="Pick a suggestion or type" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
