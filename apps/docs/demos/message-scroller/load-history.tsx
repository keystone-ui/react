"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Button } from "@keystoneui/react/button";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";
import { useState } from "react";

interface Line {
  id: number;
  mine: boolean;
  text: string;
}

function page(from: number, count: number): Line[] {
  return Array.from({ length: count }, (_, index) => {
    const id = from + index;
    return {
      id,
      mine: id % 3 === 0,
      text: `Message ${id}: ${id % 2 === 0 ? "a short one" : "a slightly longer line so the bubbles vary in height"}.`,
    };
  });
}

const OLDEST = 1;

export default function MessageScrollerLoadHistory() {
  const [lines, setLines] = useState(() => page(31, 10));
  const first = lines[0]?.id ?? OLDEST;

  function loadEarlier() {
    const from = Math.max(OLDEST, first - 10);
    setLines((current) => [...page(from, first - from), ...current]);
  }

  return (
    <MessageScrollerProvider>
      <MessageScroller className="h-80 w-full max-w-sm rounded-xl border">
        <MessageScrollerViewport aria-label="Team chat">
          {/* Outside the content, so prepended messages become its first
              children and the scroller keeps the reader's place. */}
          <div className="flex justify-center px-4 pt-4">
            {first > OLDEST ? (
              <Button onClick={loadEarlier} size="xs" variant="ghost">
                Load earlier messages
              </Button>
            ) : (
              <p className="text-muted-foreground text-xs">
                Start of the conversation
              </p>
            )}
          </div>
          <MessageScrollerContent className="h-auto min-h-0 p-4">
            {lines.map((line) => (
              <MessageScrollerItem key={line.id} messageId={String(line.id)}>
                <Message align={line.mine ? "end" : "start"}>
                  <MessageContent>
                    <Bubble variant={line.mine ? "default" : "muted"}>
                      <BubbleContent>{line.text}</BubbleContent>
                    </Bubble>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
