"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageTyping,
  MessageTypingDots,
} from "@keystoneui/react/message";

export default function MessageTypingDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Message align="end">
        <MessageContent>
          <Bubble variant="default">
            <BubbleContent>Can you check the deploy?</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageAvatar>
          <Avatar size="sm">
            <AvatarFallback>OL</AvatarFallback>
          </Avatar>
        </MessageAvatar>
        <MessageContent>
          <MessageTyping aria-label="Oliver is typing" shimmer={false}>
            <MessageTypingDots />
          </MessageTyping>
        </MessageContent>
      </Message>
      <MessageTyping className="ps-10">
        <b>Oliver</b> is typing…
      </MessageTyping>
    </div>
  );
}
