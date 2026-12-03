"use client";

import {
  PromptInput,
  type PromptInputStatus,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@keystoneui/react/prompt-input";
import { useEffect, useRef, useState } from "react";

export default function PromptInputStreaming() {
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <PromptInput
        onStop={() => {
          clearTimeout(timer.current);
          setStatus("ready");
        }}
        onSubmit={() => {
          setStatus("streaming");
          timer.current = setTimeout(() => setStatus("ready"), 4000);
        }}
        status={status}
      >
        <PromptInputTextarea placeholder="Send a message, then stop the reply" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {status === "streaming" ? "The agent is replying." : "Ready."}
      </p>
    </div>
  );
}
