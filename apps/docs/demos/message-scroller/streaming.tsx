"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import {
  Message,
  MessageContent,
  MessageTyping,
  MessageTypingDots,
} from "@keystoneui/react/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import { useEffect, useRef, useState } from "react";

interface Turn {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const QUESTION = "Why does my chat jump while a reply streams in?";
const ANSWER =
  "A plain overflow container keeps its scroll offset while the content under it grows, so every new line pushes the text you were reading away. MessageScroller follows the bottom while you are there, and stops the moment you scroll up to reread something. When you are ready, the arrow takes you back to the newest line and following starts again. Each new question also settles near the top of the view, so its answer streams in underneath it instead of the whole thread lurching.";

const START: Turn[] = [
  { id: "a0", role: "assistant", text: "Hi! Ask me anything about the app." },
];

export default function MessageScrollerStreaming() {
  const [turns, setTurns] = useState<Turn[]>(START);
  const [typing, setTyping] = useState(false);
  const timers = useRef<number[]>([]);
  const busy = typing || streaming(turns);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  function ask() {
    const n = turns.length;
    const replyId = `a${n}`;
    setTurns((current) => [
      ...current,
      { id: `u${n}`, role: "user", text: QUESTION },
    ]);
    setTyping(true);
    const words = ANSWER.split(" ");
    timers.current.push(
      window.setTimeout(() => {
        setTyping(false);
        words.forEach((_, index) => {
          timers.current.push(
            window.setTimeout(() => {
              const text = words.slice(0, index + 1).join(" ");
              setTurns((current) => {
                const rest = current.filter((turn) => turn.id !== replyId);
                return [...rest, { id: replyId, role: "assistant", text }];
              });
            }, index * 60)
          );
        });
      }, 900)
    );
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <MessageScrollerProvider autoScroll>
        <MessageScroller className="h-96 rounded-xl border">
          <MessageScrollerViewport>
            <MessageScrollerContent aria-busy={busy} className="p-4">
              {turns.map((turn) => (
                <MessageScrollerItem
                  key={turn.id}
                  messageId={turn.id}
                  scrollAnchor={turn.role === "user"}
                >
                  <Message align={turn.role === "user" ? "end" : "start"}>
                    <MessageContent>
                      <Bubble
                        variant={turn.role === "user" ? "default" : "ghost"}
                      >
                        <BubbleContent>{turn.text}</BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}
              {typing ? (
                <MessageScrollerItem>
                  <MessageTyping
                    aria-label="Assistant is typing"
                    shimmer={false}
                  >
                    <MessageTypingDots />
                  </MessageTyping>
                </MessageScrollerItem>
              ) : null}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <Button disabled={busy} onClick={ask} size="sm" variant="outline">
        Ask a question
      </Button>
    </div>
  );
}

function streaming(turns: Turn[]) {
  const last = turns.at(-1);
  return last?.role === "assistant" && last.text !== ANSWER && last.id !== "a0";
}
