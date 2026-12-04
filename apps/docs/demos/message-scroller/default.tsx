"use client";

import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@keystoneui/react/message-scroller";

const THREAD = [
  { id: "1", from: "them", text: "Morning! Did the invoice go out?" },
  { id: "2", from: "me", text: "Not yet, I'm waiting on the final hours." },
  { id: "3", from: "them", text: "Ah right, Priya logged hers last night." },
  { id: "4", from: "me", text: "Great, then it's only Sam's left." },
  { id: "5", from: "them", text: "Sam's out until Thursday." },
  { id: "6", from: "me", text: "Then I'll send it with an estimate for now." },
  { id: "7", from: "them", text: "Works for me. Put a note on it." },
  { id: "8", from: "me", text: "Done. It says the hours may change." },
  { id: "9", from: "them", text: "Perfect. Send it to the finance inbox." },
  { id: "10", from: "me", text: "Sent. You're copied in." },
] as const;

export default function MessageScrollerDefault() {
  return (
    <MessageScrollerProvider>
      <MessageScroller className="h-80 w-full max-w-sm rounded-xl border">
        <MessageScrollerViewport>
          <MessageScrollerContent className="p-4">
            {THREAD.map((message) => (
              <MessageScrollerItem key={message.id} messageId={message.id}>
                <Message align={message.from === "me" ? "end" : "start"}>
                  <MessageContent>
                    <Bubble
                      variant={message.from === "me" ? "default" : "muted"}
                    >
                      <BubbleContent>{message.text}</BubbleContent>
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
