"use client";

import { Kbd } from "@keystoneui/react/kbd";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputButton,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { Globe, Mic } from "lucide-react";
import { useState } from "react";

export default function PromptInputToolsDemo() {
  const [search, setSearch] = useState(false);
  return (
    <PromptInput className="max-w-lg" onSubmit={() => undefined}>
      <PromptInputTextarea placeholder="Ask anything" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
          <PromptInputButton
            aria-pressed={search}
            onClick={() => setSearch((on) => !on)}
            variant={search ? "secondary" : "ghost"}
          >
            <Globe />
            Search
          </PromptInputButton>
          <PromptInputButton aria-label="Dictate" size="icon-sm">
            <Mic />
          </PromptInputButton>
        </PromptInputTools>
        <span className="ms-auto hidden items-center gap-1 text-muted-foreground text-xs sm:flex">
          <Kbd>Shift</Kbd>
          <Kbd>Enter</Kbd>
          new line
        </span>
        <PromptInputSubmit className="ms-2" />
      </PromptInputToolbar>
    </PromptInput>
  );
}
