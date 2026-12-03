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

function sampleFiles() {
  return [
    new File([new Uint8Array(218_000)], "invoice-4821.pdf", {
      type: "application/pdf",
    }),
    new File([new Uint8Array(18_400)], "orders.csv", { type: "text/csv" }),
  ];
}

export default function PromptInputAttachmentsDemo() {
  const [files, setFiles] = useState<File[]>(sampleFiles);
  return (
    <PromptInput
      accept="image/*,.pdf,.csv"
      className="max-w-lg"
      files={files}
      maxFiles={4}
      onFilesChange={setFiles}
      onSubmit={() => undefined}
    >
      <PromptInputAttachments />
      <PromptInputTextarea placeholder="Describe the problem" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
          <span className="text-muted-foreground text-xs">
            {files.length} of 4 files
          </span>
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
