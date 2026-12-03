"use client";

import { Button } from "@keystoneui/react/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@keystoneui/react/code-block";
import { ChevronDownIcon } from "lucide-react";
import { useId, useState } from "react";

const code = `"use client";

import { useChat } from "@ai-sdk/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Chat() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat();

  return (
    <div className="flex flex-col gap-4">
      {messages.map((message) => (
        <p key={message.id}>{message.text}</p>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage({ text: input });
          setInput("");
        }}
      >
        <Input onChange={(event) => setInput(event.target.value)} value={input} />
        <Button disabled={status !== "ready"}>Send</Button>
      </form>
    </div>
  );
}`;

/** Cap the height while collapsed, fade the cut edge, and toggle from the footer. */
export default function CodeBlockShowMore() {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <CodeBlock className="w-full max-w-lg" code={code} lineNumbers>
      <CodeBlockHeader>
        <CodeBlockTitle>components/chat.tsx</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent
        className={
          expanded ? undefined : "ks-scroll-fade max-h-64 overflow-y-hidden"
        }
        id={id}
      />
      <CodeBlockFooter className="justify-center">
        <Button
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          size="xs"
          variant="ghost"
        >
          <ChevronDownIcon
            aria-hidden="true"
            className="in-aria-expanded:rotate-180 transition-[rotate] duration-(--duration-base) ease-(--ease-ks-out)"
          />
          {expanded ? "Show less" : "Show more"}
        </Button>
      </CodeBlockFooter>
    </CodeBlock>
  );
}
