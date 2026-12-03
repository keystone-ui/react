"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Marker, MarkerContent } from "@keystoneui/react/marker";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  type PromptInputStatus,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import { useEffect, useRef, useState } from "react";

interface Turn {
  from: "me" | "agent";
  id: number;
  text: string;
}

const suggestions = [
  "Where is my order?",
  "I was charged twice",
  "Change my delivery address",
  "Talk to a person",
];

export default function PromptInputConversation() {
  const [turns, setTurns] = useState<Turn[]>([
    {
      from: "agent",
      id: 0,
      text: "Hi, I'm the support agent. How can I help?",
    },
  ]);
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function send(text: string) {
    setTurns((all) => [...all, { from: "me", id: all.length, text }]);
    setStatus("streaming");
    timer.current = setTimeout(() => {
      setTurns((all) => [
        ...all,
        {
          from: "agent",
          id: all.length,
          text: "Thanks. I'm looking into that for you now.",
        },
      ]);
      setStatus("ready");
    }, 1500);
  }

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Marker variant="separator">
        <MarkerContent>Today</MarkerContent>
      </Marker>
      {turns.map((turn) => (
        <Message align={turn.from === "me" ? "end" : "start"} key={turn.id}>
          <MessageContent>
            <Bubble variant={turn.from === "me" ? "default" : "muted"}>
              <BubbleContent>{turn.text}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      ))}
      {status === "streaming" && (
        <Marker role="status">
          <MarkerContent className="ks-shimmer">Thinking</MarkerContent>
        </Marker>
      )}
      <Suggestions onSelect={(text) => status === "ready" && send(text)}>
        {suggestions.map((text) => (
          <Suggestion key={text} suggestion={text} />
        ))}
      </Suggestions>
      <PromptInput
        onStop={() => {
          clearTimeout(timer.current);
          setStatus("ready");
        }}
        onSubmit={({ text }) => send(text || "Sent a file")}
        status={status}
      >
        <PromptInputAttachments />
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputAttachButton />
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
