"use client";

import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { useState } from "react";

export default function PromptInputDefault() {
  const [sent, setSent] = useState<string>();
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <PromptInput
        onSubmit={({ text, files }) =>
          setSent(
            `Sent "${text}"${files.length > 0 ? ` with ${files.length} ${files.length === 1 ? "file" : "files"}` : ""}`
          )
        }
      >
        <PromptInputAttachments />
        <PromptInputTextarea placeholder="Ask about an order" />
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputAttachButton />
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {sent ?? "Enter sends, Shift+Enter adds a line."}
      </p>
    </div>
  );
}
